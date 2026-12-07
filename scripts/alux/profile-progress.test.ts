import { describe, expect, it } from "vitest";
import {
  nextProfileStep,
  profileAnswerSchema,
  travelAnswerPatch,
} from "../../src/lib/traveler/profile-progress";
import type { PersonalProfile } from "../../src/lib/traveler/profile-personal.functions";

const personal: PersonalProfile = {
  user_id: "test",
  first_name: "Ana",
  last_name: null,
  display_name: "Ana",
  email: null,
  phone: null,
  avatar_url: null,
  country: null,
  preferred_language: "es",
  whatsapp_contact_consent: false,
  whatsapp_contact_consented_at: null,
};
describe("Perfil progresivo de Alux", () => {
  it("invita a dejar teléfono después del nombre", () =>
    expect(nextProfileStep(personal, null)).toBe("phone"));
  it("permite seguir sin autorizar WhatsApp", () =>
    expect(
      profileAnswerSchema.parse({ step: "phone", value: "+529851234567", whatsappConsent: false }),
    ).toMatchObject({ whatsappConsent: false }));
  it("exige elección explícita de consentimiento", () =>
    expect(profileAnswerSchema.safeParse({ step: "phone", value: "+529851234567" }).success).toBe(
      false,
    ));
  it("exige teléfono internacional", () =>
    expect(
      profileAnswerSchema.safeParse({ step: "phone", value: "9851234567", whatsappConsent: true })
        .success,
    ).toBe(false));
  it("Ahora no permite continuar con país", () =>
    expect(nextProfileStep(personal, null, ["phone"])).toBe("country"));
  it("rechaza fecha inexistente", () =>
    expect(
      profileAnswerSchema.safeParse({ step: "dates", start: "2027-02-30", end: "2027-03-02" })
        .success,
    ).toBe(false));
  it("rechaza salida anterior a llegada", () =>
    expect(
      profileAnswerSchema.safeParse({ step: "dates", start: "2027-02-10", end: "2027-02-09" })
        .success,
    ).toBe(false));
  it("guarda fechas sin borrar personas ni notas", () =>
    expect(
      travelAnswerPatch(
        { step: "dates", start: "2027-02-10", end: "2027-02-12" },
        { party_size: 4, notes: "Familia" },
      ),
    ).toEqual({
      trip_context: { party_size: 4, notes: "Familia", travel_window: "2027-02-10 · 2027-02-12" },
    }));
  it("guardar presupuesto no modifica intereses", () =>
    expect(travelAnswerPatch({ step: "budget", value: "medio" }, {})).toEqual({
      budget_range: "medio",
    }));
  it("no admite atribuir el dato a otra cuenta", () =>
    expect(
      profileAnswerSchema.safeParse({ step: "country", value: "México", user_id: "otra" }).success,
    ).toBe(false));
});
