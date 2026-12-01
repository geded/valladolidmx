/**
 * Reservar mesa · Etapa 2 en el Portal: plano de mesas (ver y acomodar),
 * lista de espera, ficha del comensal y reportes. Mismo lenguaje visual
 * que la agenda de la Etapa 1.
 */
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Trash2, Users } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  addWaitlist, assignReservationTable, getGuestProfile, getTableFloor, getTableReport,
  saveGuestNote, saveTableFloor, setWaitlistStatus,
} from "@/lib/commerce/table-floor.functions";
import { AREA_MAX, AREA_MIN, CELLS_PER_M, cellsToM, TABLE_H_MAX, TABLE_W_MAX, FLOOR_COLS, FLOOR_ROWS, GUEST_TAGS, TABLE_FEATURES, TABLE_KINDS, ZONE_SUGGESTIONS, floorFromGroups, floorZones, floorReservationsDuring, tableFootprint, tableKind, zoneSize, type FloorTable, type TableKind } from "@/lib/commerce/table-floor";

/** Forma visual de cada tipo de mesa en el plano. */
export function tableShapeClass(t: Pick<FloorTable, "kind" | "round">): string {
  switch (tableKind(t)) {
    case "redonda": return "rounded-full";
    case "alta": return "rounded-full ring-2 ring-accent ring-offset-1 ring-offset-background";
    case "cajon": return "rounded-xl border-y-4";
    case "barra": return "rounded-md border-b-4";
    case "rectangular": return "rounded-md";
    default: return "rounded-lg";
  }
}
const featureMark = (t: FloorTable) => (t.features?.includes("Sombrilla") ? "☂ " : "") + (tableKind(t) === "alta" ? "↑ " : "");
import { TABLE_SOURCE_LABEL, formatTableDate, formatTableTime, occupiesTable, tableBookingError } from "@/lib/commerce/table-booking";
import type { TableReservationRow } from "@/lib/commerce/table-booking.functions";

const floorKey = (b: string, d: string) => ["portal", "table-floor", b, d];

export function useTableFloor(businessId: string, date: string) {
  const fn = useServerFn(getTableFloor);
  return useQuery({ queryKey: floorKey(businessId, date), queryFn: () => fn({ data: { businessId, date } }), refetchInterval: 60_000 });
}

/* ---------------------------- Plano ---------------------------- */

