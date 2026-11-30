/**
 * /cuenta/documentos/$orderId — CV5.1.5
 *
 * Vista imprimible del voucher o recibo del viaje confirmado.
 * Usa `getConciergeOrder` (misma fuente que Reservas/Checkout) y presenta
 * un documento editorial pensado para el diálogo de impresión del
 * navegador (Ctrl/Cmd+P → Guardar como PDF).
 */
import { useEffect, useMemo, useState } from "react";
import { meridaLongDate } from "@/lib/time/merida";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { Printer, ArrowLeft, WifiOff } from "lucide-react";
import { getConciergeOrder, type ConciergeOrderItemView } from "@/lib/concierge/orders.functions";
import {
  readOfflineDocuments,
  saveOfflineDocuments,
  type OfflineDocumentSnapshot,
} from "@/lib/traveler/offline-documents";
import { TripQrCode } from "@/components/traveler/TripQrCode";
import { Button } from "@/components/ui/button";
import { useBrandLogo } from "@/lib/brand/brand-context";
import { EditorialMediaFrame } from "@/components/omxds/EditorialMediaFrame";
import { reservationIsConfirmed, reservationTimeLabel } from "@/lib/commerce/reservation-pass";

const searchSchema = z.object({
  doc: z.enum(["voucher", "recibo"]).default("voucher"),
});

export const Route = createFileRoute("/_authenticated/cuenta/documentos/$orderId")({
  validateSearch: (s) => searchSchema.parse(s),
  head: () => ({ meta: [
    { title: "Pase y recibo de reservación · Valladolid.mx" },
    { name: "description", content: "Pase de tus experiencias con folio, horario, empresa operadora y condiciones de la reservación." },
    { property: "og:title", content: "Pase y recibo de reservación · Valladolid.mx" },
    { property: "og:description", content: "Consulta tu pase de llegada y recibo de reservación en Valladolid.mx." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: DocumentoRoute,
});

/** Convierte la copia local en la misma forma que usa la vista imprimible. */
function fromSnapshot(snapshot: OfflineDocumentSnapshot) {
  return {
    folio: snapshot.folio,
    status: snapshot.status ?? (snapshot.paid_at ? "paid" : "awaiting_payment"),
    paid_at: snapshot.paid_at,
    destination_name: snapshot.destination_name,
    editorial_title: snapshot.editorial_title,
    editorial_summary: snapshot.editorial_summary,
    currency: snapshot.currency,
    subtotal_amount: snapshot.subtotal_amount,
    discount_amount: snapshot.discount_amount,
    tax_amount: snapshot.tax_amount,
    total_amount: snapshot.total_amount,
    items: snapshot.items as unknown as ConciergeOrderItemView[],
  };
}

function DocumentoRoute() {
  const { orderId } = Route.useParams();
  const { doc } = Route.useSearch();
  const navigate = useNavigate();
  const fetchOrder = useServerFn(getConciergeOrder);
  const [offline, setOffline] = useState<OfflineDocumentSnapshot | null>(null);

  const q = useQuery({
    queryKey: ["concierge-order", orderId, "document", doc],
    queryFn: () => fetchOrder({ data: { orderId, includePass: true } }),
    staleTime: 60_000,
    retry: 1,
  });

  useEffect(() => {
    document.title = doc === "voucher" ? "Voucher · Valladolid.mx" : "Recibo · Valladolid.mx";
  }, [doc]);

  useEffect(() => {
    setOffline(readOfflineDocuments(orderId));
  }, [orderId]);

  useEffect(() => {
    if (!q.data) return;
    const saved = saveOfflineDocuments(q.data);
    if (saved) setOffline(saved);
  }, [q.data]);

  if (q.isLoading && !offline) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16 text-sm text-muted-foreground">
        Preparando tu documento…
      </div>
    );
  }

  const usingOffline = !q.data && !!offline;
  const order = q.data ?? (offline ? fromSnapshot(offline) : null);

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="font-serif text-xl text-foreground">No pudimos cargar este documento</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Si estás sin señal, abre este documento una vez con conexión y quedará disponible en tu
          dispositivo para el resto de tu viaje.
        </p>
        <Button
          type="button"
          variant="ghost"
          onClick={() => navigate({ to: "/cuenta/mi-viaje", search: { vista: "documentos" } })}
          className="mt-4 inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Volver a Mi Viaje
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-screen max-w-3xl px-6 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Button
          type="button"
          variant="ghost"
          onClick={() => navigate({ to: "/cuenta/mi-viaje", search: { vista: "documentos" } })}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Mi Viaje
        </Button>
        <Button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-pill bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-soft hover:shadow-elevated"
        >
          <Printer className="size-4" aria-hidden />
          Imprimir / Guardar PDF
        </Button>
      </div>

      {usingOffline ? (
        <p className="mb-4 inline-flex items-center gap-2 rounded-lg border border-border/60 bg-muted/40 px-3 py-2 text-[12px] text-muted-foreground print:hidden">
          <WifiOff className="size-3.5" aria-hidden />
          Estás viendo la copia guardada en tu dispositivo. Se actualizará cuando vuelvas a tener
          conexión.
        </p>
      ) : null}

      {reservationIsConfirmed(order.status) ? <div className="mb-6 flex justify-center print:mb-4">
        <div className="rounded-xl border border-border/60 bg-background p-3">
          <TripQrCode folio={order.folio} size={132} className="block size-[132px]" />
        </div>
      </div> : <p className="mb-4 text-sm text-muted-foreground">Esta reservación aún no tiene un pase de llegada confirmado. Revisa su estado en Mi Viaje.</p>}

      {doc === "voucher" ? <VoucherDocument order={order} /> : <ReciboDocument order={order} />}
    </div>
  );
}

function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency: currency || "MXN",
      maximumFractionDigits: 0,
    }).format(amount / 100);
  } catch {
    return `${(amount / 100).toFixed(2)} ${currency}`;
  }
}

