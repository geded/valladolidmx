/**
 * Reservar mesa · Etapa 2: plano de mesas, ficha del comensal y reportes.
 * Reglas puras (sin red) para que el Portal y las pruebas usen la misma lógica.
 */
import { occupiesTable, type TableGroup } from "@/lib/commerce/table-booking";

/** Escala del plano: cuadros por metro (cada cuadro = 50 cm). Coordenadas y medidas guardadas van en cuadros. */
export const CELLS_PER_M = 2;
export const FLOOR_COLS = 24;
export const FLOOR_ROWS = 20;

export interface FloorTable {
  id: string;
  label: string;
  seats: number;
  zone: string;
  x: number;
  y: number;
  round?: boolean;
  /** Tipo de mesa (forma y altura). Sin valor = cuadrada, o redonda si `round`. */
  kind?: TableKind;
  /** Detalles que ve el equipo: sombrilla, ventana, accesible… */
  features?: string[];
  /** Medidas del área de su zona en metros (1 cuadro = 1 m). Iguales en todas las mesas de la zona. */
  areaW?: number;
  areaL?: number;
  /** Medidas propias de la mesa en metros (cuadros). Sin valor = la del tipo. */
  w?: number;
  h?: number;
  /** Cuadros por metro con que se guardó. Sin valor = plano antiguo (1 cuadro = 1 m). */
  scale?: number;
}

export type TableKind = "cuadrada" | "redonda" | "rectangular" | "alta" | "cajon" | "barra";

export const TABLE_KINDS: ReadonlyArray<{ id: TableKind; label: string; w: number; h: number }> = [
  { id: "cuadrada", label: "Cuadrada", w: 3, h: 3 },
  { id: "redonda", label: "Redonda", w: 3, h: 3 },
  { id: "rectangular", label: "Rectangular", w: 4, h: 3 },
  { id: "alta", label: "Alta (periquera)", w: 2, h: 2 },
  { id: "cajon", label: "Cajón / gabinete", w: 3, h: 4 },
  { id: "barra", label: "Barra", w: 6, h: 2 },
];

export const TABLE_FEATURES = ["Sombrilla", "Junto a ventana", "Aire libre", "Accesible", "Sillas para niños", "Contacto eléctrico", "Vista", "Privada"] as const;

export const ZONE_SUGGESTIONS = ["Salón", "Terraza", "Patio", "Jardín", "Barra", "Segundo piso", "Privado"] as const;

/** Tipo efectivo de una mesa (compatible con planos guardados antes de los tipos). */
export function tableKind(t: Pick<FloorTable, "kind" | "round">): TableKind {
  return t.kind ?? (t.round ? "redonda" : "cuadrada");
}

/** Cuadros (1 m) que ocupa la mesa en el plano. */
export const TABLE_W_MAX = 16;
export const TABLE_H_MAX = 8;
const clampDim = (n: number | undefined, d: number, max: number) => (n ? Math.min(Math.max(Math.round(n), 1), max) : d);
export function tableFootprint(t: Pick<FloorTable, "kind" | "round" | "w" | "h">): { w: number; h: number } {
  const k = TABLE_KINDS.find((x) => x.id === tableKind(t))!;
  return { w: clampDim(t.w, k.w, TABLE_W_MAX), h: clampDim(t.h, k.h, TABLE_H_MAX) };
}

export const AREA_MIN = 4 * CELLS_PER_M;
export const AREA_MAX = 40 * CELLS_PER_M;

/** Cuadros → metros para mostrar. */
export const cellsToM = (n: number) => n / CELLS_PER_M;

/** Convierte una mesa de un plano antiguo (1 cuadro = 1 m) a la escala actual sin moverla. */
export function toCurrentScale(t: FloorTable): FloorTable {
  if ((t.scale ?? 1) === CELLS_PER_M) return t;
  const f = CELLS_PER_M / (t.scale ?? 1);
  const m = (n: number | undefined) => (n === undefined ? undefined : Math.round(n * f));
  const out: FloorTable = { ...t, x: Math.round(t.x * f), y: Math.round(t.y * f), scale: CELLS_PER_M };
  for (const k of ["w", "h", "areaW", "areaL"] as const) { const v = m(t[k]); if (v === undefined) delete out[k]; else out[k] = v; }
  return out;
}
const clampArea = (n: number | undefined, d: number) => Math.min(Math.max(Math.round(n || d), AREA_MIN), AREA_MAX);

/** Zonas en orden de aparición. */
export function floorZones(plan: ReadonlyArray<FloorTable>): string[] {
  return [...new Set(plan.map((t) => t.zone))];
}

/** Medidas (cuadros de 1 m) del área de una zona. */
export function zoneSize(plan: ReadonlyArray<FloorTable>, zone: string): { cols: number; rows: number } {
  const t = plan.find((x) => x.zone === zone && (x.areaW || x.areaL));
  return { cols: clampArea(t?.areaW, FLOOR_COLS), rows: clampArea(t?.areaL, FLOOR_ROWS) };
}

