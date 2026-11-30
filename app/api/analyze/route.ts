import { NextResponse } from "next/server";
import { resultSchema, surveySchema, type TriageResult } from "@/lib/schema";
import { SYSTEM_PROMPT, buildUserText } from "@/lib/prompt";
import { applyRedFlags, detectRedFlags } from "@/lib/triage";
import { checkLimits, clientIp } from "@/lib/ratelimit";
import { extractJson } from "@/lib/extractJson";
import { nvidiaChatWithFallback, type ChatContent } from "@/lib/nvidia";

export const runtime = "nodejs";
export const maxDuration = 60;

function isImageDataUrl(dataUrl: string): boolean {
  return /^data:image\/(?:jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(dataUrl);
}

const FALLBACK_EMERGENCY: TriageResult = {
  urgency: "emergencia",
  confidence: "alta",
  headline: "Acude al veterinario lo antes posible",
  summary:
    "Los síntomas que marcaste incluyen señales que requieren atención veterinaria inmediata. No esperes a que mejore por sí solo.",
  photoFindings: null,
  warningSigns: [],
  homeCare: [
    "Mantén a tu mascota tranquila y abrigada mientras te desplazas.",
    "Lleva contigo cualquier cosa que haya podido ingerir.",
  ],
  questionsForVet: ["¿Desde cuándo empezaron los síntomas?", "¿Ha pasado algo parecido antes?"],
};

export async function POST(req: Request) {
  if (!process.env.NVIDIA_API_KEY) {
    return NextResponse.json({ error: "Falta configurar NVIDIA_API_KEY en el servidor." }, { status: 500 });
  }

  const limit = await checkLimits(clientIp(req));
  if (!limit.ok) {
    const msg =
      limit.reason === "global"
        ? "Hoy ya alcanzamos el máximo de consultas gratuitas. Vuelve a intentarlo mañana o, si es urgente, llama a tu veterinario."
        : "Has hecho varias consultas seguidas. Espera unos minutos antes de intentar de nuevo.";
    return NextResponse.json({ error: msg }, { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo de la petición inválido." }, { status: 400 });
  }

  const parsed = surveySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos del formulario inválidos.", details: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const survey = parsed.data;
  const redFlags = detectRedFlags(survey);

  const content: ChatContent[] = [];
  if (survey.photo && isImageDataUrl(survey.photo)) {
    content.push({ type: "image_url", image_url: { url: survey.photo } });
  }
  content.push({ type: "text", text: buildUserText(survey) });

  try {
    const { text, model } = await nvidiaChatWithFallback({ system: SYSTEM_PROMPT, content, maxTokens: 2500, timeoutMs: 50_000 });
    const result = resultSchema.parse(extractJson(text));
    return NextResponse.json({ result: applyRedFlags(result, redFlags), redFlags, model });
  } catch (err) {
    console.error("[analyze] error", err);
    if (redFlags.length > 0) {
      return NextResponse.json({ result: applyRedFlags(FALLBACK_EMERGENCY, redFlags), redFlags, model: null, degraded: true });
    }
    return NextResponse.json(
      { error: "No pudimos analizar la información en este momento. Intenta de nuevo en unos segundos." },
      { status: 502 },
    );
  }
}