function formatDate(iso: string | null) {
  if (!iso) return "—";
  try {
    return meridaLongDate(iso) || "—";
  } catch {
    return "—";
  }
}

function DocShell({
  eyebrow,
  children,
  order,
}: {
  eyebrow: string;
  children: React.ReactNode;
  order: { folio: string; destination_name: string | null; editorial_title: string | null };
}) {
  const brandLogo = useBrandLogo();
  return (
    <article className="rounded-2xl border border-border/70 bg-card p-5 sm:p-8 shadow-soft print:border-0 print:shadow-none">
      <header className="border-b border-border/60 pb-6">
        <img src={brandLogo.src} alt={brandLogo.alt} className="mb-4 h-16 max-w-full object-contain object-left" />
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{eyebrow}</p>
        <h1 className="mt-2 font-serif text-2xl leading-tight text-foreground">
          {order.editorial_title ??
            (order.destination_name
              ? `Tu viaje al ${order.destination_name}`
              : "Tu viaje al Oriente Maya")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Folio <strong className="text-foreground">{order.folio}</strong>
          {" · "}Valladolid.mx · Oriente Maya de Yucatán
        </p>
      </header>
      <div className="pt-6">{children}</div>
      <footer className="mt-8 border-t border-border/60 pt-4 text-[11px] text-muted-foreground">
        Documento generado por Valladolid.mx · Este comprobante no requiere firma. Cualquier duda
        con tu concierge: concierge@valladolid.mx
      </footer>
    </article>
  );
}

function VoucherDocument({
  order,
}: {
  order: {
    folio: string;
    status: string;
    paid_at: string | null;
    destination_name: string | null;
    editorial_title: string | null;
    editorial_summary: string | null;
    items: ConciergeOrderItemView[];
  };
}) {
  return (
    <DocShell eyebrow={reservationIsConfirmed(order.status) ? "Pase de reservación" : "Reservación pendiente"} order={order}>
      {order.editorial_summary ? (
        <p className="mb-6 text-sm leading-relaxed text-muted-foreground">
          {order.editorial_summary}
        </p>
      ) : null}
      <dl className="mb-6 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">Fecha de confirmación</dt>
          <dd className="font-serif text-base text-foreground">{formatDate(order.paid_at)}</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">Destino</dt>
          <dd className="font-serif text-base text-foreground">
            {order.destination_name ?? "Oriente Maya"}
          </dd>
        </div>
      </dl>

      <h2 className="font-serif text-base text-foreground">Reservaciones incluidas</h2>
      <ul className="mt-3 divide-y divide-border/60">
        {order.items.map((it) => (
          <li key={it.id} className="py-3">
            <div className="flex items-baseline justify-between gap-3">
              <div className="min-w-0">
                <p className="font-serif text-[15px] text-foreground">{it.title}</p>
                {it.description ? (
                  <p className="mt-0.5 text-[12px] text-muted-foreground">{it.description}</p>
                ) : null}
              </div>
              <div className="shrink-0 text-right text-[12px] text-muted-foreground">
                {it.quantity > 1 ? `× ${it.quantity}` : ""}
              </div>
            </div>
            <ReservationDetails item={it} />
          </li>
        ))}
      </ul>

      <p className="mt-6 text-[12px] text-muted-foreground">
        {reservationIsConfirmed(order.status)
          ? "Presenta este pase y su QR al llegar. La empresa operadora verificará tu reservación y registrará tu llegada."
          : "El folio identifica tu solicitud; no acredita un pago ni confirma tu llegada."}
      </p>
    </DocShell>
  );
}

function ReciboDocument({
  order,
}: {
  order: {
    folio: string;
    paid_at: string | null;
    destination_name: string | null;
    editorial_title: string | null;
    currency: string;
    subtotal_amount: number;
    discount_amount: number;
    tax_amount: number;
    total_amount: number;
    items: ConciergeOrderItemView[];
  };
}) {
  const totals = useMemo(
    () => [
      { label: "Subtotal", amount: order.subtotal_amount },
      { label: "Descuento", amount: -order.discount_amount },
      { label: "Impuestos", amount: order.tax_amount },
    ],
    [order],
  );
  return (
    <DocShell eyebrow="Recibo de pago" order={order}>
      <dl className="mb-6 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Fecha de pago
          </dt>
          <dd className="font-serif text-base text-foreground">{formatDate(order.paid_at)}</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">Moneda</dt>
          <dd className="font-serif text-base text-foreground uppercase">{order.currency}</dd>
        </div>
      </dl>

      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border/60 text-left text-[11px] uppercase tracking-wide text-muted-foreground">
            <th className="py-2">Concepto</th>
            <th className="py-2 text-right">Cant.</th>
            <th className="py-2 text-right">Unitario</th>
            <th className="py-2 text-right">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((it) => (
            <tr key={it.id} className="border-b border-border/40 align-top">
              <td className="py-3 font-serif text-[14px] text-foreground">{it.title}<ReservationDetails item={it} compact /></td>
              <td className="py-3 text-right text-muted-foreground">{it.quantity}</td>
              <td className="py-3 text-right text-muted-foreground">
                {formatMoney(it.unit_amount, it.currency)}
              </td>
              <td className="py-3 text-right font-serif text-foreground">
                {formatMoney(it.subtotal_amount, it.currency)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-6 ml-auto w-full max-w-xs space-y-1.5 text-sm">
        {totals
          .filter((t) => t.amount !== 0)
          .map((t) => (
            <div key={t.label} className="flex items-center justify-between text-muted-foreground">
              <span>{t.label}</span>
              <span>{formatMoney(Math.abs(t.amount), order.currency)}</span>
            </div>
          ))}
        <div className="mt-2 flex items-center justify-between border-t border-border/60 pt-2">
          <span className="font-serif text-base text-foreground">Total pagado</span>
          <span className="font-serif text-lg text-foreground">
            {formatMoney(order.total_amount, order.currency)}
          </span>
        </div>
      </div>
    </DocShell>
  );
}

function ReservationDetails({ item, compact = false }: { item: ConciergeOrderItemView; compact?: boolean }) {
  const details = item.reservation;
  if (!details) return null;
  const time = reservationTimeLabel(details);
  return <div className="mt-3 space-y-2 text-xs text-muted-foreground break-words">
    <div className="flex flex-wrap items-center gap-3">
      {details.operatorLogoUrl ? <EditorialMediaFrame
        media={{ url: details.operatorLogoUrl, alt: details.operatorName ?? "Empresa operadora" }}
        context="logo" loading="eager" className="h-14 w-24 shrink-0 object-contain"
      /> : null}
      <p><span className="font-medium text-foreground">Operado por: </span>{details.operatorName ?? "Empresa por confirmar"}</p>
    </div>
    {!compact ? <>
      <p><strong className="text-foreground">Fecha y hora: </strong>{time ?? "Por confirmar con la empresa"} · hora del destino</p>
      <p><strong className="text-foreground">Participantes: </strong>{item.quantity}</p>
      <p><strong className="text-foreground">Punto de encuentro: </strong>{details.meetingPoint ?? "Por confirmar con la empresa"}</p>
      {details.address ? <p>{details.address}</p> : null}
      <p className="whitespace-pre-line"><strong className="text-foreground">Política vigente de cancelación: </strong>{details.cancellationPolicy ?? "Consulta con la empresa antes de confirmar."}</p>
      {details.terms ? <p className="whitespace-pre-line"><strong className="text-foreground">Condiciones: </strong>{details.terms}</p> : null}
    </> : null}
  </div>;
}
