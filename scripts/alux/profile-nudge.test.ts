import { describe, expect, it } from "vitest";
import { isProfileNudgeDue, nudgeLanguage } from "../../src/lib/traveler/profile-nudge";
const H = 3_600_000, now = Date.parse("2026-12-08T12:00:00Z");
const base = { roles: ["traveler"], phone: null, country: null, budget: null, interests: null, travelStyle: null, tripContext: { travel_window: "En los próximos 3 meses" } };
const at = (h: number) => new Date(now - h * H).toISOString();
describe("recordatorio de perfil a las 24 h", () => {
  it("se envía a las 24 h del registro", () => expect(isProfileNudgeDue({ ...base, createdAt: at(25) }, now)).toBe(true));
  it("no antes de 24 h", () => expect(isProfileNudgeDue({ ...base, createdAt: at(23) }, now)).toBe(false));
  it("no después de 48 h", () => expect(isProfileNudgeDue({ ...base, createdAt: at(49) }, now)).toBe(false));
  it("no al equipo", () => expect(isProfileNudgeDue({ ...base, roles: ["traveler", "editor"], createdAt: at(25) }, now)).toBe(false));
  it("no con perfil completo", () => expect(isProfileNudgeDue({ ...base, createdAt: at(25), phone: "+52", country: "MX", budget: "mid", interests: ["cenotes"], travelStyle: "family", tripContext: { travel_window: "2027-01-10 · 2027-01-15" } }, now)).toBe(false));
  it("idioma inglés", () => expect(nudgeLanguage("en")).toBe("en"));
});
