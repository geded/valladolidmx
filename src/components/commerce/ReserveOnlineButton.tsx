/**
 * ReserveOnlineButton — Reservación en línea de una experiencia
 * (paso 5 · "Experiencias: la sección que vende en línea").
 *
 * El viajero elige fecha, hora y número de personas; se apartan los
 * lugares con vencimiento y se abre la confirmación del viaje, donde hoy
 * la forma de pago vigente es el efectivo con el concierge.
 */
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useNavigate } from "@tanstack/react-router";
import { es } from "date-fns/locale";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Calendar, CalendarDayButton } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { listAvailableDepartures, startBooking } from "@/lib/commerce/booking.functions";
import { getProductSaleInfo, setStoreOrderNote, storeOrderErrorMessage } from "@/lib/commerce/store-orders.functions";
import { MENU_ORDER_NOTE_MAX, cleanMenuNote, maxPurchasable } from "@/lib/commerce/store-catalog";
import { Textarea } from "@/components/ui/textarea";
import { getStayCalendar, requestStay } from "@/lib/commerce/stay-requests.functions";
import { dayKey, shortPrice, stayFits } from "@/lib/commerce/stay-calendar";
import { StayDatesPicker } from "@/components/commerce/StayDatesPicker";
import {
  currentPageLabel,
  currentReturnPath,
  rememberAuthReturnPath,
  rememberCheckoutOrigin,
} from "@/lib/navigation/session-context";
import type { DateRange } from "react-day-picker";
import {
  calendarDayKey,
  defaultDepartureId,
  groupDeparturesByDay,
} from "@/lib/commerce/booking-calendar";
import { friendlyError } from "@/lib/ui/friendly-error";
import {
  PRICE_TIER_LABELS,
  tieredPeople,
  tieredTotalCents,
  type PriceTierKey,
} from "@/lib/experiences/experience-details";

