import { describe, expect, it } from "vitest";
import { ExperienceDetailsSchema, detailsGaps, tieredTotalCents } from "../src/lib/experiences/experience-details";

describe("precios por tipo de persona", () => {
  const tiers = [
    { key: "adulto" as const, age_range: "13+", amount: 80000 },
    { key: "nino" as const, age_range: "4-12", amount: 40000 },
    { key: "infante" as const, age_range: "0-3", amount: null },
  ];
  it("cobra cada persona a su precio y los infantes gratis", () => {
    expect(tieredTotalCents(tiers, { adulto: 2, nino: 1, infante: 1 })).toBe(200000);
  });
  it("sin cancelaciones no exige horas de cancelación gratuita", () => {
    const d = ExperienceDetailsSchema.parse({ non_refundable: true });
    expect(detailsGaps(d, 5)).not.toContain("Define la cancelación gratuita");
  });
});
