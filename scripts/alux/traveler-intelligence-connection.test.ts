import { describe, expect, it } from "vitest";
import { attributeAuthenticatedEvent, type VisitorEvent } from "../../src/lib/visitor-intel/events";
import { AluxMemorySummarySchema, toMemorySummary, territorialMemoryFromProjection } from "../../src/lib/alux/memory-summary";
import { summarizeSignals } from "../../src/lib/alux/behavior-signals";
import { applyRemoteMemorySummary, getAluxSignalSummary, clearAluxMemory, shouldClearAccountMemory } from "../../src/lib/alux/memory-store";

describe("traveler intelligence ownership and continuity", () => {
  const event = { subject: { subject_id: "forged-other-traveler", is_authenticated: true, trust_level: "N2_personalization" } } as VisitorEvent;
  it("attributes monitor events to the authenticated traveler, never the claimed id", () => {
    expect(attributeAuthenticatedEvent(event, "verified-traveler").subject.subject_id).toBe("verified-traveler");
    expect(event.subject.subject_id).toBe("forged-other-traveler");
  });
  it("uses the same account across different devices", () => {
    expect(attributeAuthenticatedEvent({ ...event, subject: { ...event.subject, subject_id: "device-two" } }, "verified-traveler").subject).toEqual(attributeAuthenticatedEvent(event, "verified-traveler").subject);
  });
  it("clears local memory on account change and sign-out but retains same-account reloads", () => {
    expect(shouldClearAccountMemory("traveler-one", "traveler-two")).toBe(true);
    expect(shouldClearAccountMemory("traveler-one", null)).toBe(true);
    expect(shouldClearAccountMemory("traveler-one", "traveler-one")).toBe(false);
    expect(shouldClearAccountMemory(undefined, "traveler-one")).toBe(false);
  });
  it("syncs explored fichas separately from saved trip interests", () => {
    const summary = toMemorySummary({ signals: summarizeSignals({ signals: [{ kind: "entity_viewed", key: "business:copalli-cafe", at: 1000, purpose: "continuity" }], now: 1100 }), ttlMs: 30 * 86400000, now: 1100 });
    expect(summary.exploredEntities).toEqual(["business:copalli-cafe"]);
    expect(summary.interests).toEqual([]);
  });
  it("accepts older cloud summaries without requiring new storage", () => {
    expect(AluxMemorySummarySchema.parse({ version: "1.0.0", updatedAt: 1000, ttlMs: 1000 }).exploredEntities).toEqual([]);
  });
  it("restores observed fichas on another device and clears them between accounts", () => {
    clearAluxMemory();
    applyRemoteMemorySummary({ interests: [], categoryAffinity: ["restaurantes"], territoryAffinity: ["valladolid"], exploredEntities: ["business:copalli-cafe"] });
    expect(getAluxSignalSummary().viewedEntityKeys).toEqual(["business:copalli-cafe"]);
    expect(getAluxSignalSummary().savedKeys).toEqual([]);
    applyRemoteMemorySummary(null);
    expect(getAluxSignalSummary().viewedEntityKeys).toEqual([]);
  });
  it("never projects paused browsing into a traveler profile", () => {
    const summary = toMemorySummary({ signals: summarizeSignals({ signals: [{ kind: "entity_viewed", key: "business:copalli-cafe", at: 1000, purpose: "continuity" }], optedOut: true, now: 1100 }), ttlMs: 1000 });
    expect(summary.exploredEntities).toEqual([]);
  });
  it("adds account exploration to the existing concierge territorial memory, not trip items", () => {
    const raw = AluxMemorySummarySchema.parse({ version: "1.0.0", updatedAt: 1000, ttlMs: 2000, territoryAffinity: ["valladolid"], categoryAffinity: ["restaurantes"], exploredEntities: ["business:copalli-cafe"] });
    const memory = territorialMemoryFromProjection(null, raw, "active", 1100);
    expect(memory?.["visited_destinations"]).toEqual(["valladolid"]);
    expect(memory?.["summary"]).toContain("no seleccionadas ni reservadas");
    expect(memory?.["items"]).toBeUndefined();
    expect(territorialMemoryFromProjection(memory, raw, "paused", 1100)).toBeNull();
  });
});