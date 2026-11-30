import { describe, expect, it } from "vitest";
import { reservationIsConfirmed, reservationTimeLabel } from "../src/lib/commerce/reservation-pass";

describe("pase de experiencias", () => {
  it("acredita llegada solamente después del pago confirmado", () => {
    expect(reservationIsConfirmed("paid")).toBe(true);
    expect(reservationIsConfirmed("awaiting_payment")).toBe(false);
  });
  it("no acredita llegada de una reserva cancelada o reembolsada", () => {
    expect(reservationIsConfirmed("cancelled")).toBe(false);
    expect(reservationIsConfirmed("refunded")).toBe(false);
  });
  it("mantiene válido el pase de una reservación cumplida", () => {
    expect(reservationIsConfirmed("fulfilled")).toBe(true);
  });
  it("muestra la hora de la salida en el destino, no en el teléfono", () => {
    const label = reservationTimeLabel({
      startsAt: "2026-11-30T16:00:00Z",
      timezone: "America/Merida",
    });
    expect(label).toContain("10:00");
    expect(label).toContain("30");
  });
  it("no inventa horarios cuando faltan en la reserva", () => {
    expect(reservationTimeLabel({ startsAt: null, timezone: "America/Merida" })).toBeNull();
    expect(reservationTimeLabel({ startsAt: "invalid", timezone: "America/Merida" })).toBeNull();
  });
});
