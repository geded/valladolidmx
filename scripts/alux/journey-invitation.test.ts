import { describe, expect, it } from "vitest";
import { journeyInvitation } from "../../src/lib/alux/journey-invitation";

const base = { territoryCount: 2, isAuthed: true, paused: false };
describe("Alux invita a actuar según el recorrido", () => {
  it("no invita con menos de 3 lugares vistos", () => {
    expect(journeyInvitation({ ...base, viewedCount: 2, selectedCount: 0 })).toBeNull();
  });
  it("pregunta qué falta si vio varios y no eligió nada", () => {
    expect(journeyInvitation({ ...base, viewedCount: 4, selectedCount: 0 })?.kind).toBe("ask_what_is_missing");
  });
  it("propone recorrido si vio bastante más de lo que eligió", () => {
    expect(journeyInvitation({ ...base, viewedCount: 5, selectedCount: 1 })?.kind).toBe("propose_from_visits");
  });
  it("no insiste si ya eligió casi todo lo que vio", () => {
    expect(journeyInvitation({ ...base, viewedCount: 4, selectedCount: 3 })).toBeNull();
  });
  it("respeta la personalización pausada", () => {
    expect(journeyInvitation({ ...base, viewedCount: 9, selectedCount: 0, paused: true })).toBeNull();
  });
  it("invita al registro sólo sin cuenta", () => {
    expect(journeyInvitation({ ...base, isAuthed: false, viewedCount: 4, selectedCount: 0 })?.inviteSignup).toBe(true);
  });
});