function genId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function timeLabel(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat("es-MX", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function availabilityLabel(available: number): string {
  return available === 1 ? "1 lugar" : `${available} lugares`;
}

export function ReserveOnlineButton({
  productId,
  label = "Reservar en línea",
  className,
}: {
  productId: string;
  label?: string;
  className?: string;
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fetchDepartures = useServerFn(listAvailableDepartures);
  const reserve = useServerFn(startBooking);
  const saveStoreNote = useServerFn(setStoreOrderNote);
  const fetchSaleInfo = useServerFn(getProductSaleInfo);
  const fetchStayCalendar = useServerFn(getStayCalendar);
  const askStay = useServerFn(requestStay);

  const [open, setOpen] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  const [departureId, setDepartureId] = useState<string | null>(null);
  const [people, setPeople] = useState(1);
  // Tienda: nota del comprador para la empresa («para regalo»).
  const [storeNote, setStoreNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [stayRange, setStayRange] = useState<DateRange | undefined>(undefined);

  const departuresQ = useQuery({
    queryKey: ["commerce", "public-departures", productId],
    queryFn: () => fetchDepartures({ data: { productId } }),
    enabled: open,
    staleTime: 60_000,
  });

  const departures = useMemo(() => departuresQ.data ?? [], [departuresQ.data]);

  // Tienda y pedidos para recoger: se compran por piezas, sin fecha.
  const saleInfoQ = useQuery({
    queryKey: ["commerce", "product-sale-info", productId],
    queryFn: () => fetchSaleInfo({ data: { productId } }),
    enabled: open,
    staleTime: 30_000,
  });
  const byPieces = saleInfoQ.data?.mode === "tienda" || saleInfoQ.data?.mode === "pedidos";
  // Hoteles: noches con confirmación del hotel.
  const byNights = saleInfoQ.data?.mode === "reservas";
  const stayQ = useQuery({
    queryKey: ["commerce", "stay-calendar", productId],
    queryFn: () => fetchStayCalendar({ data: { productId } }),
    enabled: open && byNights,
    staleTime: 30_000,
  });
  const stayNights = useMemo(() => stayQ.data ?? [], [stayQ.data]);
  const stayCheckIn = stayRange?.from ? dayKey(stayRange.from) : null;
  const stayCheckOut = stayRange?.to ? dayKey(stayRange.to) : null;
  const stayReady = Boolean(
    stayCheckIn &&
      stayCheckOut &&
      stayFits(new Map(stayNights.map((n) => [n.night, n.available])), stayCheckIn, stayCheckOut),
  );
  const maxPieces = byPieces
    ? maxPurchasable(saleInfoQ.data?.stock ?? null, saleInfoQ.data?.maxQuantity ?? null)
    : 0;

  const days = useMemo(() => groupDeparturesByDay(departures), [departures]);
  const daysByKey = useMemo(() => new Map(days.map((item) => [item.key, item])), [days]);

  const times = useMemo(
    () => (day ? (daysByKey.get(day)?.departures ?? []) : []),
    [day, daysByKey],
  );

  const selected = departures.find((d) => d.id === departureId) ?? null;
  const maxPeople = selected?.available ?? 10;
  // Precios por tipo de persona (adulto, niño…); vacío = precio único.
  const tiers = saleInfoQ.data?.priceTiers ?? [];
  const tiered = !byPieces && !byNights && tiers.length > 0;
  const [counts, setCounts] = useState<Partial<Record<PriceTierKey, number>>>({});
  const tierCounts: Partial<Record<PriceTierKey, number>> =
    tiered && tieredPeople(counts) === 0 && tiers[0] ? { [tiers[0].key]: 1 } : counts;
  const tierPeople = tieredPeople(tierCounts);
  const bumpTier = (key: PriceTierKey, delta: number) =>
    setCounts(() => {
      const base = { ...tierCounts };
      const next = Math.max(0, (base[key] ?? 0) + delta);
      if (delta > 0 && tierPeople + 1 > maxPeople) return base;
      base[key] = next;
      return base;
    });

  function selectDay(date: Date | undefined) {
    if (!date) return;
    const nextDay = daysByKey.get(calendarDayKey(date));
    if (!nextDay) return;

    setDay(nextDay.key);
    setDepartureId(defaultDepartureId(nextDay.departures));
    if (nextDay.departures.length === 1) {
      const onlyDeparture = nextDay.departures[0];
      if (onlyDeparture) setPeople((current) => Math.min(current, onlyDeparture.available));
    }
  }

  function AvailabilityDayButton(props: React.ComponentProps<typeof CalendarDayButton>) {
    const dayInfo = daysByKey.get(calendarDayKey(props.day.date));
    const availability = dayInfo?.available;
    const label = availability ? availabilityLabel(availability) : null;
    // Precio por persona de ese día, como en el calendario del hotel.
    const dayPrice = dayInfo?.departures.find((d) => d.price_cents)?.price_cents ?? null;

    return (
      <CalendarDayButton
        {...props}
        aria-label={
          label
            ? `${props.day.date.getDate()}, ${label} disponibles${dayPrice ? `, ${shortPrice(dayPrice)} por persona` : ""}`
            : undefined
        }
        className={
          availability
            ? "min-h-11 rounded-md bg-success/15 text-success hover:bg-success/25 data-[selected-single=true]:bg-success data-[selected-single=true]:text-success-foreground"
            : undefined
        }
      >
        <span className="text-sm font-semibold">{props.day.date.getDate()}</span>
        {availability ? (
          <span className="text-[0.6rem] font-medium leading-none">{dayPrice ? shortPrice(dayPrice) : availability}</span>
        ) : null}
      </CalendarDayButton>
    );
  }

  async function handleReserve() {
    const back = currentReturnPath();
    const pageName = currentPageLabel();
    if (!user) {
      // Al abrir la cuenta vuelve a esta misma ficha.
      rememberAuthReturnPath(back, pageName ?? undefined);
      navigate({ to: "/auth" });
      return;
    }
    const keepOrigin = (orderId: string) =>
      rememberCheckoutOrigin(orderId, { path: back, label: pageName ? `Volver a ${pageName}` : "Volver a la ficha" });
    setBusy(true);
    if (byNights) {
      try {
        if (!stayCheckIn || !stayCheckOut) return;
        const res = await askStay({
          data: { productId, checkIn: stayCheckIn, checkOut: stayCheckOut, guests: people },
        });
        setOpen(false);
        keepOrigin(res.orderId);
        navigate({ to: "/cuenta/checkout/$orderId", params: { orderId: res.orderId } });
      } catch (err) {
        toast.error(friendlyError(err, "No pudimos enviar tu solicitud"));
      } finally {
        setBusy(false);
      }
      return;
    }
    try {
      const res = await reserve({
        data: {
          productId,
          departureId: byPieces ? null : (departureId ?? null),
          quantity: byPieces ? Math.min(people, maxPieces) : tiered ? Math.max(1, tierPeople) : people,
          ...(tiered
            ? { tiers: tiers.map((t) => ({ key: t.key, quantity: tierCounts[t.key] ?? 0 })) }
            : {}),
          clientRequestId: genId(),
        },
      });
      const note = byPieces ? cleanMenuNote(storeNote) : "";
      if (note) {
        try {
          await saveStoreNote({ data: { orderId: res.order_id, note } });
        } catch {
          toast.message("Tu compra quedó lista, pero no pudimos guardar la nota.");
        }
      }
      setOpen(false);
      keepOrigin(res.order_id);
      navigate({ to: "/cuenta/checkout/$orderId", params: { orderId: res.order_id } });
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      toast.error(
        byPieces
          ? storeOrderErrorMessage(message)
          : message || "No pudimos apartar tus lugares",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button type="button" size="sm" className={className} onClick={() => setOpen(true)}>
        {label}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92dvh] w-[calc(100%-1rem)] overflow-y-auto p-4 sm:max-w-md sm:p-6">
          <DialogHeader>
            <DialogTitle>{byNights ? "Elige tus noches" : byPieces ? "¿Cuántas quieres?" : "Elige tu fecha"}</DialogTitle>
            <DialogDescription>
              {byNights
                ? "Envía tu solicitud y el hotel la confirma."
                : byPieces
                  ? "Revisa tu compra y confírmala en el siguiente paso."
                  : "Apartamos tus lugares mientras confirmas tu reservación."}
            </DialogDescription>
          </DialogHeader>

          {saleInfoQ.isLoading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Buscando…</p>
          ) : byNights ? (
            stayQ.isLoading ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Buscando noches libres…</p>
            ) : stayNights.length === 0 || !saleInfoQ.data?.priceCents ? (
              <div className="space-y-2 py-4 text-sm">
                <p>Esta habitación aún no recibe reservas en línea.</p>
                <p className="text-xs text-muted-foreground">
                  Puedes agregarla a Mi Viaje y tu concierge la coordina contigo.
                </p>
              </div>
            ) : (
              <StayDatesPicker
                nights={stayNights}
                priceCents={saleInfoQ.data.priceCents}
                capacity={saleInfoQ.data.capacity}
                range={stayRange}
                onRangeChange={setStayRange}
                guests={people}
                onGuestsChange={setPeople}
              />
            )
          ) : byPieces ? (
            maxPieces < 1 ? (
              <div className="space-y-2 py-4 text-sm">
                <p className="font-medium">Agotado por ahora.</p>
                <p className="text-xs text-muted-foreground">
                  Puedes pedir ayuda a tu concierge para saber cuándo vuelve a haber.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs font-medium uppercase text-muted-foreground">Cantidad</p>
                <div className="flex items-center gap-3">
                  <Button type="button" variant="outline" size="sm" onClick={() => setPeople((p) => Math.max(1, p - 1))}>
                    −
                  </Button>
                  <span className="min-w-8 text-center text-sm font-medium">{Math.min(people, maxPieces)}</span>
                  <Button type="button" variant="outline" size="sm" onClick={() => setPeople((p) => Math.min(maxPieces, p + 1))}>
                    +
                  </Button>
                  {saleInfoQ.data?.stock !== null && saleInfoQ.data?.stock !== undefined ? (
                    <span className="text-xs text-muted-foreground">
                      {saleInfoQ.data.stock === 1 ? "Queda 1 pieza" : `Quedan ${saleInfoQ.data.stock} piezas`}
                    </span>
                  ) : null}
                </div>
                <div className="space-y-1">
                  <label htmlFor={`store-note-${productId}`} className="text-xs font-medium uppercase text-muted-foreground">
                    Nota para la tienda (opcional)
                  </label>
                  <Textarea
                    id={`store-note-${productId}`}
                    value={storeNote}
                    maxLength={MENU_ORDER_NOTE_MAX}
                    onChange={(e) => setStoreNote(e.target.value)}
                    placeholder="Ej. es para regalo, color preferido"
                    rows={2}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Pagas en línea y lo recoges en el local. Muestra tu folio al llegar.
                </p>
              </div>
            )
          ) : departuresQ.isLoading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Buscando horarios…</p>
          ) : departures.length === 0 ? (
            <div className="space-y-2 py-4 text-sm">
              <p>Esta experiencia aún no tiene fechas abiertas en línea.</p>
              <p className="text-xs text-muted-foreground">
                Puedes agregarla a Mi Viaje y tu concierge la coordina contigo.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-medium uppercase text-muted-foreground">Fecha</p>
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span className="size-2.5 rounded-sm bg-success/20 ring-1 ring-success/40" />
                    Días disponibles · {departures.some((d) => d.price_cents) ? "precio por persona" : "número de lugares"}
                  </span>
                </div>
                <Calendar
                  mode="single"
                  locale={es}
                  selected={day ? daysByKey.get(day)?.date : undefined}
                  onSelect={selectDay}
                  defaultMonth={days[0]?.date}
                  startMonth={days[0]?.date}
                  endMonth={days[days.length - 1]?.date}
                  disabled={(date) => !daysByKey.has(calendarDayKey(date))}
                  components={{ DayButton: AvailabilityDayButton }}
                  className="pointer-events-auto mx-auto mt-2 w-full p-0 [--cell-size:clamp(2.5rem,11vw,3rem)]"
                  classNames={{ root: "w-full", month: "w-full", month_grid: "w-full" }}
                />
              </div>

              {day ? (
                <div>
                  <p className="text-xs font-medium uppercase text-muted-foreground">Horario</p>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {times.map((t) => (
                      <Button
                        key={t.id}
                        type="button"
                        variant={departureId === t.id ? "default" : "outline"}
                        onClick={() => {
                          setDepartureId(t.id);
                          setPeople((p) => Math.min(p, t.available));
                        }}
                        className="h-auto min-h-11 justify-between px-3 py-2"
                      >
                        <span>{timeLabel(t.starts_at, t.timezone)}</span>
                        <span
                          className={
                            departureId === t.id
                              ? "text-primary-foreground/80"
                              : "text-muted-foreground"
                          }
                        >
                          {availabilityLabel(t.available)}
                        </span>
                      </Button>
                    ))}
                  </div>
                </div>
              ) : null}

              {departureId && tiered ? (
                <div className="space-y-2">
                  <p className="text-xs font-medium uppercase text-muted-foreground">Personas</p>
                  {tiers.map((t) => (
                    <div key={t.key} className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium">
                          {PRICE_TIER_LABELS[t.key]}
                          {t.age_range ? <span className="font-normal text-muted-foreground"> · {t.age_range}</span> : null}
                        </p>
                        <p className="text-xs text-muted-foreground">{t.amount ? shortPrice(t.amount) : "Gratis"}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button type="button" variant="outline" size="sm" aria-label={`Quitar ${PRICE_TIER_LABELS[t.key]}`} onClick={() => bumpTier(t.key, -1)} disabled={(tierCounts[t.key] ?? 0) < 1}>
                          −
                        </Button>
                        <span className="min-w-6 text-center text-sm font-medium">{tierCounts[t.key] ?? 0}</span>
                        <Button type="button" variant="outline" size="sm" aria-label={`Agregar ${PRICE_TIER_LABELS[t.key]}`} onClick={() => bumpTier(t.key, 1)} disabled={tierPeople >= maxPeople}>
                          +
                        </Button>
                      </div>
                    </div>
                  ))}
                  <p className="text-xs text-muted-foreground">Máximo {maxPeople} en este horario</p>
                  <p className="text-sm">
                    Total: <span className="font-semibold">{shortPrice(tieredTotalCents(tiers, tierCounts))}</span>
                  </p>
                  {saleInfoQ.data?.nonRefundable ? (
                    <p className="text-xs text-muted-foreground">No acepta cancelaciones ni reembolsos una vez pagada.</p>
                  ) : null}
                </div>
              ) : departureId ? (
                <div>
                  <p className="text-xs font-medium uppercase text-muted-foreground">Personas</p>
                  <div className="mt-2 flex items-center gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPeople((p) => Math.max(1, p - 1))}
                    >
                      −
                    </Button>
                    <span className="min-w-8 text-center text-sm font-medium">{people}</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPeople((p) => Math.min(maxPeople, p + 1))}
                    >
                      +
                    </Button>
                    <span className="text-xs text-muted-foreground">
                      Máximo {maxPeople} en este horario
                    </span>
                  </div>
                  {selected?.price_cents ? (
                    <p className="mt-2 text-sm">
                      {people} × {shortPrice(selected.price_cents)} ={" "}
                      <span className="font-semibold">{shortPrice(selected.price_cents * people)}</span>
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={handleReserve}
              disabled={busy || (byNights ? !stayReady : byPieces ? maxPieces < 1 : !departureId || (tiered && tierPeople < 1))}
            >
              {busy
                ? byNights
                  ? "Enviando solicitud…"
                  : byPieces
                    ? "Preparando…"
                    : "Apartando lugares…"
                : byNights
                  ? "Solicitar reserva"
                  : "Continuar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
