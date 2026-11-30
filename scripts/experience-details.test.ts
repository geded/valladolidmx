import { describe, expect, it } from "vitest";
import { cancellationBadge, detailsGaps, readExperienceDetails, EMPTY_EXPERIENCE_DETAILS } from "../src/lib/experiences/experience-details";

describe("experience details", () => {
  it("24 horas se muestra como cancelación gratuita 24 h antes", () => {
    expect(cancellationBadge(24)).toBe("Cancelación gratuita hasta 24 h antes");
    expect(cancellationBadge(48)).toBe("Cancelación gratuita hasta 2 días antes");
    expect(cancellationBadge(null)).toBeNull();
  });
  it("datos guardados inválidos no rompen la ficha", () => {
    expect(readExperienceDetails({ experience_details: { highlights: 5 } })).toEqual(EMPTY_EXPERIENCE_DETAILS);
    expect(readExperienceDetails(null).includes).toEqual([]);
  });
  it("pide mínimo 5 fotos y 3 destacados", () => {
    const gaps = detailsGaps(EMPTY_EXPERIENCE_DETAILS, 4);
    expect(gaps).toContain("Sube al menos 5 fotos aprobadas");
    expect(gaps).toContain("Agrega al menos 3 puntos destacados");
    expect(detailsGaps(EMPTY_EXPERIENCE_DETAILS, 5)).not.toContain("Sube al menos 5 fotos aprobadas");
  });
});
