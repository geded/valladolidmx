import { describe, expect, it } from "vitest";
import { resolveActivePortalBusiness } from "../src/lib/portal/active-business";
import { activeTableBookingShortcut } from "../src/lib/commerce/table-booking";

const businesses = [{ business_id: "copalli" }, { business_id: "zazil" }];

describe("Empresa activa del Portal", () => {
  it("abrir el detalle de Zazil sustituye Copalli y no hereda sus reservaciones", () => {
    const active = resolveActivePortalBusiness(businesses, "copalli", "zazil");
    expect(active).toBe("zazil");
    expect(activeTableBookingShortcut([{ businessId: "copalli", today: 3, pending: 1 }], active)).toBeUndefined();
  });
  it("al salir del detalle conserva la empresa seleccionada", () => {
    expect(resolveActivePortalBusiness(businesses, "zazil", undefined)).toBe("zazil");
  });
  it("un detalle fuera de las empresas accesibles no cambia la selección", () => {
    expect(resolveActivePortalBusiness(businesses, "copalli", "ajena")).toBe("copalli");
  });
  it("sin selección válida usa una empresa accesible y sin empresas no selecciona ninguna", () => {
    expect(resolveActivePortalBusiness(businesses, "ajena", undefined)).toBe("copalli");
    expect(resolveActivePortalBusiness([], "copalli", "zazil")).toBeNull();
  });
});