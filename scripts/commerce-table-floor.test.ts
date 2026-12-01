import { describe, expect, it } from "vitest";
import { buildTableReport, clampFloor, floorFromGroups, groupsFromFloor, floorReservationsDuring, guestSummary, phoneKey } from "../src/lib/commerce/table-floor";

describe("Reservar mesa · Etapa 2", () => {
  const reservation = { status: "confirmada", starts_at: "2026-11-30T14:30:00Z", ends_at: "2026-11-30T16:00:00Z" };
  it("la reserva que terminó a las 10 no ocupa el plano a las 19:34", () => {
    expect(floorReservationsDuring([reservation], new Date("2026-12-01T01:34:00Z"), new Date("2026-12-01T01:35:00Z"))).toEqual([]);
  });
  it("muestra la reserva solamente en su horario, y libera justo al terminar", () => {
    expect(floorReservationsDuring([reservation], new Date("2026-11-30T15:00:00Z"), new Date("2026-11-30T15:01:00Z"))).toEqual([reservation]);
    expect(floorReservationsDuring([reservation], new Date(reservation.ends_at), new Date("2026-11-30T17:00:00Z"))).toEqual([]);
  });
  it("una reserva de más tarde no ocupa la mesa en el horario elegido", () => {
    expect(floorReservationsDuring([reservation], new Date("2026-11-30T12:00:00Z"), new Date("2026-11-30T14:30:00Z"))).toEqual([]);
  });
  it("canceladas y terminadas no bloquean aunque coincidan sus horarios", () => {
    for (const status of ["cancelada", "terminada", "no_vino", "rechazada"]) {
      expect(floorReservationsDuring([{ ...reservation, status }], new Date(reservation.starts_at), new Date(reservation.ends_at))).toEqual([]);
    }
  });
  it("el plano inicial respeta las mesas de la Etapa 1 (6 de 4 y 2 de 2)", () => {
    const plan = floorFromGroups([{ seats: 4, count: 6 }, { seats: 2, count: 2 }]);
    expect(plan).toHaveLength(8);
    expect(groupsFromFloor(plan)).toEqual([{ seats: 2, count: 2 }, { seats: 4, count: 6 }]);
  });
  it("una mesa no puede salir del plano", () => {
    expect(clampFloor({ id: "a", label: "M", seats: 4, zone: "Terraza", x: 99, y: -3, scale: 2 })).toMatchObject({ x: 21, y: 0 });
  });
  it("el mismo comensal se reconoce con o sin +52", () => {
    expect(phoneKey("+52 985 123 4567")).toBe(phoneKey("9851234567"));
  });
  it("el reporte cuenta no-shows sobre las reservas que ya pasaron, sin canceladas", () => {
    const r = buildTableReport([
      { starts_at: "2026-11-20T19:00:00Z", party_size: 4, status: "terminada", source: "pagina" },
      { starts_at: "2026-11-20T19:00:00Z", party_size: 2, status: "no_vino", source: "telefono" },
      { starts_at: "2026-11-20T19:00:00Z", party_size: 6, status: "cancelada", source: "pagina" },
    ]);
    expect(r).toMatchObject({ guests: 4, noShows: 1, noShowRate: 50, cancelled: 1, platformGuests: 4 });
  });
  it("la ficha cuenta visitas reales y no-shows", () => {
    const s = guestSummary([
      { starts_at: "2026-10-01T19:00:00Z", party_size: 2, status: "terminada" },
      { starts_at: "2026-10-10T19:00:00Z", party_size: 2, status: "no_vino" },
      { starts_at: "2026-12-10T19:00:00Z", party_size: 2, status: "confirmada" },
    ], new Date("2026-11-25T00:00:00Z"));
    expect(s).toEqual({ visits: 1, noShows: 1, upcoming: 1, lastVisit: "2026-10-01T19:00:00Z" });
  });
});

import { tableFootprint as _fp, clampFloor as _cf, toCurrentScale as _ts } from "@/lib/commerce/table-floor";
import { test as _t, expect as _e } from "vitest";
_t("una mesa de cajón puede achicarse y respeta el área (2 cuadros por metro)", () => {
  _e(_fp({ kind: "cajon" })).toEqual({ w: 3, h: 4 });
  _e(_fp({ kind: "cajon", w: 2 })).toEqual({ w: 2, h: 4 });
  const c = _cf({ id: "a", label: "M", seats: 4, zone: "Salón", x: 30, y: 0, kind: "cajon", w: 2, areaW: 24, areaL: 8, scale: 2 });
  _e(c.x).toBe(22);
});
_t("un plano antiguo de 1 m por cuadro se convierte sin moverse", () => {
  const t = _ts({ id: "a", label: "M", seats: 4, zone: "Salón", x: 5, y: 3, w: 3, areaW: 12, areaL: 4 });
  _e([t.x, t.y, t.w, t.areaW, t.areaL, t.scale]).toEqual([10, 6, 6, 24, 8, 2]);
});
