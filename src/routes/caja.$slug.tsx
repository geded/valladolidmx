/**
 * /caja/$slug — pantalla de caja del restaurante: con un PIN (sin cuenta) el
 * cajero marca mesas ocupadas, llegadas sin reservación y mesas libres. Todo
 * cae en la misma agenda y bloquea la disponibilidad en línea al instante.
 */
import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut, Minus, Plus, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { buildPublicHead } from "@/lib/discovery/seo";
import { SITE } from "@/config/site";
import { friendlyError } from "@/lib/ui/friendly-error";
import { formatTableTime } from "@/lib/commerce/table-booking";
import { FloorGrid, tableShapeClass } from "@/components/commerce/TableFloorTools";
import { floorFromGroups, type FloorTable } from "@/lib/commerce/table-floor";
import {
  cashierTables,
  cashierTableState,
  cashierDayReservations,
  cashierWaitingReservations,
  isValidCashierPin,
  type CashierReservation,
  type CashierTable,
  type CashierTableState,
} from "@/lib/commerce/cashier";

type Rpc = (
  fn: string,
  args: Record<string, unknown>,
) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
const rpc = (supabase.rpc as unknown as Rpc).bind(supabase);

type Board = {
  name: string;
  floor_plan: FloorTable[];
  tables: { seats: number; count: number }[];
  reservations: CashierReservation[];
};

export const Route = createFileRoute("/caja/$slug")({
  head: () =>
    buildPublicHead({
      title: `Caja del restaurante · ${SITE.name}`,
      description: "Pantalla de caja para marcar mesas ocupadas y libres.",
      path: "/caja",
      noindex: true,
    }),
  component: CashierPage,
});

const tokenKey = (slug: string) => `vmx.caja.${slug}`;

function errorText(msg: string): string {
  if (msg.includes("locked")) return "Demasiados intentos. Espera 15 minutos.";
  if (msg.includes("no_pin"))
    return "Este restaurante aún no tiene PIN de caja. Pídelo al encargado.";
  if (msg.includes("table_taken")) return "Esa mesa ya está ocupada.";
  if (msg.includes("session_expired")) return "La sesión de caja terminó. Escribe el PIN otra vez.";
  return friendlyError(msg, "No se pudo completar. Intenta de nuevo.");
}

function CashierPage() {
  const { slug } = Route.useParams();
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setToken(localStorage.getItem(tokenKey(slug)));
    setReady(true);
  }, [slug]);
  const save = (t: string | null) => {
    if (t) localStorage.setItem(tokenKey(slug), t);
    else localStorage.removeItem(tokenKey(slug));
    setToken(t);
  };
  if (!ready) return <div className="min-h-screen bg-background" />;
  return (
    <main className="min-h-screen bg-background text-foreground">
      {token ? (
        <BoardView token={token} onExit={() => save(null)} />
      ) : (
        <PinForm slug={slug} onToken={save} />
      )}
    </main>
  );
}

function PinForm({ slug, onToken }: { slug: string; onToken: (t: string) => void }) {
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const submit = async () => {
    if (!isValidCashierPin(pin)) return setErr("El PIN tiene de 4 a 6 números.");
    setBusy(true);
    setErr(null);
    const { data, error } = await rpc("restaurant_cashier_login", { _slug: slug, _pin: pin });
    setBusy(false);
    if (error) return setErr(errorText(error.message));
    const r = data as { ok: boolean; token?: string };
    if (!r.ok || !r.token) {
      setPin("");
      return setErr("PIN incorrecto.");
    }
    onToken(r.token);
  };
  return (
    <div className="mx-auto flex min-h-screen max-w-xs flex-col justify-center gap-4 p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Caja</p>
      <h1 className="text-2xl">Escribe el PIN de caja</h1>
      <Input
        inputMode="numeric"
        autoComplete="off"
        maxLength={6}
        value={pin}
        aria-label="PIN de caja"
        onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
        onKeyDown={(e) => {
          if (e.key === "Enter") void submit();
        }}
        className="h-14 text-center text-2xl tracking-[0.5em]"
      />
      {err ? <p className="text-sm text-destructive">{err}</p> : null}
      <Button className="h-12 rounded-pill" disabled={busy} onClick={() => void submit()}>
        Entrar
      </Button>
    </div>
  );
}

