/** Additive details for the existing reservation document, never a second reservation. */
export interface ReservationPassDetails {
  operatorName: string | null;
  operatorLogoUrl: string | null;
  startsAt: string | null;
  endsAt: string | null;
  timezone: string;
  meetingPoint: string | null;
  address: string | null;
  cancellationPolicy: string | null;
  terms: string | null;
}

export function reservationIsConfirmed(status: string | null | undefined): boolean {
  return status === "paid" || status === "fulfilled";
}

export function reservationTimeLabel(
  details: Pick<ReservationPassDetails, "startsAt" | "timezone">,
): string | null {
  if (!details.startsAt || !Number.isFinite(Date.parse(details.startsAt))) return null;
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: details.timezone || "America/Merida",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(details.startsAt));
}
