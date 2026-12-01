import { describe, expect, it } from "vitest";
import {
  dueTableNotices,
  tableNoticeKey,
  tableStatusNeedsExternalNotice,
  type TableNoticeReservation,
} from "../src/lib/commerce/table-notice-rules";
const row: TableNoticeReservation = {
  id: "reservation",
  business_id: "copalli",
  folio: "MESA-TEST",
  status: "confirmada",
  party_size: 2,
  table_id: "3",
  source: "pagina",
  starts_at: "2026-12-03T18:00:00-06:00",
  created_at: "2026-12-01T10:00:00-06:00",
  updated_at: "2026-12-01T10:00:00-06:00",
  status_changed_at: "2026-12-01T10:00:00-06:00",
};
const start = Date.parse(row.starts_at);
describe("Avisos de reservaciones de mesa", () => {
  it("viajero: 24 horas antes, nunca antes del plazo", () => {
    expect(dueTableNotices(row, start - 1440 * 60_000 - 1)).toEqual([]);
    expect(dueTableNotices(row, start - 1440 * 60_000)).toEqual(["traveler24h"]);
  });
  it("viajero: dos horas antes reemplaza el aviso de 24 horas vencido", () => {
    expect(dueTableNotices(row, start - 120 * 60_000)).toEqual(["traveler2h"]);
  });
  it("empresa: 30 minutos antes", () => {
    expect(dueTableNotices(row, start - 30 * 60_000)).toEqual(["traveler2h", "business30m"]);
    expect(dueTableNotices(row, start - 30 * 60_000 - 1)).not.toContain("business30m");
  });
  it("Administración: pendiente sin confirmar durante 15 minutos", () => {
    const pending = { ...row, status: "pendiente" };
    const changed = Date.parse(row.status_changed_at);
    expect(dueTableNotices(pending, changed + 15 * 60_000 - 1)).toEqual([]);
    expect(dueTableNotices(pending, changed + 15 * 60_000)).toEqual(["attention"]);
  });
  it.each(["cancelada", "rechazada", "llego", "sentada", "terminada", "no_vino"])(
    "%s no recibe recordatorios",
    (status) => {
      expect(dueTableNotices({ ...row, status }, start - 10 * 60_000)).toEqual([]);
    },
  );
  it("una reserva de última hora no duplica confirmación con recordatorios atrasados", () => {
    const now = start - 20 * 60_000;
    expect(dueTableNotices({ ...row, created_at: new Date(now).toISOString() }, now)).toEqual([]);
  });
  it("no se recuerda una reservación ya pasada", () =>
    expect(dueTableNotices(row, start)).toEqual([]));
  it("reprogramar crea identidad nueva y evita usar los recordatorios de la fecha anterior", () => {
    expect(
      tableNoticeKey({ ...row, starts_at: "2026-12-04T18:00:00-06:00" }, "traveler2h"),
    ).not.toBe(tableNoticeKey(row, "traveler2h"));
  });
  it("los recibos no cambian la identidad de un recordatorio", () => {
    expect(tableNoticeKey({ ...row, updated_at: "2026-12-02T00:00:00Z" }, "traveler2h")).toBe(
      tableNoticeKey(row, "traveler2h"),
    );
  });
  it("cada revisión genera un aviso de cambio distinto", () => {
    expect(tableNoticeKey({ ...row, updated_at: "2026-12-02T00:00:00Z" }, "status")).not.toBe(
      tableNoticeKey(row, "status"),
    );
  });
  it("no envía correo de confirmación por registrar ocupación", () => {
    expect(tableStatusNeedsExternalNotice("sentada")).toBe(false);
    expect(tableStatusNeedsExternalNotice("confirmada")).toBe(true);
  });
});
