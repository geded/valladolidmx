/**
 * Recordatorio único a las 24 h del registro para completar el perfil.
 * Reglas puras (probadas en scripts/alux/profile-nudge.test.ts).
 */
export const PROFILE_NUDGE_TEMPLATE = "traveler-profile-nudge";
const HOUR = 3_600_000;
const STAFF_ROLES = new Set(["admin", "super_admin", "editor", "concierge", "business", "business_owner", "staff"]);

export interface NudgeCandidate {
  createdAt: string | null;
  roles: string[];
  phone: string | null;
  country: string | null;
  budget: string | null;
  interests: unknown[] | null;
  travelStyle: string | null;
  tripContext: Record<string, unknown> | null;
}

/** Faltan datos que ayudan a armar el viaje (teléfono, país, fechas, presupuesto, intereses, estilo). */
export function missingProfileFields(c: NudgeCandidate): string[] {
  const out: string[] = [];
  if (!c.phone) out.push("phone");
  if (!c.country) out.push("country");
  const ctx = c.tripContext ?? {};
  if (!String(ctx["travel_window"] ?? "").includes("·")) out.push("dates");
  if (!c.budget) out.push("budget");
  if (!c.interests || c.interests.length === 0) out.push("interests");
  if (!c.travelStyle) out.push("style");
  return out;
}

/** Elegible: viajero (sin roles de equipo), registrado hace 24–48 h y con perfil incompleto. */
export function isProfileNudgeDue(c: NudgeCandidate, now = Date.now()): boolean {
  if (!c.createdAt) return false;
  if (c.roles.some((r) => STAFF_ROLES.has(r))) return false;
  const age = now - new Date(c.createdAt).getTime();
  if (!(age >= 24 * HOUR && age < 48 * HOUR)) return false;
  return missingProfileFields(c).length > 0;
}

export function nudgeLanguage(lang: string | null | undefined): "es" | "en" {
  return (lang ?? "es").toLowerCase().startsWith("es") ? "es" : "en";
}
