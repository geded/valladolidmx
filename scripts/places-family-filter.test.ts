/**
 * PCA-2026-128 · Fila de familias ante el viajero.
 * Reglas: con una sola familia la fila desaparece; con las dos, se nombran con
 * palabras de viaje y nunca con el lenguaje técnico del inventario.
 */
import { describe, expect, it } from "vitest";
import {
  PLACE_ATTRACTION_FAMILY_DISCOVERY_LABELS,
  placeFamilyFilterOptions,
} from "@/lib/places/place-taxonomy";

describe("fila de familias del catálogo de Lugares", () => {
  it("Valladolid hoy (4 tangibles, 0 intangibles): la fila no se muestra", () => {
    expect(placeFamilyFilterOptions({ total: 4, tangible: 4, intangible: 0 })).toEqual([]);
  });

  it("sólo intangibles: la fila tampoco se muestra", () => {
    expect(placeFamilyFilterOptions({ total: 3, tangible: 0, intangible: 3 })).toEqual([]);
  });

  it("sin lugares: nada que filtrar", () => {
    expect(placeFamilyFilterOptions({ total: 0, tangible: 0, intangible: 0 })).toEqual([]);
  });

  it("con las dos familias: Todos y las dos opciones con su conteo real", () => {
    expect(placeFamilyFilterOptions({ total: 7, tangible: 4, intangible: 3 })).toEqual([
      { value: "", label: "Todos", count: 7 },
      { value: "tangible", label: "Lugares para visitar", count: 4 },
      { value: "intangible", label: "Tradiciones y cultura viva", count: 3 },
    ]);
  });

  it("las etiquetas del viajero nunca usan el lenguaje técnico del inventario", () => {
    const labels = Object.values(PLACE_ATTRACTION_FAMILY_DISCOVERY_LABELS);
    expect(labels).toEqual(["Lugares para visitar", "Tradiciones y cultura viva"]);
    for (const label of labels) {
      expect(label.toLowerCase()).not.toContain("tangible");
      expect(label.toLowerCase()).not.toContain("intangible");
    }
  });

  it("la opción «Todos» abre el filtro con valor vacío", () => {
    const [all] = placeFamilyFilterOptions({ total: 7, tangible: 4, intangible: 3 });
    expect(all?.value).toBe("");
  });
});
