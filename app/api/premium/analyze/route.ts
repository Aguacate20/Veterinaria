import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { premiumResultSchema, premiumSchema } from "@/lib/premium/schema";
import { PREMIUM_SYSTEM_PROMPT, buildPremiumText } from "@/lib/premium/prompt";
import { applyPremiumRedFlags, detectPremiumRedFlags } from "@/lib/premium/redflags";
import { askPremiumModel, providerName } from "@/lib/premium/ai";
import { PREMIUM_COOKIE, isAuthorized } from "@/lib/premium/access";
import { checkLimits, clientIp } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 120;

function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("La respuesta del modelo no contiene JSON");
  return JSON.parse(text.slice(start, end + 1));
}

export async function POST(req: Request) {
  const jar = await cookies();
  if (!isAuthorized(jar.get(PREMIUM_COOKIE)?.value)) {
    return NextResponse.json({ error: "Acceso premium no autorizado." }, { status: 401 });
  }
  if (!providerName()) {
    return NextResponse.json({ error: "Falta configurar ANTHROPIC_API_KEY (o NVIDIA_API_KEY) en el servidor." }, { status: 500 });
  }

  const limit = await checkLimits(`premium:${clientIp(req)}`);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Has hecho varias evaluaciones seguidas. Espera unos minutos antes de intentar de nuevo." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo de la petición inválido." }, { status: 400 });
  }
  const parsed = premiumSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos del formulario inválidos.", details: parsed.error.flatten() }, { status: 400 });
  }
  const input = parsed.data;
  const redFlags = detectPremiumRedFlags(input);
  const text = buildPremiumText(input);
  const photos = (input.photos ?? []).map((p) => p.dataUrl);

  try {
    const { text: out, model } = await askPremiumModel(PREMIUM_SYSTEM_PROMPT, text, photos);
    const result = premiumResultSchema.parse(extractJson(out));
    return NextResponse.json({ result: applyPremiumRedFlags(result, redFlags), redFlags, model, anamnesis: text });
  } catch (err) {
    console.error("[premium/analyze]", err);
    return NextResponse.json(
      {
        error: "No pudimos generar el informe en este momento. Intenta de nuevo en unos segundos.",
        redFlags,
        emergency: redFlags.length > 0,
      },
      { status: 502 },
    );
  }
}
