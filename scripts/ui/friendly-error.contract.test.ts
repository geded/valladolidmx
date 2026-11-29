import { describe, expect, it } from "vitest";
import { friendlyError } from "../../src/lib/ui/friendly-error";

describe("friendlyError", () => {
  it("keeps a message already written for people", () => {
    expect(friendlyError(new Error("Elige una fecha para continuar."))).toBe(
      "Elige una fecha para continuar.",
    );
  });
  it("never shows a technical database error", () => {
    const out = friendlyError(new Error('new row violates row-level security policy for table "x"'));
    expect(out).not.toMatch(/row-level|table/);
  });
  it("uses the screen's fallback for unknown codes", () => {
    expect(friendlyError(new Error("in_app_delivery_failed_42"), "No se pudo enviar.")).toBe(
      "No se pudo enviar.",
    );
  });
  it("explains lost connection", () => {
    expect(friendlyError(new TypeError("Failed to fetch"))).toMatch(/conexión/);
  });
});
