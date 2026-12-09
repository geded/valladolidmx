import { describe, expect, it } from "vitest";
import {
  placeHoursErrors,
  placeHoursRowSchema,
  sanitizePlaceHoursDraft,
} from "../src/lib/places/places-cms-contracts";
import {
  validateUploadRights,
  buildRightsMetadata,
} from "../src/lib/experience-builder/media-rights";
const saturday = { day_of_week: 6, is_closed: false, opens_at: "21:00", closes_at: "17:00" };
describe("Horarios y declaración de fotos de Lugares", () => {
  it("rechaza sábado 9 pm a 5 pm e identifica el día", () => {
    expect(placeHoursRowSchema.safeParse(saturday).success).toBe(false);
    expect(placeHoursErrors([saturday]).has(6)).toBe(true);
  });
  it("acepta sábado 9 am a 5 pm", () =>
    expect(placeHoursErrors([{ ...saturday, opens_at: "09:00" }]).size).toBe(0));
  it("un día cerrado no exige horas", () =>
    expect(
      placeHoursRowSchema.safeParse({
        ...saturday,
        is_closed: true,
        opens_at: null,
        closes_at: null,
      }).success,
    ).toBe(true));
  it("un día abierto requiere ambas horas", () =>
    expect(placeHoursErrors([{ ...saturday, opens_at: null }]).has(6)).toBe(true));
  it("respalda horarios incorrectos sin autorizarlos para guardado", () => {
    const week = Array.from({ length: 7 }, (_, day_of_week) => ({ ...saturday, day_of_week }));
    expect(sanitizePlaceHoursDraft(week)?.[6]?.opens_at).toBe("21:00");
  });
  it("rechaza días duplicados en el respaldo", () =>
    expect(sanitizePlaceHoursDraft(Array(7).fill(saturday))).toBeNull());
  const rights = {
    alt: "Fotografía del lugar",
    nature: "documentary" as const,
    rightsConfirmed: true,
    author: "Autor acreditado",
    source: "Archivo propio",
    license: "Permiso de publicación",
  };
  it("foto real requiere declarar propiedad o permiso", () =>
    expect(validateUploadRights(rights)).toBe("ownership_required"));
  it("foto real con permiso completo admite la declaración", () =>
    expect(validateUploadRights({ ...rights, ownership: "permission" })).toBeNull());
  it("no admite derechos sin confirmación", () =>
    expect(validateUploadRights({ ...rights, ownership: "own", rightsConfirmed: false })).toBe(
      "rights_confirmation_required",
    ));
  it("IA nunca queda documental ni elegible para producción", () => {
    const m = buildRightsMetadata({ ...rights, nature: "ai_generated" });
    expect(m.rights.documentary).toBe(false);
    expect(m.lifecycle.production_eligible).toBe(false);
  });
});