/** Plano inicial a partir de los grupos «N mesas de M lugares» de la Etapa 1. */
export function floorFromGroups(groups: ReadonlyArray<TableGroup>): FloorTable[] {
  const out: FloorTable[] = [];
  let n = 0;
  for (const g of groups) {
    for (let i = 0; i < Math.min(g.count, 60); i++) {
      n++;
      const pos = n - 1;
      out.push({
        id: `m${n}`, label: `Mesa ${n}`, seats: g.seats, zone: "Salón",
        x: (pos % 4) * 6, y: Math.floor(pos / 4) * 4, round: g.seats <= 2, scale: CELLS_PER_M,
      });
    }
  }
  return out;
}

export function clampFloor(input: FloorTable): FloorTable {
  const t = toCurrentScale(input);
  const cols = clampArea(t.areaW, FLOOR_COLS), rows = clampArea(t.areaL, FLOOR_ROWS);
  const kind = tableKind(t);
  const fp = tableFootprint({ kind, w: t.w, h: t.h });
  const w = Math.min(fp.w, cols), h = Math.min(fp.h, rows);
  const features = [...new Set((t.features ?? []).filter((f) => (TABLE_FEATURES as readonly string[]).includes(f)))];
  return {
    ...t,
    kind, round: kind === "redonda", features, w, h, scale: CELLS_PER_M,
    areaW: cols, areaL: rows,
    x: Math.min(Math.max(Math.round(t.x), 0), cols - w),
    y: Math.min(Math.max(Math.round(t.y), 0), rows - h),
    seats: Math.min(Math.max(Math.round(t.seats), 1), 30),
    label: t.label.trim().slice(0, 20) || "Mesa",
    zone: t.zone.trim().slice(0, 30) || "Salón",
  };
}

/** Cuenta las mesas por tamaño, para mantener la disponibilidad pública igual al plano. */
export function groupsFromFloor(plan: ReadonlyArray<FloorTable>): TableGroup[] {
  const m = new Map<number, number>();
  for (const t of plan) m.set(t.seats, (m.get(t.seats) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => a[0] - b[0]).map(([seats, count]) => ({ seats, count }));
}

/** Llave estable del comensal: últimos 10 dígitos del teléfono. */
export function phoneKey(phone: string | null | undefined): string | null {
  const d = (phone ?? "").replace(/\D/g, "");
  return d.length >= 7 ? d.slice(-10) : null;
}

export interface ReportRow { starts_at: string; party_size: number; status: string; source: string }

/** Half-open intervals: a reservation ending at the chosen time no longer occupies a table. */
export function floorReservationsDuring<T extends { status: string; starts_at: string; ends_at: string }>(
  rows: ReadonlyArray<T>, start: Date, end: Date,
): T[] {
  return rows.filter((r) => occupiesTable(r.status)
    && new Date(r.starts_at).getTime() < end.getTime()
    && new Date(r.ends_at).getTime() > start.getTime());
}

export interface TableReport {
  reservations: number;
  guests: number;
  noShows: number;
  noShowRate: number;
  cancelled: number;
  platformGuests: number;
  bySource: Record<string, number>;
  byHour: Record<string, number>;
}

const SERVED = new Set(["llego", "sentada", "terminada"]);

export function buildTableReport(rows: ReadonlyArray<ReportRow>): TableReport {
  const r: TableReport = { reservations: 0, guests: 0, noShows: 0, noShowRate: 0, cancelled: 0, platformGuests: 0, bySource: {}, byHour: {} };
  let decided = 0;
  for (const row of rows) {
    r.reservations++;
    if (row.status === "cancelada" || row.status === "rechazada") { r.cancelled++; continue; }
    if (row.status === "no_vino") { r.noShows++; decided++; continue; }
    if (SERVED.has(row.status)) {
      decided++;
      r.guests += row.party_size;
      if (row.source === "pagina" || row.source === "alux" || row.source === "whatsapp") r.platformGuests += row.party_size;
      r.bySource[row.source] = (r.bySource[row.source] ?? 0) + row.party_size;
      const h = new Intl.DateTimeFormat("es-MX", { hour: "2-digit", hour12: false, timeZone: "America/Merida" }).format(new Date(row.starts_at));
      r.byHour[h] = (r.byHour[h] ?? 0) + row.party_size;
    }
  }
  r.noShowRate = decided ? Math.round((r.noShows / decided) * 100) : 0;
  return r;
}

export interface GuestVisit { starts_at: string; party_size: number; status: string }

export function guestSummary(visits: ReadonlyArray<GuestVisit>, now: Date = new Date()) {
  const past = visits.filter((v) => new Date(v.starts_at) <= now);
  const came = past.filter((v) => SERVED.has(v.status));
  const last = came.map((v) => v.starts_at).sort().at(-1) ?? null;
  return {
    visits: came.length,
    noShows: past.filter((v) => v.status === "no_vino").length,
    upcoming: visits.filter((v) => new Date(v.starts_at) > now && occupiesTable(v.status)).length,
    lastVisit: last,
  };
}

export const GUEST_TAGS = ["VIP", "Cliente frecuente", "Alergia", "Vegetariano", "Cumpleaños", "Mesa preferida", "Accesibilidad"] as const;