export function FloorPlanView({ businessId, date, reservations, canManage }: {
  businessId: string; date: string; reservations: TableReservationRow[]; canManage: boolean;
}) {
  const q = useTableFloor(businessId, date);
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [time, setTime] = useState("");
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => { setPicked(null); setTime(""); }, [date]);
  const assignFn = useServerFn(assignReservationTable);
  const assign = useMutation({
    mutationFn: (v: { id: string; tableId: string | null }) => assignFn({ data: v }),
    onSuccess: () => { setPicked(null); void qc.invalidateQueries({ queryKey: floorKey(businessId, date) }); },
    onError: (e: Error) => toast.error(tableBookingError(e.message)),
  });
  if (!q.data) return <p className="text-sm text-muted-foreground">Cargando plano…</p>;
  const plan = q.data.plan.length ? q.data.plan : floorFromGroups(q.data.groups);
  if (editing) return <FloorEditor businessId={businessId} initial={plan} onClose={() => { setEditing(false); void qc.invalidateQueries({ queryKey: floorKey(businessId, date) }); }} />;

  const clock = new Intl.DateTimeFormat("es-MX", { timeZone: "America/Merida", hour: "2-digit", minute: "2-digit", hour12: false }).format(now);
  const at = new Date(`${date}T${time || clock}:00-06:00`);
  const active = reservations.filter((r) => occupiesTable(r.status) && new Date(r.ends_at).getTime() > now.getTime());
  const pickedRow = active.find((r) => r.id === picked);
  const windowStart = pickedRow ? new Date(pickedRow.starts_at) : at;
  const windowEnd = pickedRow ? new Date(pickedRow.ends_at) : new Date(at.getTime() + 1);
  const visible = floorReservationsDuring(reservations, windowStart, windowEnd);
  const byTable = new Map<string, TableReservationRow[]>();
  for (const r of visible) {
    const t = q.data.assigned[r.id];
    if (t) byTable.set(t, [...(byTable.get(t) ?? []), r]);
  }
  const unassigned = active.filter((r) => !q.data.assigned[r.id]);

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-sm">
          Hora del plano
          <Input type="time" aria-label="Hora del plano" value={pickedRow ? new Intl.DateTimeFormat("es-MX", { timeZone: "America/Merida", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(pickedRow.starts_at)) : time || clock}
            onChange={(e) => { setTime(e.target.value); setPicked(null); }} className="w-32" />
        </label>
        <p className="text-sm text-muted-foreground">
          {pickedRow ? `Toca la mesa para ${pickedRow.guest_name} (${pickedRow.party_size} pers.)` : "Toca una reservación y luego su mesa."}
        </p>
        {canManage ? <Button size="sm" variant="outline" onClick={() => setEditing(true)}>Acomodar mesas</Button> : null}
      </div>
      {!q.data.plan.length ? (
        <p className="rounded-lg border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
          Este plano se armó con tus mesas de «Ajustes». Usa «Acomodar mesas» para moverlas, nombrarlas y separarlas por zona.
        </p>
      ) : null}
      <FloorGrid plan={plan} render={(t) => {
        const rows = byTable.get(t.id) ?? [];
        const seated = rows.some((r) => r.status === "sentada" || r.status === "llego");
        const first = rows[0];
        const tone = seated ? "bg-primary text-primary-foreground" : rows.length ? "bg-warning/30" : "bg-card";
        return (
          <button type="button" aria-label={`${t.label}: ${seated ? "Ocupada" : first ? "Reservada" : "Libre"}`} disabled={!pickedRow || assign.isPending}
            onClick={() => pickedRow && assign.mutate({ id: pickedRow.id, tableId: t.id })}
            className={`flex h-full w-full flex-col items-center justify-center border border-border text-[11px] leading-tight shadow-soft ${tableShapeClass(t)} ${tone} ${pickedRow && pickedRow.party_size > t.seats ? "opacity-50" : ""}`}>
            <span className="font-semibold">{featureMark(t)}{t.label}</span>
            <span>{first ? `${formatTableTime(first.starts_at)} · ${first.guest_name.split(" ")[0]}` : `${t.seats} lug.`}</span>
          </button>
        );
      }} />
      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><i className="size-3 rounded bg-card ring-1 ring-border" />Libre</span>
        <span className="flex items-center gap-1"><i className="size-3 rounded bg-warning/30" />Reservada</span>
        <span className="flex items-center gap-1"><i className="size-3 rounded bg-primary" />Ocupada</span>
      </div>
      <div>
        <p className="mb-1 text-sm font-semibold">Reservaciones del día</p>
        <ul className="flex flex-wrap gap-2">
          {active.map((r) => {
            const t = plan.find((x) => x.id === q.data.assigned[r.id]);
            return (
              <li key={r.id}>
                <Button size="sm" variant={picked === r.id ? "default" : unassigned.includes(r) ? "outline" : "secondary"} onClick={() => setPicked(picked === r.id ? null : r.id)}>
                  {formatTableTime(r.starts_at)} {r.guest_name.split(" ")[0]} · {r.party_size}{t ? ` · ${t.label}` : ""}
                </Button>
              </li>
            );
          })}
          {active.length === 0 ? <li className="text-sm text-muted-foreground">Sin reservaciones este día.</li> : null}
        </ul>
        {pickedRow && q.data.assigned[pickedRow.id] ? (
          <Button size="sm" variant="ghost" className="mt-2" onClick={() => assign.mutate({ id: pickedRow.id, tableId: null })}>Quitar mesa</Button>
        ) : null}
      </div>
    </section>
  );
}

