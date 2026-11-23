import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { PREMIUM_COOKIE, accessCode, isAuthorized, tokenFor } from "@/lib/premium/access";

export const runtime = "nodejs";

export async function GET() {
  const jar = await cookies();
  return NextResponse.json({ authorized: isAuthorized(jar.get(PREMIUM_COOKIE)?.value), gated: !!accessCode() });
}

export async function POST(req: Request) {
  const code = accessCode();
  if (!code) return NextResponse.json({ ok: true });
  const body = (await req.json().catch(() => ({}))) as { code?: string };
  if ((body.code ?? "").trim() !== code) {
    return NextResponse.json({ ok: false, error: "Código incorrecto." }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(PREMIUM_COOKIE, tokenFor(code), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
