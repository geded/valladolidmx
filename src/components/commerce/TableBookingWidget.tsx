/**
 * TableBookingWidget — bloque «Reservar mesa» de la ficha del restaurante.
 * Solo aparece cuando Administración activó el modo «mesas» y el restaurante
 * configuró sus mesas; si no, no dibuja nada y la plantilla queda igual.
 * La disponibilidad viene siempre de `restaurant_public_slots`.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CalendarDays, Check, Clock, Minus, Plus, Users, MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FloorGrid, tableShapeClass } from "@/components/commerce/TableFloorTools";
import type { FloorTable } from "@/lib/commerce/table-floor";
import { sendTableBookingNotices } from "@/lib/commerce/table-booking.functions";
import {
  formatTableDate,
  formatTableTime,
  meridaToday,
  tableBookingError,
  futureTableSlots,
  tableZoneAvailable,
  type PublicTableSlot,
} from "@/lib/commerce/table-booking";

type Config = {
  enabled: boolean;
  min_party?: number;
  policies?: string | null;
  max_party?: number;
  max_days_ahead?: number;
  confirm_mode?: string;
  zones?: string[];
};
type Slot = PublicTableSlot;
type Rpc = (
  fn: string,
  args: Record<string, unknown>,
) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
const rpc = (supabase.rpc as unknown as Rpc).bind(supabase);

const OCCASIONS = ["", "Cumpleaños", "Aniversario", "Reunión de negocios", "Cita", "Celebración"];

function minutes(t: string): number {
  const [h, m] = t.split(":");
  return Number(h) * 60 + Number(m ?? 0);
}

function to12h(t: string): string {
  const m = minutes(t);
  const h = Math.floor(m / 60);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "a. m." : "p. m."}`;
}

function reasonText(code: string, party: number, maxParty: number, minParty: number): string {
  switch (code) {
    case "above_max_party":
      return `En línea se reservan hasta ${maxParty} personas. Para grupos más grandes, contacta al restaurante.`;
    case "below_min_party":
      return `Este restaurante recibe reservaciones desde ${minParty} personas.`;
    case "too_far_ahead":
      return "Todavía no se puede reservar para esa fecha. Prueba un día más cercano.";
    case "closed_day":
      return "El restaurante no abre reservaciones ese día. Prueba otra fecha.";
    case "no_hours":
      return "El restaurante no recibe reservaciones ese día. Prueba otra fecha.";
    case "same_day_cutoff":
      return "Ya pasó la hora límite para reservar hoy. Prueba mañana u otro día.";
    default:
      return `Ya no quedan mesas para ${party} ese día. Prueba otra fecha o menos personas.`;
  }
}

function addDays(iso: string, n: number): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function TableBookingWidget({
  businessId,
  businessName,
}: {
  businessId: string;
  businessName: string;
}) {
  const notify = useServerFn(sendTableBookingNotices);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 15_000);
    window.addEventListener("focus", tick);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", tick);
    };
  }, []);
  const today = useMemo(() => (mounted ? meridaToday(new Date(now)) : ""), [mounted, now]);

  const config = useQuery({
    queryKey: ["table-booking-config", businessId],
    enabled: mounted,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await rpc("restaurant_public_booking_config", {
        _business_id: businessId,
      });
      if (error) return { enabled: false } as Config;
      return (data ?? { enabled: false }) as Config;
    },
  });

  const [date, setDate] = useState("");
  const [party, setParty] = useState(2);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [occasion, setOccasion] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);
  const [zone, setZone] = useState("");
  const [tableId, setTableId] = useState<string | null>(null);
  const pickVersion = useRef(0);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{
    folio: string;
    status: string;
    starts_at: string;
    party_size: number;
    manage_token?: string;
    zone?: string | null;
  } | null>(null);
  const [notice, setNotice] = useState("");
  const [hold, setHold] = useState<{ token: string; expires_at: string } | null>(null);
  const holdRef = useRef<string | null>(null);
  const detailsRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    holdRef.current = hold?.token ?? null;
  }, [hold]);
  useEffect(
    () => () => {
      if (holdRef.current) void rpc("restaurant_release_hold", { _token: holdRef.current });
    },
    [],
  );
  useEffect(() => {
    if (!hold) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [hold]);
  const holdLeft = hold
    ? Math.max(0, Math.floor((new Date(hold.expires_at).getTime() - now) / 1000))
    : 0;

  async function pickSlot(s: Slot | null, selectedZone = "", pickedTable: string | null = null) {
    const version = ++pickVersion.current;
    setError(null);
    if (!s) {
      if (hold) void rpc("restaurant_release_hold", { _token: hold.token });
      setHold(null);
      setSlot(null);
      setZone("");
      setTableId(null);
      setPicking(false);
      return;
    }
    if (
      new Date(s.starts_at).getTime() <= Date.now() ||
      (!pickedTable && !tableZoneAvailable(s, selectedZone))
    )
      return;
    setPicking(true);
    setZone(selectedZone);
    setTableId(pickedTable);
    setSlot(s);
    window.setTimeout(
      () => detailsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      150,
    );
    const { data, error: err } = pickedTable
      ? await rpc("restaurant_hold_table", {
          _business_id: businessId,
          _starts_at: s.starts_at,
          _party: party,
          _replace: hold?.token ?? null,
          _table_id: pickedTable,
        })
      : await rpc("restaurant_hold_slot", {
          _business_id: businessId,
          _starts_at: s.starts_at,
          _party: party,
          _replace: hold?.token ?? null,
          _zone: selectedZone || null,
        });
    if (version !== pickVersion.current) {
      const stale = data as { token?: string } | null;
      if (stale?.token) void rpc("restaurant_release_hold", { _token: stale.token });
      return;
    }
    setPicking(false);
    if (err) {
      setSlot(null);
      setHold(null);
      setTableId(null);
      setError(
        pickedTable
          ? "Alguien acaba de tomar esa mesa. Elige otra."
          : "Alguien acaba de tomar esa hora. Elige otra.",
      );
      void slots.refetch();
      void tablesQ.refetch();
      return;
    }
    setHold(data as { token: string; expires_at: string });
  }

  useEffect(() => {
    if (today && !date) setDate(today);
  }, [today, date]);

  const slots = useQuery({
    queryKey: ["table-booking-slots", businessId, date, party],
    enabled: Boolean(config.data?.enabled && date),
    staleTime: 30_000,
    refetchInterval: hold ? false : 60_000,
    queryFn: async () => {
      const { data, error } = await rpc("restaurant_public_slots", {
        _business_id: businessId,
        _date: date,
        _party: party,
        _zone: null,
      });
      if (error) throw new Error(error.message);
      return (data ?? []) as Slot[];
    },
  });

  const [prefTime, setPrefTime] = useState("");
  const available = useMemo(() => futureTableSlots(slots.data ?? [], now), [slots.data, now]);
  const chosen = available.find((s) => s.slot_time.slice(0, 5) === prefTime);
  const tablesQ = useQuery({
    queryKey: ["table-booking-tables", businessId, chosen?.starts_at, party, hold?.token],
    enabled: Boolean(chosen),
    queryFn: async () => {
      if (!chosen) return [];
      const { data, error } = await rpc("restaurant_public_tables", {
        _business_id: businessId,
        _starts_at: chosen.starts_at,
        _party: party,
        _hold: hold?.token ?? null,
      });
      if (error) throw new Error(error.message);
      return (data ?? []) as (FloorTable & { free: boolean })[];
    },
  });
  useEffect(() => {
    if (!available.some((s) => s.slot_time.slice(0, 5) === prefTime)) {
      setPrefTime(available[0]?.slot_time.slice(0, 5) ?? "");
    }
  }, [available, prefTime]);
  useEffect(() => {
    if (!slot || new Date(slot.starts_at).getTime() > now) return;
    ++pickVersion.current;
    if (hold?.token) void rpc("restaurant_release_hold", { _token: hold.token });
    setHold(null);
    setSlot(null);
    setZone("");
    setPicking(false);
  }, [now, slot, hold]);
  const reason = useQuery({
    queryKey: ["table-booking-reason", businessId, date, party],
    enabled: Boolean(
      config.data?.enabled && date && slots.data && !slots.data.some((x) => x.available),
    ),
    queryFn: async () => {
      const { data } = await rpc("restaurant_no_availability_reason", {
        _business_id: businessId,
        _date: date,
        _party: party,
      });
      return (data as string | null) ?? null;
    },
  });

  if (!config.data?.enabled) return null;
  const minParty = Math.max(1, config.data.min_party ?? 1);
  const maxParty = config.data.max_party ?? 8;
  const maxDate = addDays(today || date, config.data.max_days_ahead ?? 60);

  async function submit() {
    if (!slot) return;
    setBusy(true);
    setError(null);
    const { data, error: err } = await rpc(tableId ? "restaurant_book_table" : "restaurant_book", {
      _business_id: businessId,
      _starts_at: slot.starts_at,
      _party: party,
      _name: name,
      _phone: phone,
      ...(tableId ? { _table_id: tableId } : { _zone: zone || null }),
      _email: email || null,
      _occasion: occasion || null,
      _note: note || null,
      _source: "pagina",
      _hold: hold?.token ?? null,
    });
    setBusy(false);
    if (err) {
      setError(tableBookingError(err.message));
      if (err.message.includes("slot_unavailable")) {
        setSlot(null);
        setHold(null);
        void slots.refetch();
      }
      return;
    }
    const r = data as {
      id: string;
      folio: string;
      status: string;
      starts_at: string;
      party_size: number;
      manage_token: string;
      zone?: string | null;
    };
    holdRef.current = null;
    setHold(null);
    setDone(r);
    setNotice("Preparando los avisos de tu reservación…");
    void notify({ data: { reservationId: r.id, manageToken: r.manage_token } })
      .then((result) => {
        setNotice(
          result.email === "sent"
            ? "Enviamos el detalle a tu correo."
            : result.whatsapp === "accepted"
              ? "El aviso fue enviado a WhatsApp. Conserva también este enlace."
              : "Tu reservación está guardada. Conserva el folio y este enlace aunque no recibas un aviso.",
        );
      })
      .catch(() =>
        setNotice(
          "Tu reservación está guardada. No pudimos completar los avisos; conserva el folio y este enlace.",
        ),
      );
  }

  if (done) {
    return (
      <section
        id="reservar-mesa"
        data-eb-anchor
        className="mt-8 scroll-mt-24 rounded-2xl border border-border bg-card p-5 shadow-soft sm:mt-10 sm:p-6"
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
            <Check className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-xl">
              {done.status === "pendiente" ? "Solicitud enviada" : "¡Mesa reservada!"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {businessName} · {done.party_size} personas · {formatTableDate(done.starts_at)},{" "}
              {formatTableTime(done.starts_at)}
              {done.zone ? ` · ${done.zone}` : ""}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">Folio {done.folio}</p>
            <p className="mt-2 text-sm" role="status">
              {notice}
            </p>
            {done.status === "pendiente" ? (
              <p className="mt-2 text-sm">
                Todavía falta que el restaurante confirme tu solicitud.
              </p>
            ) : null}
            {done.manage_token ? (
              <Link
                to="/reservacion-mesa/$token"
                params={{ token: done.manage_token }}
                className="mt-3 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                Cambiar o cancelar mi reservación
              </Link>
            ) : null}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="reservar-mesa"
      data-eb-anchor
      className="mt-8 scroll-mt-24 rounded-2xl border border-border bg-card p-5 shadow-soft sm:mt-10 sm:p-6"
    >
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
        Reservar mesa
      </p>
      <h2 className="mt-1 text-2xl">Aparta tu mesa en {businessName}</h2>
      <p className="mt-1 text-sm text-muted-foreground">Sin costo. Elige personas, fecha y hora.</p>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="col-span-2 text-sm font-medium sm:col-span-1">
          <span className="flex items-center gap-1.5">
            <Users className="size-4" aria-hidden /> Personas
          </span>
          <div className="mt-1 flex h-10 items-center justify-between rounded-md border border-input px-2">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label="Menos personas"
              disabled={party <= minParty}
              onClick={() => {
                setParty((p) => Math.max(minParty, p - 1));
                void pickSlot(null);
              }}
            >
              <Minus className="size-4" />
            </Button>
            <span aria-live="polite">
              {party} {party === 1 ? "persona" : "personas"}
            </span>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label="Más personas"
              disabled={party >= maxParty}
              onClick={() => {
                setParty((p) => Math.min(maxParty, p + 1));
                void pickSlot(null);
              }}
            >
              <Plus className="size-4" />
            </Button>
          </div>
        </div>
        <label className="block min-w-0 text-sm font-medium">
          <span className="flex items-center gap-1.5">
            <CalendarDays className="size-4" aria-hidden /> Fecha
          </span>
          <Input
            type="date"
            className="mt-1 block w-full min-w-0 appearance-none"
            value={date}
            min={today}
            max={maxDate}
            onChange={(e) => {
              setDate(e.target.value);
              void pickSlot(null);
              setPrefTime("");
            }}
          />
        </label>
        <label className="block min-w-0 text-sm font-medium">
          <span className="flex items-center gap-1.5">
            <Clock className="size-4" aria-hidden /> Hora
          </span>
          <select
            className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            value={prefTime}
            disabled={slots.isFetching || available.length === 0 || picking}
            onChange={(e) => {
              setPrefTime(e.target.value);
              void pickSlot(null);
            }}
          >
            {available.length === 0 ? (
              <option value="">
                {slots.isFetching ? "Buscando…" : "Sin horarios disponibles"}
              </option>
            ) : null}
            {available.map((s) => (
              <option key={s.starts_at} value={s.slot_time.slice(0, 5)}>
                {to12h(s.slot_time)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-5">
        <p className="flex items-center gap-1.5 text-sm font-semibold">
          <MapPin className="size-4" aria-hidden /> Zona
        </p>
        {slots.isError ? (
          <p className="mt-2 text-sm text-destructive">
            No pudimos consultar las mesas.{" "}
            <Button variant="link" onClick={() => void slots.refetch()}>
              Reintentar
            </Button>
          </p>
        ) : null}
        {slots.isLoading ? (
          <div className="mt-2 h-9 animate-pulse rounded-md bg-muted" aria-label="Buscando mesas" />
        ) : available.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            {reasonText(
              reason.data ?? ((slots.data ?? []).length ? "fully_booked" : "no_hours"),
              party,
              maxParty,
              minParty,
            )}
          </p>
        ) : (
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {["", ...(config.data.zones ?? [])].map((z) => (
              <Button
                key={z}
                type="button"
                variant={slot && !tableId && zone === z ? "default" : "outline"}
                aria-pressed={Boolean(slot && !tableId && zone === z)}
                className="h-auto min-h-10 whitespace-normal rounded-md px-3 py-2 text-sm"
                disabled={picking || !chosen || !tableZoneAvailable(chosen, z)}
                onClick={() => {
                  if (chosen) void pickSlot(chosen, z);
                }}
              >
                {z || "Cualquiera"}
              </Button>
            ))}
          </div>
        )}
        {chosen && (tablesQ.data?.length ?? 0) > 0 ? (
          <div className="mt-4">
            <p className="text-sm font-semibold">O elige tu mesa en el plano</p>
            <p className="mb-2 text-xs text-muted-foreground">
              Toca una mesa libre para {party} {party === 1 ? "persona" : "personas"}.
            </p>
            <FloorGrid
              plan={tablesQ.data ?? []}
              render={(t) => {
                const ft = t as FloorTable & { free: boolean };
                const mine = tableId === t.id;
                return (
                  <button
                    type="button"
                    disabled={picking || (!ft.free && !mine)}
                    aria-pressed={mine}
                    aria-label={`${t.label}, ${t.seats} lugares${ft.free || mine ? "" : ", ocupada"}`}
                    onClick={() => void pickSlot(chosen, "", t.id)}
                    className={`flex h-full w-full flex-col items-center justify-center border text-[11px] leading-tight shadow-soft ${tableShapeClass(t)} ${mine ? "bg-primary text-primary-foreground" : ft.free ? "border-success/60 bg-success/15" : "bg-muted text-muted-foreground opacity-50"}`}
                  >
                    <span className="font-semibold">{t.label}</span>
                    <span>{t.seats} lug.</span>
                  </button>
                );
              }}
            />
            <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <i className="size-3 rounded border border-success/60 bg-success/15" />
                Libre
              </span>
              <span className="flex items-center gap-1">
                <i className="size-3 rounded bg-muted opacity-50" />
                No disponible
              </span>
              <span className="flex items-center gap-1">
                <i className="size-3 rounded bg-primary" />
                Tu mesa
              </span>
            </div>
          </div>
        ) : null}
        {error && !slot ? (
          <p className="mt-2 text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        {slot ? (
          <p className="mt-3 rounded-md bg-muted px-3 py-2 text-sm">
            {party} {party === 1 ? "persona" : "personas"} · {formatTableDate(slot.starts_at)} ·{" "}
            {to12h(slot.slot_time)}
            {tableId
              ? ` · ${tablesQ.data?.find((t) => t.id === tableId)?.label ?? "Mesa elegida"}`
              : zone
                ? ` · ${zone}`
                : ""}
            {hold ? (
              holdLeft > 0 ? (
                <span className="block text-xs text-muted-foreground">
                  Te guardamos esta mesa {Math.floor(holdLeft / 60)}:
                  {String(holdLeft % 60).padStart(2, "0")} min mientras completas tus datos.
                </span>
              ) : (
                <span className="block text-xs text-destructive">
                  Se acabó el tiempo; puede que la mesa ya no esté. Puedes intentar reservar o
                  elegir otra hora.
                </span>
              )
            ) : null}
          </p>
        ) : null}
        {config.data.policies ? (
          <div className="mt-4 rounded-md border border-border px-3 py-2 text-sm">
            <p className="font-semibold">Antes de reservar</p>
            <p className="mt-1 whitespace-pre-line text-muted-foreground">{config.data.policies}</p>
          </div>
        ) : null}
      </div>

      {slot ? (
        <div
          ref={detailsRef}
          className="mt-5 grid scroll-mt-24 gap-3 border-t border-border pt-4 sm:grid-cols-2"
        >
          <p className="text-sm font-semibold sm:col-span-2">Tus datos para la reservación</p>
          <label className="block text-sm font-medium">
            Nombre
            <Input
              className="mt-1"
              value={name}
              maxLength={120}
              autoComplete="name"
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="block text-sm font-medium">
            WhatsApp
            <Input
              className="mt-1"
              value={phone}
              inputMode="tel"
              autoComplete="tel"
              maxLength={16}
              placeholder="985 123 4567"
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
          <label className="block text-sm font-medium">
            Correo (opcional)
            <Input
              className="mt-1"
              type="email"
              value={email}
              autoComplete="email"
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="block text-sm font-medium">
            Ocasión (opcional)
            <select
              className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={occasion}
              onChange={(e) => setOccasion(e.target.value)}
            >
              {OCCASIONS.map((o) => (
                <option key={o} value={o}>
                  {o || "Ninguna"}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium sm:col-span-2">
            Nota para el restaurante (opcional)
            <Textarea
              className="mt-1"
              rows={2}
              maxLength={500}
              value={note}
              placeholder="Alergias, silla para bebé, terraza…"
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          {error ? <p className="text-sm text-destructive sm:col-span-2">{error}</p> : null}
          <Button
            className="sm:col-span-2"
            disabled={
              busy ||
              picking ||
              !hold ||
              holdLeft <= 0 ||
              name.trim().length < 2 ||
              phone.replace(/\D/g, "").length < 10
            }
            onClick={() => void submit()}
          >
            {busy
              ? "Reservando…"
              : config.data.confirm_mode === "confirmacion"
                ? `Solicitar mesa a las ${to12h(slot.slot_time)}`
                : `Reservar a las ${to12h(slot.slot_time)}`}
          </Button>
        </div>
      ) : null}
    </section>
  );
}
