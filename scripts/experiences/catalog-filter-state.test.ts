import { describe, expect, it } from "vitest";
import {
  experienceFacetSearch,
  readExperienceFacetSelection,
  resolveExperienceThemeCategory,
} from "../../src/lib/experiences/experience-attributes";

describe("experience catalog URL filters", () => {
  it("restores multiple selected filters from a reloadable URL", () => {
    const selection = { precio: ["Hasta $500"], "duracion-real": ["Hasta 2 horas"] };
    expect(readExperienceFacetSelection(experienceFacetSearch(selection).filtros)).toEqual(
      selection,
    );
  });
  it("clears facet search rather than persisting empty groups", () => {
    expect(experienceFacetSearch({ precio: [] })).toEqual({});
  });
  it("rejects malformed and oversized URL input", () => {
    expect(readExperienceFacetSelection("invalid")).toEqual({});
    expect(readExperienceFacetSelection("x".repeat(4001))).toEqual({});
  });
  it("removes invalid values and duplicates without losing selected values", () => {
    expect(
      readExperienceFacetSelection('{"precio":["Hasta $500",1,"Hasta $500"],"otro":false}'),
    ).toEqual({ precio: ["Hasta $500"] });
  });
  it("resolves the selected cenote URL theme to the published category", () => {
    expect(
      resolveExperienceThemeCategory("cenotes-y-naturaleza", [
        "Gastronomía",
        "Cenotes y naturaleza",
      ]),
    ).toBe("Cenotes y naturaleza");
  });
});
