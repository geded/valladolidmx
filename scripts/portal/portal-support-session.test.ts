import { describe, expect, it } from "bun:test";
import { isValidSupportBusinessId, portalBusinessesInput } from "../../src/lib/portal/support-session";

describe("sesión de ayuda del administrador en el Portal", () => {
  it("sin sesión de ayuda el Portal sólo pide las empresas propias", () => {
    expect(portalBusinessesInput()).toEqual({});
  });
  it("sólo acepta un identificador de empresa válido", () => {
    expect(isValidSupportBusinessId("0f93dbf3-cc0f-47d4-8890-ba0f2ac7148f")).toBe(true);
    expect(isValidSupportBusinessId("copalli")).toBe(false);
    expect(isValidSupportBusinessId(undefined)).toBe(false);
  });
});