export function FloorGrid({ plan, render, zones: only, gridRef }: { plan: FloorTable[]; render: (t: FloorTable) => React.ReactNode; zones?: string[]; gridRef?: (zone: string, el: HTMLDivElement | null) => void }) {
  const zones = only ?? floorZones(plan);
  return (
    <div className="space-y-3">
      {zones.map((z) => {
        const { cols, rows } = zoneSize(plan, z);
        return (
          <div key={z}>
            {zones.length > 1 || only ? <p className="mb-1 text-xs font-semibold text-muted-foreground">{z} · {cellsToM(cols)} × {cellsToM(rows)} m</p> : null}
            <div ref={gridRef ? (el) => gridRef(z, el) : undefined} className="relative w-full touch-none overflow-hidden rounded-xl border border-border bg-muted/30"
              style={{ aspectRatio: `${cols} / ${rows}`, backgroundImage: "linear-gradient(var(--color-border) 1px, transparent 1px), linear-gradient(90deg, var(--color-border) 1px, transparent 1px)", backgroundSize: `${100 / cols}% ${100 / rows}%` }}>
              {plan.filter((t) => t.zone === z).map((t) => (
                <div key={t.id} className="absolute p-0.5" style={{ left: `${(t.x / cols) * 100}%`, top: `${(t.y / rows) * 100}%`, width: `${(tableFootprint(t).w / cols) * 100}%`, height: `${(tableFootprint(t).h / rows) * 100}%` }}>
                  {render(t)}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function FloorEditor({ businessId, initial, onClose }: { businessId: string; initial: FloorTable[]; onClose: () => void }) {
  const [plan, setPlan] = useState<FloorTable[]>(initial);
  const [sel, setSel] = useState<string | null>(null);
  const grids = useRef(new Map<string, HTMLDivElement>());
  const drag = useRef<string | null>(null);
  const [extraZones, setExtraZones] = useState<string[]>([]);
  const zones = [...new Set([...floorZones(plan), ...extraZones])];
  const [zone, setZone] = useState<string>(zones[0] ?? "Salón");
  const [newZone, setNewZone] = useState("");
  const [pendingSizes, setPendingSizes] = useState<Record<string, { cols: number; rows: number }>>({});
  const hasTables = plan.some((x) => x.zone === zone);
  const size = hasTables ? zoneSize(plan, zone) : (pendingSizes[zone] ?? { cols: FLOOR_COLS, rows: FLOOR_ROWS });
  const setSize = (p: { areaW?: number; areaL?: number }) => {
    const next = { cols: p.areaW ?? size.cols, rows: p.areaL ?? size.rows };
    setPendingSizes((m) => ({ ...m, [zone]: next }));
    setPlan((all) => all.map((x) => x.zone === zone ? { ...x, areaW: next.cols, areaL: next.rows } : x));
  };
  const addZone = (name?: string) => {
    const z = (name ?? newZone).trim().slice(0, 30);
    if (!z) return;
    if (!zones.includes(z)) setExtraZones((e) => [...e, z]);
    setZone(z); setNewZone(""); setSel(null);
  };
  const saveFn = useServerFn(saveTableFloor);
  const save = useMutation({
    mutationFn: () => saveFn({ data: { businessId, plan } }),
    onSuccess: () => { toast.success("Plano guardado. Tu página usa estas mesas."); onClose(); },
    onError: (e: Error) => toast.error(tableBookingError(e.message)),
  });
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const id = drag.current;
      if (!id) return;
      setPlan((p) => {
        const t = p.find((x) => x.id === id);
        const el = t ? grids.current.get(t.zone) : undefined;
        if (!t || !el) return p;
        const { cols, rows } = zoneSize(p, t.zone);
        const { w: fw, h: fh } = tableFootprint(t);
        const r = el.getBoundingClientRect();
        const x = Math.round(((e.clientX - r.left) / r.width) * cols - fw / 2);
        const y = Math.round(((e.clientY - r.top) / r.height) * rows - fh / 2);
        return p.map((m) => m.id === id ? { ...m, x: Math.min(Math.max(x, 0), cols - fw), y: Math.min(Math.max(y, 0), rows - fh) } : m);
      });
    };
    const up = () => { drag.current = null; };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
  }, []);
  const t = plan.find((x) => x.id === sel);
  const patch = (p: Partial<FloorTable>) => setPlan((all) => all.map((x) => x.id === sel ? { ...x, ...p } : x));
  const add = () => {
    const n = plan.reduce((m, x) => Math.max(m, Number(x.id.replace(/\D/g, "")) || 0), 0) + 1;
    const id = `m${n}`;
    setPlan((p) => [...p, { id, label: `Mesa ${n}`, seats: 4, zone, x: 0, y: 0, scale: CELLS_PER_M, kind: "cuadrada", features: zone.toLowerCase().includes("terraza") ? ["Aire libre"] : [], areaW: size.cols, areaL: size.rows }]);
    setSel(id);
  };
  return (
    <section className="space-y-3">
      <p className="text-sm text-muted-foreground">Elige la zona, pon sus medidas y arrastra las mesas. Toca una mesa para cambiar su nombre, lugares o zona.</p>
      <div className="space-y-2 rounded-xl border border-border bg-card p-3">
        <p className="text-sm font-semibold">Zonas</p>
        <div className="flex flex-wrap gap-2">
          {zones.map((z) => (
            <Button key={z} size="sm" variant={z === zone ? "default" : "outline"} onClick={() => { setZone(z); setSel(null); }}>
              {z} · {plan.filter((t) => t.zone === z).length}
            </Button>
          ))}
        </div>
        <div className="flex gap-2">
          <Input value={newZone} maxLength={30} placeholder="Nueva zona: Terraza, Barra…" onChange={(e) => setNewZone(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") addZone(); }} />
          <Button size="sm" variant="outline" disabled={!newZone.trim()} onClick={() => addZone()}><Plus className="mr-1 size-4" />Agregar zona</Button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {ZONE_SUGGESTIONS.filter((z) => !zones.includes(z)).map((z) => (
            <button key={z} type="button" onClick={() => addZone(z)} className="rounded-full border border-dashed border-border px-3 py-1 text-xs text-muted-foreground hover:border-primary hover:text-foreground">+ {z}</button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm">Ancho del área (m)<Input type="number" min={cellsToM(AREA_MIN)} max={cellsToM(AREA_MAX)} step={0.5} className="mt-1" value={cellsToM(size.cols)} onChange={(e) => setSize({ areaW: Math.round(Number(e.target.value) * CELLS_PER_M) })} /></label>
          <label className="text-sm">Largo del área (m)<Input type="number" min={cellsToM(AREA_MIN)} max={cellsToM(AREA_MAX)} step={0.5} className="mt-1" value={cellsToM(size.rows)} onChange={(e) => setSize({ areaL: Math.round(Number(e.target.value) * CELLS_PER_M) })} /></label>
        </div>
        {plan.some((t) => t.zone === zone) ? null : <p className="text-xs text-muted-foreground">Zona nueva: pon sus medidas y toca «Agregar mesa». Se guarda al tener al menos una mesa.</p>}
      </div>
      <FloorGrid zones={[zone]} gridRef={(z, el) => { if (el) grids.current.set(z, el); else grids.current.delete(z); }} plan={plan} render={(x) => (
        <button type="button" onPointerDown={(e) => { e.preventDefault(); drag.current = x.id; setSel(x.id); }}
          className={`flex h-full w-full cursor-grab flex-col items-center justify-center border text-[11px] shadow-soft ${tableShapeClass(x)} ${sel === x.id ? "border-primary bg-primary/15" : "border-border bg-card"}`}>
          <span className="font-semibold">{featureMark(x)}{x.label}</span><span>{x.seats} lug.</span>
        </button>
      )} />
      {t ? (
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-card p-3">
          <label className="text-sm">Nombre<Input className="mt-1" value={t.label} onChange={(e) => patch({ label: e.target.value })} /></label>
          <label className="text-sm">Lugares<Input type="number" min={1} max={30} className="mt-1" value={t.seats} onChange={(e) => patch({ seats: Number(e.target.value) || 1 })} /></label>
          <label className="text-sm">Zona
            <select className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-2 text-base md:text-sm" value={t.zone}
              onChange={(e) => { const z = e.target.value; const s2 = zoneSize(plan, z); patch({ zone: z, areaW: s2.cols, areaL: s2.rows, x: 0, y: 0 }); setZone(z); }}>
              {zones.map((z) => <option key={z} value={z}>{z}</option>)}
            </select>
          </label>
          <div className="flex items-end justify-end">
            <Button size="sm" variant="ghost" className="text-destructive" onClick={() => { setPlan((p) => p.filter((x) => x.id !== sel)); setSel(null); }}><Trash2 className="mr-1 size-4" />Quitar mesa</Button>
          </div>
          <div className="col-span-2">
            <p className="text-sm">Tipo de mesa</p>
            <div className="mt-1 grid grid-cols-3 gap-1.5">
              {TABLE_KINDS.map((k) => (
                <button key={k.id} type="button" aria-pressed={tableKind(t) === k.id}
                  onClick={() => { const { cols } = zoneSize(plan, t.zone); patch({ kind: k.id as TableKind, round: k.id === "redonda", w: k.w, h: k.h, x: Math.min(t.x, cols - k.w) }); }}
                  className={`flex flex-col items-center gap-1 rounded-lg border p-2 text-[11px] ${tableKind(t) === k.id ? "border-primary bg-primary/10 font-semibold" : "border-border bg-background"}`}>
                  <span className={`block h-4 border border-foreground/40 bg-muted ${tableShapeClass({ kind: k.id })}`} style={{ width: `${k.w * 10}px` }} />
                  {k.label}
                </button>
              ))}
            </div>
          </div>
          <div className="col-span-2">
            <p className="text-sm">Tamaño con sillas (cada cuadro = 50 cm)</p>
            <div className="mt-1 grid grid-cols-2 gap-2">
              {([["w", "Ancho", TABLE_W_MAX], ["h", "Fondo", TABLE_H_MAX]] as const).map(([key, label, max]) => {
                const fp = tableFootprint(t);
                const val = fp[key];
                const set = (n: number) => {
                  const { cols, rows } = zoneSize(plan, t.zone);
                  const v = Math.min(Math.max(n, 1), max, key === "w" ? cols : rows);
                  patch(key === "w" ? { w: v, x: Math.min(t.x, cols - v) } : { h: v, y: Math.min(t.y, rows - v) });
                };
                return (
                  <div key={key} className="flex items-center justify-between rounded-lg border border-border bg-background px-2 py-1">
                    <span className="text-xs">{label}</span>
                    <div className="flex items-center gap-1">
                      <Button type="button" size="sm" variant="outline" className="h-8 w-8 p-0" aria-label={`Reducir ${label.toLowerCase()}`} disabled={val <= 1} onClick={() => set(val - 1)}>−</Button>
                      <span className="w-12 text-center text-sm font-semibold">{cellsToM(val)} m</span>
                      <Button type="button" size="sm" variant="outline" className="h-8 w-8 p-0" aria-label={`Aumentar ${label.toLowerCase()}`} disabled={val >= max} onClick={() => set(val + 1)}>+</Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="col-span-2">
            <p className="text-sm">Detalles</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {TABLE_FEATURES.map((f) => {
                const on = t.features?.includes(f) ?? false;
                return (
                  <button key={f} type="button" aria-pressed={on}
                    onClick={() => patch({ features: on ? (t.features ?? []).filter((x) => x !== f) : [...(t.features ?? []), f] })}
                    className={`rounded-full border px-3 py-1 text-xs ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground"}`}>
                    {f}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={add}><Plus className="mr-1 size-4" />Agregar mesa</Button>
        <Button size="sm" disabled={save.isPending || plan.length === 0} onClick={() => save.mutate()}>{save.isPending ? "Guardando…" : "Guardar plano"}</Button>
        <Button size="sm" variant="ghost" onClick={onClose}>Cancelar</Button>
      </div>
    </section>
  );
}

/* ------------------------ Lista de espera ------------------------ */

const WAIT_LABEL: Record<string, string> = { esperando: "Esperando", avisado: "Avisado", sentado: "Sentado", se_fue: "Se fue" };

export function WaitlistView({ businessId, date }: { businessId: string; date: string }) {
  const q = useTableFloor(businessId, date);
  const qc = useQueryClient();
  const addFn = useServerFn(addWaitlist);
  const setFn = useServerFn(setWaitlistStatus);
  const [name, setName] = useState(""); const [phone, setPhone] = useState("");
  const [party, setParty] = useState(2); const [quoted, setQuoted] = useState(15);
  const refresh = () => qc.invalidateQueries({ queryKey: floorKey(businessId, date) });
  const add = useMutation({
    mutationFn: () => addFn({ data: { businessId, name: name.trim(), party, quoted, ...(phone ? { phone } : {}) } }),
    onSuccess: () => { setName(""); setPhone(""); void refresh(); },
    onError: (e: Error) => toast.error(tableBookingError(e.message)),
  });
  const set = useMutation({
    mutationFn: (v: { id: string; status: "esperando" | "avisado" | "sentado" | "se_fue" }) => setFn({ data: v }),
    onSuccess: refresh, onError: (e: Error) => toast.error(tableBookingError(e.message)),
  });
  const list = q.data?.waitlist ?? [];
  const waiting = list.filter((w) => w.status === "esperando" || w.status === "avisado");
  return (
    <section className="space-y-3">
      <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-card p-3">
        <label className="col-span-2 text-sm">Nombre<Input className="mt-1" value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="text-sm">WhatsApp (opcional)<Input className="mt-1" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
        <label className="text-sm">Personas<Input type="number" min={1} max={60} className="mt-1" value={party} onChange={(e) => setParty(Number(e.target.value) || 1)} /></label>
        <label className="text-sm">Espera estimada (min)<Input type="number" min={0} max={240} className="mt-1" value={quoted} onChange={(e) => setQuoted(Number(e.target.value) || 0)} /></label>
        <div className="flex items-end"><Button className="w-full" disabled={!name.trim() || add.isPending} onClick={() => add.mutate()}><Plus className="mr-1 size-4" />Anotar</Button></div>
      </div>
      <p className="text-sm text-muted-foreground">{waiting.length} en espera · {waiting.reduce((n, w) => n + w.party_size, 0)} personas</p>
      <ul className="space-y-2">
        {list.map((w) => {
          const mins = Math.max(0, Math.round((Date.now() - new Date(w.created_at).getTime()) / 60_000));
          const msg = encodeURIComponent(`Hola ${w.guest_name.split(" ")[0]}, tu mesa ya está lista. Te esperamos.`);
          return (
            <li key={w.id} className="rounded-xl border border-border bg-card p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{w.guest_name} · {w.party_size} pers.</p>
                  <p className="text-xs text-muted-foreground">Lleva {mins} min · estimado {w.quoted_minutes} min</p>
                </div>
                <Badge variant={w.status === "esperando" && mins > w.quoted_minutes ? "destructive" : "secondary"}>{WAIT_LABEL[w.status] ?? w.status}</Badge>
              </div>
              {w.status === "esperando" || w.status === "avisado" ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {w.guest_phone ? (
                    <Button asChild size="sm" variant="outline" onClick={() => set.mutate({ id: w.id, status: "avisado" })}>
                      <a href={`https://wa.me/${w.guest_phone.replace(/\D/g, "").replace(/^(\d{10})$/, "52$1")}?text=${msg}`} target="_blank" rel="noreferrer">Avisar por WhatsApp</a>
                    </Button>
                  ) : null}
                  <Button size="sm" onClick={() => set.mutate({ id: w.id, status: "sentado" })}>Sentar</Button>
                  <Button size="sm" variant="outline" onClick={() => set.mutate({ id: w.id, status: "se_fue" })}>Se fue</Button>
                </div>
              ) : null}
            </li>
          );
        })}
        {list.length === 0 ? <li className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">Nadie en espera hoy.</li> : null}
      </ul>
    </section>
  );
}

/* ------------------------ Ficha del comensal ------------------------ */

export function GuestProfileCard({ businessId, phone, name }: { businessId: string; phone: string; name: string }) {
  const fn = useServerFn(getGuestProfile);
  const saveFn = useServerFn(saveGuestNote);
  const q = useQuery({ queryKey: ["portal", "table-guest", businessId, phone], queryFn: () => fn({ data: { businessId, phone } }) });
  const [tags, setTags] = useState<string[]>([]);
  const [note, setNote] = useState("");
  useEffect(() => { if (q.data) { setTags(q.data.tags); setNote(q.data.note); } }, [q.data]);
  const save = useMutation({
    mutationFn: () => saveFn({ data: { businessId, key: q.data!.key, tags, note } }),
    onSuccess: () => toast.success("Ficha guardada"),
    onError: (e: Error) => toast.error(tableBookingError(e.message)),
  });
  if (q.isLoading) return <p className="text-xs text-muted-foreground">Cargando ficha…</p>;
  if (!q.data) return <p className="text-xs text-muted-foreground">Sin teléfono válido para la ficha.</p>;
  const s = q.data.summary;
  return (
    <div className="mt-2 space-y-2 rounded-lg border border-border bg-muted/30 p-3 text-sm">
      <p className="flex items-center gap-1 font-semibold"><Users className="size-4" />{name}</p>
      <p className="text-xs text-muted-foreground">
        {s.visits} visitas · {s.noShows} no vino · {s.upcoming} próximas{s.lastVisit ? ` · última ${formatTableDate(s.lastVisit)}` : ""}
      </p>
      <div className="flex flex-wrap gap-1">
        {GUEST_TAGS.map((tag) => (
          <Button key={tag} size="sm" variant={tags.includes(tag) ? "default" : "outline"} className="h-7 rounded-pill px-2 text-xs"
            onClick={() => setTags((t) => t.includes(tag) ? t.filter((x) => x !== tag) : [...t, tag])}>{tag}</Button>
        ))}
      </div>
      <textarea className="min-h-16 w-full rounded-md border border-input bg-background p-2 text-sm" placeholder="Preferencias, alergias, mesa favorita…" value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} />
      <Button size="sm" disabled={save.isPending} onClick={() => save.mutate()}>Guardar ficha</Button>
    </div>
  );
}

/* ---------------------------- Reportes ---------------------------- */

export function TableReportsView({ businessId }: { businessId: string }) {
  const [days, setDays] = useState(30);
  const fn = useServerFn(getTableReport);
  const q = useQuery({ queryKey: ["portal", "table-report", businessId, days], queryFn: () => fn({ data: { businessId, days } }) });
  const r = q.data;
  const hours = r ? Object.entries(r.byHour).sort((a, b) => a[0].localeCompare(b[0])) : [];
  const peak = Math.max(1, ...hours.map(([, n]) => n));
  return (
    <section className="space-y-3">
      <div className="flex gap-2">
        {[7, 30, 90].map((d) => <Button key={d} size="sm" variant={days === d ? "default" : "outline"} className="rounded-pill" onClick={() => setDays(d)}>{d} días</Button>)}
      </div>
      {!r ? <p className="text-sm text-muted-foreground">Calculando…</p> : (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ["Reservaciones", r.reservations], ["Personas atendidas", r.guests],
              ["No vinieron", `${r.noShows} (${r.noShowRate}%)`], ["Por Valladolid.mx", r.platformGuests],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-border bg-card p-3">
                <p className="text-xs text-muted-foreground">{k}</p><p className="text-xl font-semibold">{v}</p>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="mb-2 text-sm font-semibold">De dónde llegaron (personas)</p>
            {Object.entries(r.bySource).map(([k, v]) => <p key={k} className="flex justify-between text-sm"><span>{TABLE_SOURCE_LABEL[k] ?? k}</span><span>{v}</span></p>)}
            {Object.keys(r.bySource).length === 0 ? <p className="text-sm text-muted-foreground">Aún sin visitas atendidas.</p> : null}
          </div>
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="mb-2 text-sm font-semibold">Horas con más gente</p>
            {hours.map(([h, n]) => (
              <div key={h} className="flex items-center gap-2 text-xs">
                <span className="w-10">{h}:00</span>
                <span className="h-3 rounded bg-primary" style={{ width: `${(n / peak) * 80}%` }} /><span>{n}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Cancelaciones: {r.cancelled}.</p>
        </>
      )}
    </section>
  );
}
