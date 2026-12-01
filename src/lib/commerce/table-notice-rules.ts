/** Timing and identity of table notices. No delivery or browser dependencies. */
export type TableNoticeKind = "status" | "traveler24h" | "traveler2h" | "business30m" | "attention";
export type TableNoticeAudience = "traveler" | "business" | "admin";
export interface TableNoticeReservation {
  id: string;
  business_id: string;
  folio: string;
  starts_at: string;
  created_at: string;
  updated_at: string;
  status_changed_at: string;
  status: string;
  party_size: number;
  table_id: string | null;
  source: string;
}
export const TABLE_REMINDER_MINUTES = {
  traveler24h: 1440,
  traveler2h: 120,
  business30m: 30,
} as const;
export const TABLE_ATTENTION_MINUTES = 15;
export const TABLE_NOTICE_STATUS_LABELS: Record<string, string> = {
  pendiente: "Solicitud recibida: falta confirmación del restaurante",
  confirmada: "Reservación confirmada",
  rechazada: "El restaurante no pudo aceptar la reservación",
  cancelada: "Reservación cancelada",
  llego: "Llegada registrada",
  sentada: "En tu mesa",
  terminada: "Visita terminada",
  no_vino: "No se presentó",
};
export function tableNoticeKey(r: TableNoticeReservation, kind: TableNoticeKind): string {
  // Status notices use the persisted revision; timed notices follow the appointment,
  // not cosmetic updates or delivery receipts. Moving the appointment creates new keys.
  const revision = kind === "status" ? r.updated_at : `${r.starts_at}:${r.party_size}`;
  return `Restaurant.Booking.${kind}:${r.id}:${revision}`;
}
export function tableNoticeAudience(kind: TableNoticeKind): TableNoticeAudience | null {
  if (kind === "attention") return "admin";
  if (kind === "business30m") return "business";
  if (kind === "traveler24h" || kind === "traveler2h") return "traveler";
  return null;
}
export function dueTableNotices(r: TableNoticeReservation, now: number): TableNoticeKind[] {
  const start = Date.parse(r.starts_at);
  const created = Date.parse(r.created_at);
  if (!Number.isFinite(start) || !Number.isFinite(created) || start <= now) return [];
  if (r.status === "pendiente") {
    const changed = Date.parse(r.status_changed_at || r.created_at);
    return now >= changed + TABLE_ATTENTION_MINUTES * 60_000 ? ["attention"] : [];
  }
  if (r.status !== "confirmada") return [];
  return (Object.entries(TABLE_REMINDER_MINUTES) as [keyof typeof TABLE_REMINDER_MINUTES, number][])
    .filter(([kind, minutes]) => {
      const due = start - minutes * 60_000;
      // Never send old reminders alongside a last-minute booking confirmation.
      if (created > due || now < due) return false;
      return kind !== "traveler24h" || now < start - 120 * 60_000;
    })
    .map(([kind]) => kind);
}
export function tableStatusNeedsExternalNotice(status: string): boolean {
  return ["pendiente", "confirmada", "cancelada", "rechazada"].includes(status);
}
