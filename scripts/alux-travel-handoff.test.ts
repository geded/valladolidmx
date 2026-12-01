import { describe, expect, it } from "vitest";
import {
  caseItemsFromTrip,
  declaredPlanningStage,
  planningIntentSchema,
  readPlanningIntent,
  requestsConciergeReview,
  selectedPlanningSlugs,
} from "../src/lib/traveler/planning-intent";
import { prepareAnonymousDraftImport } from "../src/lib/traveler/anonymous-draft/import-contract";
import { createEmptyDraft, migrateDraft } from "../src/lib/traveler/anonymous-draft/contract";
import { isSafePlannerOrigin } from "../src/lib/navigation/session-context";
import { parseTravelIntent, AluxConverseInputSchema } from "../src/lib/alux/converse-contract";
import { applyDeclaredTravelPreferences } from "../src/lib/alux/travel-preferences";

const now = 1_800_000_000_000;
const intent = planningIntentSchema.parse({
  marked: { gastronomia: false, "cultura-maya": true },
  notes: [{ text: "Sin prisas", groupId: "interes" }],
  declaredStage: "en_region",
});

describe("El viaje y el expediente conservan lo declarado", () => {
  it("desmarcar gastronomía prevalece sobre la afinidad recordada", () => {
    expect([...selectedPlanningSlugs(intent, ["gastronomia"])]).toEqual(["cultura-maya"]);
    expect(
      applyDeclaredTravelPreferences(
        ["gastronomia", "descanso"],
        ["Cultura maya"],
        ["Gastronomía"],
      ),
    ).toEqual(["Cultura maya", "descanso"]);
  });
  it("las notas y correcciones sobreviven a recargar y al registro", () => {
    const draft = {
      ...createEmptyDraft({ now, draftId: "00000000-0000-4000-a000-000000000001" }),
      planningIntent: intent,
    };
    expect(migrateDraft(JSON.parse(JSON.stringify(draft)), now + 1)?.planningIntent).toEqual(
      intent,
    );
    expect(prepareAnonymousDraftImport(draft, now + 1).planningIntent).toEqual(intent);
    expect(readPlanningIntent({ planning_intent: intent })).toEqual(intent);
  });
  it("el expediente incluye las 35 paradas, no sólo las primeras 20", () => {
    const items = Array.from({ length: 35 }, (_, i) => ({
      id: `stop-${i}`,
      item_kind: "business",
      target_id: `business-${i}`,
      snapshot: { title: `Parada ${i + 1}` },
      notes: "Recorrer",
      day_index: 2,
      starts_at_local: "09:30",
    }));
    const result = caseItemsFromTrip(items);
    expect(result).toHaveLength(35);
    expect(result[34]).toEqual({
      source_ref: "stop-34",
      title: "Parada 35",
      notes: "Recorrer · Día 3 · Hora 09:30",
      kind: "non_reservable",
      product_id: null,
      business_id: "business-34",
    });
  });
  it("una etapa declarada no autoriza ni inventa GPS", () => {
    expect(declaredPlanningStage("Ya estoy aquí")).toBe("en_region");
    const input = AluxConverseInputSchema.parse({
      sessionKey: "abcdefgh",
      message: "Ya estoy aquí",
      context: { declaredStage: "en_region", guidance: "Explorando Izamal" },
    });
    expect(input.coords).toBeUndefined();
    expect(input.context?.declaredStage).toBe("en_region");
  });
  it("vivir en casa o pedir un taxi no declara presencia en el territorio", () => {
    expect(
      parseTravelIntent("Estoy en mi casa en Mérida", {
        knownDestinationSlugs: ["valladolid", "izamal"],
      }).stage,
    ).toBeNull();
    expect(parseTravelIntent("Voy a pedir un taxi").stage).toBeNull();
    expect(
      parseTravelIntent("Estoy en Valladolid", { knownDestinationSlugs: ["valladolid"] }).stage,
    ).toBe("en_region");
  });
  it("pedir enviar el viaje abre revisión pero una negativa no la solicita", () => {
    expect(requestsConciergeReview("Envía todo mi viaje al concierge humano")).toBe(true);
    expect(requestsConciergeReview("Envía todo mi viaje")).toBe(true);
    expect(requestsConciergeReview("No enviar mi viaje al concierge")).toBe(false);
  });
  it("el regreso conserva Copalli y su ancla y rechaza salidas externas", () => {
    expect(
      isSafePlannerOrigin("/oriente-maya/valladolid/restaurantes/copalli-cafe#reservar-mesa"),
    ).toBe(true);
    for (const path of [
      "//evil.example",
      "/\\evil.example",
      "/api/public/hook",
      "/cuenta/mi-viaje",
      "https://evil.example",
    ]) {
      expect(isSafePlannerOrigin(path)).toBe(false);
    }
  });
});
