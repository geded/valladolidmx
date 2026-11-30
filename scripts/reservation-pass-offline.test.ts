import { afterEach, describe, expect, it, vi } from "vitest";
import { readOfflineDocuments, saveOfflineDocuments } from "../src/lib/traveler/offline-documents";

afterEach(() => vi.unstubAllGlobals());

describe("pase guardado sin señal", () => {
  it("conserva el horario, operador, logos y política sin guardar identificadores de pago", () => {
    const entries = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        get length() {
          return entries.size;
        },
        key: (index: number) => [...entries.keys()][index] ?? null,
        getItem: (key: string) => entries.get(key) ?? null,
        setItem: (key: string, value: string) => entries.set(key, value),
        removeItem: (key: string) => entries.delete(key),
      },
    });
    const reservation = {
      operatorName: "Operadora de prueba",
      operatorLogoUrl: "/logo.png",
      startsAt: "2026-11-30T16:00:00Z",
      endsAt: null,
      timezone: "America/Merida",
      meetingPoint: "Recepción",
      address: "Valladolid",
      cancellationPolicy: "Cancelación hasta 72 horas antes",
      terms: null,
    };
    const order = {
      id: "reservation-1",
      folio: "ERL-TEST",
      status: "paid",
      paid_at: "2026-11-29T16:00:00Z",
      editorial_title: null,
      editorial_summary: null,
      destination_name: "Valladolid",
      currency: "MXN",
      subtotal_amount: 20000,
      discount_amount: 0,
      tax_amount: 0,
      total_amount: 20000,
      payment_provider_intent_id: "must-not-be-saved",
      items: [
        {
          id: "item-1",
          title: "Experiencia",
          description: null,
          quantity: 2,
          unit_amount: 10000,
          subtotal_amount: 20000,
          currency: "MXN",
          reservation,
        },
      ],
    };
    saveOfflineDocuments(order);
    const copy = readOfflineDocuments("reservation-1");
    expect(copy?.items[0]?.reservation).toEqual(reservation);
    expect(copy?.status).toBe("paid");
    expect(copy?.items[0]?.quantity).toBe(2);
    expect(JSON.stringify(copy)).not.toContain("must-not-be-saved");
  });
});
