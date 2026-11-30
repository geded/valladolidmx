export interface ExperienceAgendaRow {
  item_id: string;
  order_id: string;
  business_id: string;
  folio: string;
  title: string;
  traveler_name: string | null;
  quantity: number;
  order_status: string;
  starts_at: string | null;
  timezone: string;
  arrived_at: string | null;
  arrived_by: string | null;
  can_mark: boolean;
}

export function canMarkExperienceArrival(
  row: Pick<ExperienceAgendaRow, "can_mark" | "arrived_at" | "order_status">,
): boolean {
  return row.can_mark && !row.arrived_at && ["paid", "fulfilled"].includes(row.order_status);
}

/** The existing traveler pass contains VMX:<folio>, never personal data. */
export function experiencePassFolio(payload: string): string | null {
  const folio = payload.trim().replace(/^VMX:/i, "").toUpperCase();
  return /^(ERL|VMX)-[A-Z0-9-]{3,80}$/.test(folio) ? folio : null;
}

export function experienceArrivalError(error: unknown): string | null {
  const message = error instanceof Error ? error.message : String(error);
  if (message.includes("reservation_not_confirmed"))
    return "Esta reservación no está confirmada o fue cancelada. Revisa su estado antes de recibir al viajero.";
  if (message.includes("not_experience"))
    return "Este pase no corresponde a una experiencia. Revisa el folio.";
  if (message.includes("forbidden"))
    return "Tu cuenta no puede registrar esta llegada. Revisa la empresa activa o pide ayuda a Administración.";
  return null;
}
