import { createHash } from "crypto";

export const PREMIUM_COOKIE = "hs_premium";

/** Código de acceso para la fase de prueba (sin cuentas ni pagos). */
export function accessCode(): string | undefined {
  return process.env.PREMIUM_ACCESS_CODE?.trim() || undefined;
}

export function tokenFor(code: string): string {
  return createHash("sha256").update(`${code}::huella-sana-premium`).digest("hex").slice(0, 40);
}

/** Sin código configurado, el premium queda abierto (útil en desarrollo local). */
export function isAuthorized(cookieValue: string | undefined): boolean {
  const code = accessCode();
  if (!code) return true;
  return !!cookieValue && cookieValue === tokenFor(code);
}
