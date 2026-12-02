import { describe, expect, it } from "vitest";
import { navigationSignals, summarizeSignals } from "../../src/lib/alux/behavior-signals";
import { resolveContext } from "../../src/lib/context-engine/resolver";
import { explorationFromSignals, tripBriefSchema } from "../../src/lib/traveler/trip-brief";

describe("navigation interests, not trip selections", () => {
  const ctx = resolveContext({ declaration: {
    current: { kind: "business", slug: "copalli-cafe", label: "Copalli Café" },
    canonical: "/oriente-maya/valladolid/restaurantes/copalli-cafe",
    ancestors: [
      { kind: "destination", slug: "valladolid", label: "Valladolid" },
      { kind: "category", slug: "restaurantes", label: "Restaurantes" },
    ], inherit: [],
  } }).context;

  it("records the destination, section and current business, never plan_added", () => {
    expect(navigationSignals(ctx)).toEqual([
      { kind: "territory_viewed", key: "valladolid" },
      { kind: "category_explored", key: "restaurantes" },
      { kind: "entity_viewed", key: "business:copalli-cafe" },
    ]);
  });
  it("does not record workspaces as traveler exploration", () => {
    expect(navigationSignals({ ...ctx, canonical: "/cms/empresas/copalli-cafe" })).toEqual([]);
  });
  it("preserves observed business separately from explicit saved interests", () => {
    const signals = navigationSignals(ctx).map((s) => ({ ...s, purpose: "continuity", at: 1000 }));
    const summary = summarizeSignals({ signals, now: 1100 });
    expect(summary.savedKeys).toEqual([]);
    expect(explorationFromSignals(summary)).toEqual({ territories: ["valladolid"], categories: ["restaurantes"], entities: ["business:copalli-cafe"] });
  });
  it("omits exploration when personalization is paused", () => {
    expect(explorationFromSignals(summarizeSignals({ signals: [], optedOut: true }))).toBeUndefined();
  });
  it("ignores expired visits", () => {
    const summary = summarizeSignals({ signals: [{ kind: "entity_viewed", key: "business:copalli-cafe", at: 1000, purpose: "continuity" }], now: 31 * 86_400_000 });
    expect(explorationFromSignals(summary)).toBeUndefined();
  });
  it("rejects URLs and personal data in the shared exploration summary", () => {
    expect(tripBriefSchema.shape.exploration.safeParse({ territories: ["valladolid"], categories: [], entities: ["https://example.com?email=private@example.com"] }).success).toBe(false);
  });
});