function BoardView({ token, onExit }: { token: string; onExit: () => void }) {
  const qc = useQueryClient();
  const [now, setNow] = useState(() => new Date());
  const [picked, setPicked] = useState<CashierTable | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => {
    const i = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(i);
  }, []);
  const q = useQuery({
    queryKey: ["caja", token],
    queryFn: async () => {
      const { data, error } = await rpc("restaurant_cashier_board", { _token: token });
      if (error) throw new Error(error.message);
      return data as Board;
    },
    refetchInterval: 15_000,
    retry: false,
  });
  useEffect(() => {
    if (q.error && String(q.error.message).includes("session_expired")) onExit();
  }, [q.error, onExit]);
  const tables = useMemo(
    () => (q.data ? cashierTables(q.data.floor_plan, q.data.tables) : []),
    [q.data],
  );
  const plan = useMemo<FloorTable[]>(
    () =>
      q.data ? (q.data.floor_plan.length ? q.data.floor_plan : floorFromGroups(q.data.tables)) : [],
    [q.data],
  );

  const act = async (fn: string, args: Record<string, unknown>) => {
    setErr(null);
    const { error } = await rpc(fn, { _token: token, ...args });
    if (error) setErr(errorText(error.message));
    setPicked(null);
    await qc.invalidateQueries({ queryKey: ["caja", token] });
  };

  const refresh = async () => {
    setRefreshing(true);
    setNow(new Date());
    try {
      await Promise.all([q.refetch(), new Promise<void>((resolve) => setTimeout(resolve, 600))]);
    } finally {
      setRefreshing(false);
    }
  };

  if (!q.data && q.error)
    return (
      <div className="space-y-3 p-6">
        <p role="alert" className="text-sm text-destructive">
          {errorText(q.error.message)}
        </p>
        <Button variant="outline" disabled={q.isFetching} onClick={() => void q.refetch()}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Reintentar
        </Button>
      </div>
    );
  if (q.isLoading || !q.data)
    return <p className="p-6 text-sm text-muted-foreground">Cargando mesas…</p>;
  const states = tables.map((t) => ({ t, s: cashierTableState(t, q.data.reservations, now) }));
  const free = states.filter((x) => x.s.kind === "libre").length;
  const today = cashierDayReservations(q.data.reservations);
  const upcoming = cashierWaitingReservations(today, now);
  const tableName = (id: string | null) =>
    id ? (plan.find((t) => t.id === id)?.label ?? null) : null;

  return (
    <div className="mx-auto max-w-4xl space-y-4 p-4">
      <header className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Caja</p>
          <h1 className="text-xl">{q.data.name}</h1>
          <p className="text-sm text-muted-foreground">
            {free} de {tables.length} mesas libres
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            size="icon"
            variant="outline"
            aria-label="Actualizar"
            aria-busy={q.isFetching || refreshing}
            disabled={q.isFetching || refreshing}
            onClick={() => void refresh()}
          >
            <RefreshCw
              className={`h-4 w-4 ${q.isFetching || refreshing ? "motion-safe:animate-spin" : ""}`}
            />
          </Button>
          <Button size="icon" variant="outline" aria-label="Salir" onClick={onExit}>
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </header>
      <p role="status" className="text-xs text-muted-foreground">
        {q.isFetching || refreshing
          ? "Actualizando reservaciones…"
          : q.error
            ? "No se pudo actualizar; se conserva la última información."
            : `Actualizado a las ${new Date(q.dataUpdatedAt).toLocaleTimeString("es-MX", { timeZone: "America/Merida", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })}`}
      </p>
      {q.error ? (
        <p role="alert" className="text-sm text-destructive">
          {errorText(q.error.message)}
        </p>
      ) : null}
      {err ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm">
          {err}
        </p>
      ) : null}

      <FloorGrid
        plan={plan}
        render={(t) => {
          const ct = tables.find((x) => x.id === t.id) ?? {
            id: t.id,
            label: t.label,
            seats: t.seats,
            zone: t.zone,
          };
          const s = cashierTableState(ct, q.data.reservations, now);
          return (
            <button
              type="button"
              onClick={() => setPicked(ct)}
              aria-label={`${t.label}: ${label(s)}`}
              className={`flex h-full w-full flex-col items-center justify-center border-2 text-[11px] leading-tight shadow-soft ${tableShapeClass(t)} ${tone(s)}`}
            >
              <span className="font-semibold">{t.label}</span>
              <span className="opacity-80">
                {s.kind === "libre"
                  ? `${t.seats} lug.`
                  : s.kind === "ocupada"
                    ? `${s.reservation.party_size} pers.`
                    : formatTableTime(s.reservation.starts_at)}
              </span>
            </button>
          );
        }}
      />
      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <i className="size-3 rounded border border-success/50 bg-success/10" />
          Libre
        </span>
        <span className="flex items-center gap-1">
          <i className="size-3 rounded border border-warning/60 bg-warning/15" />
          Reservada pronto
        </span>
        <span className="flex items-center gap-1">
          <i className="size-3 rounded border border-destructive/50 bg-destructive/10" />
          Ocupada
        </span>
      </div>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Reservaciones de hoy ({today.length})</h2>
        {today.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay reservaciones hoy.</p>
        ) : null}
        {today.map((r) => {
          const t = tableName(r.table_id);
          return (
            <p
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-2 text-sm"
            >
              <span>
                {formatTableTime(r.starts_at)} · {r.guest} · {r.party_size} personas
              </span>
              <span className={t ? "font-semibold text-primary" : "text-warning"}>
                {t ? `Mesa: ${t}` : "Sin mesa"}
              </span>
              <span className="text-xs text-muted-foreground">
                {new Date(r.ends_at).getTime() <= now.getTime()
                  ? "Horario terminado · mesa liberada"
                  : r.status === "sentada"
                    ? "Sentada"
                    : r.status === "llego"
                      ? "Llegó"
                      : r.status === "pendiente"
                        ? "Pendiente"
                        : "Confirmada"}
              </span>
            </p>
          );
        })}
      </section>

      <details className="rounded-xl border border-border p-3 text-sm">
        <summary className="cursor-pointer font-medium">
          Conectar con Soft Restaurant (automático)
        </summary>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted-foreground">
          <li>
            En la computadora donde está Soft Restaurant, descarga los dos archivos en la misma
            carpeta.
          </li>
          <li>
            Da doble clic en «iniciar-conector». La primera vez pide el nombre web del restaurante y
            el PIN de caja.
          </li>
          <li>
            Deja la ventana abierta: al abrir una cuenta la mesa se marca ocupada y al cobrarla se
            libera.
          </li>
        </ol>
        <p className="mt-2 text-muted-foreground">
          Solo lee Soft Restaurant, nunca lo modifica. Si se apaga, sigue marcando a mano; las mesas
          se liberan solas al cumplir su tiempo.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <a
              href="/downloads/iniciar-conector.bat"
              download="iniciar-conector.bat"
              data-reload-document
            >
              Descargar iniciar-conector
            </a>
          </Button>
          <Button asChild variant="outline" size="sm">
            <a
              href="/downloads/conector-softrestaurant.ps1"
              download="conector-softrestaurant.ps1"
              data-reload-document
            >
              Descargar conector
            </a>
          </Button>
        </div>
      </details>
      <details className="mt-4 rounded-xl border bg-card p-4 text-sm">
        <summary className="cursor-pointer font-medium">
          ¿Usas otro sistema de caja (SmartNet u otro)?
        </summary>
        <p className="mt-2 text-muted-foreground">
          Descarga el detector en la computadora de caja y dale doble clic. Solo revisa qué base de
          datos usa tu sistema, no cambia nada, y deja un reporte en el Escritorio. Envíanos ese
          archivo o una foto de la ventana.
        </p>
        <div className="mt-3">
          <Button asChild variant="outline" size="sm">
            <a
              href="/downloads/detectar-sistema.bat"
              download="detectar-sistema.bat"
              data-reload-document
            >
              Descargar detector
            </a>
          </Button>
        </div>
      </details>

      {picked ? (
        <TableSheet
          table={picked}
          state={cashierTableState(picked, q.data.reservations, now)}
          waiting={upcoming}
          onClose={() => setPicked(null)}
          onSeat={(party) =>
            void act("restaurant_cashier_seat", { _table_id: picked.id, _party: party })
          }
          onArrive={(id) =>
            void act("restaurant_cashier_set", {
              _reservation_id: id,
              _action: "sentar",
              _table_id: picked.id,
            })
          }
          onFree={(id) =>
            void act("restaurant_cashier_set", { _reservation_id: id, _action: "liberar" })
          }
        />
      ) : null}
    </div>
  );
}

