/**
 * Platform-wide translator for error messages shown to people.
 * Keeps messages already written for humans in Spanish, translates known
 * codes through the Portal dictionary, and never echoes technical text.
 */
import { portalErrorMessage } from "@/lib/portal/error-messages";

const GENERIC =
  "No pudimos completar la acción. Revisa los datos e intenta nuevamente; si continúa, avisa a Administración qué estabas intentando hacer.";

function rawMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  if (error && typeof error === "object" && "message" in error) {
    const m = (error as { message?: unknown }).message;
    if (typeof m === "string") return m;
  }
  return "";
}

const TECHNICAL =
  /[_{}<>[\]=]|https?:|\b(error|failed|null|undefined|violates|column|relation|constraint|function|fetch|json|jwt|token|rpc|uuid|select|insert|update|delete|schema|syntax|invalid input|unexpected|cannot|status code|stack)\b/i;

/** True when the text reads as a sentence meant for a person. */
export function isHumanMessage(text: string): boolean {
  const t = text.trim();
  if (t.length < 8 || t.length > 280) return false;
  if (!/\s/.test(t)) return false;
  if (!/^[¡¿A-ZÁÉÍÓÚÑ]/.test(t)) return false;
  return !TECHNICAL.test(t);
}

export function friendlyError(error: unknown, fallback?: string): string {
  const raw = rawMessage(error).trim();
  if (isHumanMessage(raw)) return raw;
  const translated = portalErrorMessage(raw);
  if (translated !== GENERIC) return translated;
  return fallback && fallback.trim() ? fallback : GENERIC;
}
