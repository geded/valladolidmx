/**
 * PCA-2026-129 · La familia del lugar ante el viajero, en su ficha.
 * Regla: la ficha pública nombra la familia con las mismas palabras de la fila
 * del catálogo («Lugares para visitar» / «Tradiciones y cultura viva») y nunca
 * con el lenguaje técnico del Inventario de Atractivos.
 */
import { describe, expect, it } from "vitest";
import {
  adaptPlaceToPremiumSurface,
  type PublicPlaceDTO,
} from "@/lib/places/place-public-contract";
import { PLACE_ATTRACTION_FAMILY_LABELS } from "@/lib/places/place-taxonomy";

function dto(overrides: Partial<PublicPlaceDTO> = {}): PublicPlaceDTO {
  return {
    id: "00000000-0000-0000-0000-000000000001",
    slug: "calzada-de-los-frailes",
    name: "Calzada de los Frailes",
    status: "published",
    typeSlug: "monumento",
    typeLabel: "Monumento",
    description: null,
    shortDescription: null,
    highlights: [],
    amenities: [],
    accessibility: [],
    directions: null,
    addressLine: null,
    admissionKind: null,
    entryFeeNotes: null,
    priceFrom: null,
    priceTo: null,
    priceCurrency: null,
    visitDurationMinutes: null,
    bestTimeToVisit: null,
    latitude: 20.6843,
    longitude: -88.5678,
    contact: { phone: null, whatsapp: null, email: null, website: null },
    socialLinks: {},
    categories: [],
    authorities: [],
    presentationMode: null,
    regionLabel: "Oriente Maya",
    destination: { slug: "valladolid", name: "Valladolid" },
    zone: null,
    media: [],
    hours: [],
    products: [],
    events: [],
    seo: null,
    attractionFamily: "tangible",
    ...overrides,
  } as PublicPlaceDTO;
}

type Projection = ReturnType<typeof adaptPlaceToPremiumSurface>;

function familyFact(projection: Projection) {
  return projection.content.essentials.facts.find((f) => f.key === "attraction-family");
}

describe("ficha de lugar · familia ante el viajero", () => {
  it("lugar tangible: la ficha dice «Lugares para visitar»", () => {
    const fact = familyFact(adaptPlaceToPremiumSurface(dto({ attractionFamily: "tangible" })));
    expect(fact?.value).toBe("Lugares para visitar");
  });

  it("lugar intangible: la ficha dice «Tradiciones y cultura viva»", () => {
    const fact = familyFact(adaptPlaceToPremiumSurface(dto({ attractionFamily: "intangible" })));
    expect(fact?.value).toBe("Tradiciones y cultura viva");
  });

  it("la línea se llama «Categoría», no «Familia de atractivo»", () => {
    for (const family of ["tangible", "intangible"] as const) {
      const fact = familyFact(adaptPlaceToPremiumSurface(dto({ attractionFamily: family })));
      expect(fact?.label).toBe("Categoría");
    }
  });

  it("ningún dato esencial de la ficha usa el lenguaje técnico del inventario", () => {
    for (const family of ["tangible", "intangible"] as const) {
      const { content } = adaptPlaceToPremiumSurface(dto({ attractionFamily: family }));
      for (const fact of content.essentials.facts) {
        const text = `${fact.label} ${fact.value}`.toLowerCase();
        expect(text).not.toContain("tangible");
        expect(text).not.toContain("intangible");
      }
    }
  });

  it("el Inventario de Atractivos y el CMS conservan sus nombres oficiales", () => {
    expect(PLACE_ATTRACTION_FAMILY_LABELS).toEqual({
      tangible: "Atractivo tangible",
      intangible: "Atractivo intangible",
    });
  });
});
