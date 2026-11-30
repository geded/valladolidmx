import { describe, it, expect } from "vitest";
import {
  canMarkExperienceArrival,
  experiencePassFolio,
} from "../src/lib/commerce/experience-arrival";

describe("llegada a experiencias", () => {
  it("permite marcar llegó a una reserva confirmada con permiso", () => {
    expect(
      canMarkExperienceArrival({ can_mark: true, arrived_at: null, order_status: "paid" }),
    ).toBe(true);
  });
  it("impide marcar reservas canceladas", () => {
    expect(
      canMarkExperienceArrival({ can_mark: true, arrived_at: null, order_status: "cancelled" }),
    ).toBe(false);
  });
  it("impide registrar llegada de una reserva reembolsada", () => {
    expect(
      canMarkExperienceArrival({ can_mark: true, arrived_at: null, order_status: "refunded" }),
    ).toBe(false);
  });
  it("permite registrar llegada en una reserva cumplida sin llegada previa", () => {
    expect(
      canMarkExperienceArrival({ can_mark: true, arrived_at: null, order_status: "fulfilled" }),
    ).toBe(true);
  });
  it("impide registrar llegada de una reserva pendiente", () => {
    expect(
      canMarkExperienceArrival({
        can_mark: true,
        arrived_at: null,
        order_status: "awaiting_payment",
      }),
    ).toBe(false);
  });
  it("impide marcar una llegada por segunda vez", () => {
    expect(
      canMarkExperienceArrival({
        can_mark: true,
        arrived_at: "2026-11-30T03:45:00Z",
        order_status: "paid",
      }),
    ).toBe(false);
  });
  it("no permite a cuentas de solo consulta registrar llegadas", () => {
    expect(
      canMarkExperienceArrival({ can_mark: false, arrived_at: null, order_status: "paid" }),
    ).toBe(false);
  });
  it("reconoce el QR del pase existente sin datos del viajero", () => {
    expect(experiencePassFolio("VMX:ERL-260917-002")).toBe("ERL-260917-002");
  });
  it("rechaza un código ajeno al pase de reserva", () => {
    expect(experiencePassFolio("https://example.com/unknown")).toBeNull();
  });
});
