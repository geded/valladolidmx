import { describe, expect, it } from "vitest";
import {
  canDeleteExperience,
  experienceSaleBlockers,
  salePriceInMajorUnits,
} from "../src/lib/commerce/experience-admin-rules";

const complete = {
  status: "published",
  businessId: "business-1",
  productType: "experiencia",
  durationMinutes: 120,
  capacity: 8,
  photoCount: 2,
  hasLocation: true,
  priceAmount: 85000,
  commissionBps: 1200,
  cancellationPolicy: "Reembolso completo hasta 48 horas antes.",
  maxQuantity: 8,
};

describe("catálogo comercial de experiencias", () => {
  it("convierte centavos de venta directa pero conserva los pesos del precio de ficha", () => {
    expect(salePriceInMajorUnits(245000, 2450)).toBe(2450);
    expect(salePriceInMajorUnits(null, 400)).toBe(400);
  });

  it("protege los registros de demostración contra eliminación", () => {
    expect(canDeleteExperience({ isDemoSeed: true })).toBe(false);
  });

  it("permite eliminar una ficha real con confirmación de administración", () => {
    expect(canDeleteExperience({ isDemoSeed: false })).toBe(true);
  });

  it("no autoriza una venta sin precio ni política de cancelación", () => {
    expect(experienceSaleBlockers({ ...complete, priceAmount: null, cancellationPolicy: "" })).toEqual([
      "Definir el precio final",
      "Escribir la política de cancelación",
    ]);
  });

  it("exige fotos, ubicación, duración y cupo antes de vender", () => {
    expect(
      experienceSaleBlockers({
        ...complete,
        photoCount: 0,
        hasLocation: false,
        durationMinutes: null,
        capacity: null,
      }),
    ).toEqual([
      "Añadir al menos una foto aprobada",
      "Confirmar el punto de encuentro en el mapa",
      "Indicar la duración",
      "Indicar el cupo disponible",
    ]);
  });

  it("acepta la configuración completa de una experiencia vendible", () => {
    expect(experienceSaleBlockers(complete)).toEqual([]);
  });
});