function tone(s: CashierTableState): string {
  if (s.kind === "ocupada") return "border-destructive/50 bg-destructive/10";
  if (s.kind === "reservada") return "border-warning/60 bg-warning/15";
  return "border-success/50 bg-success/10";
}
function label(s: CashierTableState): string {
  if (s.kind === "ocupada") return `Ocupada · ${s.reservation.party_size} pers.`;
  if (s.kind === "reservada")
    return `Reservada ${formatTableTime(s.reservation.starts_at)} · ${s.reservation.guest}`;
  return "Libre";
}

function TableSheet(props: {
  table: CashierTable;
  state: CashierTableState;
  waiting: CashierReservation[];
  onClose: () => void;
  onSeat: (party: number) => void;
  onArrive: (id: string) => void;
  onFree: (id: string) => void;
}) {
  const { table, state } = props;
  const [party, setParty] = useState(Math.min(2, table.seats));
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 sm:items-center"
      onClick={props.onClose}
    >
      <div
        className="w-full max-w-sm space-y-3 rounded-t-2xl bg-background p-5 sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-semibold">{table.label}</h2>
        {state.kind === "ocupada" ? (
          <Button
            className="h-12 w-full rounded-pill"
            onClick={() => props.onFree(state.reservation.id)}
          >
            Liberar mesa (cuenta cerrada)
          </Button>
        ) : (
          <>
            {state.kind === "reservada" ? (
              <Button
                className="h-12 w-full rounded-pill"
                onClick={() => props.onArrive(state.reservation.id)}
              >
                Llegó {state.reservation.guest} ({state.reservation.party_size})
              </Button>
            ) : null}
            <p className="text-sm font-medium">Llegó sin reservación</p>
            <div className="flex items-center justify-center gap-4">
              <Button
                size="icon"
                variant="outline"
                aria-label="Menos personas"
                onClick={() => setParty((p) => Math.max(1, p - 1))}
              >
                <Minus className="h-4 w-4" />
              </Button>
              <span className="w-16 text-center text-2xl font-semibold">{party}</span>
              <Button
                size="icon"
                variant="outline"
                aria-label="Más personas"
                onClick={() => setParty((p) => Math.min(60, p + 1))}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <Button
              variant={state.kind === "reservada" ? "outline" : "default"}
              className="h-12 w-full rounded-pill"
              onClick={() => props.onSeat(party)}
            >
              Ocupar con {party} personas
            </Button>
            {state.kind === "libre" && props.waiting.length > 0 ? (
              <div className="space-y-2">
                <p className="text-sm font-medium">O sentar una reserva de hoy</p>
                {props.waiting.slice(0, 4).map((r) => (
                  <Button
                    key={r.id}
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => props.onArrive(r.id)}
                  >
                    {formatTableTime(r.starts_at)} · {r.guest} · {r.party_size}
                  </Button>
                ))}
              </div>
            ) : null}
          </>
        )}
        <Button variant="ghost" className="w-full" onClick={props.onClose}>
          Cerrar
        </Button>
      </div>
    </div>
  );
}
