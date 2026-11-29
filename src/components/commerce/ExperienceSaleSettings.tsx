import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useLocalFormDraft } from "@/lib/cms/use-local-form-draft";
import {
  saveCommerceExperienceSale,
  type CommerceExperienceDetail,
} from "@/lib/commerce/experiences-admin.functions";
import {
  experienceSaleBlockers,
  salePriceInMajorUnits,
} from "@/lib/commerce/experience-admin-rules";
import { onlineSalesErrorMessage } from "@/lib/commerce/business-online-sales.functions";

interface SaleDraft {
  enabled: boolean;
  price: string;
  currency: "MXN" | "USD" | "EUR";
  commission: string;
  minLeadHours: string;
  maxQuantity: string;
  cancellationPolicy: string;
  terms: string;
}

function initialDraft(detail: CommerceExperienceDetail): SaleDraft {
  const dated = detail.product_type !== "artesanal";
  return {
    enabled: detail.direct_sale_enabled,
    price: String(
      salePriceInMajorUnits(detail.direct_sale_price_amount, detail.price_amount) ?? "",
    ),
    currency: (detail.direct_sale_currency ?? detail.price_currency ?? "MXN") as SaleDraft["currency"],
    commission: String(
      detail.direct_sale_commission_bps != null
        ? detail.direct_sale_commission_bps / 100
        : dated
          ? 12
          : 15,
    ),
    minLeadHours: String(detail.direct_sale_min_lead_hours ?? (dated ? 24 : 0)),
    maxQuantity: String(detail.direct_sale_max_quantity ?? detail.capacity ?? 1),
    cancellationPolicy: detail.direct_sale_cancellation_policy ?? "",
    terms: detail.direct_sale_terms ?? "",
  };
}

function sanitizeDraft(raw: unknown, baseline: SaleDraft): SaleDraft | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Partial<SaleDraft>;
  const text = (key: keyof Omit<SaleDraft, "enabled" | "currency">) =>
    typeof value[key] === "string" ? value[key] : baseline[key];
  return {
    enabled: typeof value.enabled === "boolean" ? value.enabled : baseline.enabled,
    price: text("price"),
    currency: value.currency === "USD" || value.currency === "EUR" ? value.currency : "MXN",
    commission: text("commission"),
    minLeadHours: text("minLeadHours"),
    maxQuantity: text("maxQuantity"),
    cancellationPolicy: text("cancellationPolicy"),
    terms: text("terms"),
  };
}

function optionalInteger(value: string): number | null {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.round(parsed) : null;
}

export function ExperienceSaleSettings({ detail }: { detail: CommerceExperienceDetail }) {
  const initial = useMemo(() => initialDraft(detail), [detail]);
  const [form, setForm] = useState<SaleDraft>(initial);
  const saveFn = useServerFn(saveCommerceExperienceSale);
  const queryClient = useQueryClient();
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const draft = useLocalFormDraft({
    key: `cms-experience-sale-${detail.id}`,
    value: form,
    isDirty: (value) => JSON.stringify(value) !== JSON.stringify(initial),
    sanitize: (raw) => sanitizeDraft(raw, initial),
  });

  useEffect(() => {
    const recovered = draft.take(initial);
    if (recovered) setForm(recovered);
  }, [draft.take, initial]);

  const priceAmount = form.price.trim() ? Math.round(Number(form.price) * 100) : null;
  const commissionBps = form.commission.trim() ? Math.round(Number(form.commission) * 100) : null;
  const blockers = experienceSaleBlockers({
    status: detail.status,
    businessId: detail.business_id,
    productType: detail.product_type,
    durationMinutes: detail.duration_minutes,
    capacity: detail.capacity,
    photoCount: detail.approved_photo_count,
    hasLocation: detail.latitude != null && detail.longitude != null,
    priceAmount,
    commissionBps,
    cancellationPolicy: form.cancellationPolicy,
    maxQuantity: optionalInteger(form.maxQuantity),
  });

  const save = useMutation({
    mutationFn: () => {
      if (form.enabled && blockers.length > 0) {
        throw new Error("experience_sale_incomplete");
      }
      return saveFn({
        data: {
          productId: detail.id,
          enabled: form.enabled,
          priceAmount,
          currency: form.currency,
          commissionBps,
          minLeadHours: optionalInteger(form.minLeadHours),
          maxQuantity: optionalInteger(form.maxQuantity),
          cancellationPolicy: form.cancellationPolicy.trim() || null,
          terms: form.terms.trim() || null,
        },
      });
    },
    onSuccess: async () => {
      draft.clear();
      toast.success(form.enabled ? "Venta en línea configurada y activada." : "Configuración guardada.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["cms", "commerce-experience", detail.id] }),
        queryClient.invalidateQueries({ queryKey: ["cms", "commerce-experiences"] }),
      ]);
    },
    onError: (error: Error) => {
      toast.error(
        error.message === "experience_sale_incomplete"
          ? "Aún faltan datos para activar la venta. Revisa la lista de esta sección."
          : onlineSalesErrorMessage(error.message),
      );
    },
  });

  const update = <K extends keyof SaleDraft>(key: K, value: SaleDraft[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Precio y autorización de venta</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Puedes guardar el avance sin publicar ni activar cobros. Al activar, también quedan
            configurados la reserva, el pago en línea y la disponibilidad.
          </p>
        </div>
        <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
          <Switch
            checked={form.enabled}
            onCheckedChange={(checked) => update("enabled", checked)}
            aria-label="Autorizar venta en línea"
          />
          {form.enabled ? "Venta autorizada" : "Venta inactiva"}
        </label>
      </div>

      {blockers.length > 0 ? (
        <div className="mt-4 rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs">
          <p className="font-medium">Para dejarla lista para vender todavía falta:</p>
          <ul className="mt-1 list-inside list-disc space-y-0.5 text-muted-foreground">
            {blockers.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </div>
      ) : (
        <p className="mt-4 rounded-lg border border-success/30 bg-success/10 p-3 text-xs text-success">
          Datos comerciales completos. Revisa el calendario antes de activar cobros.
        </p>
      )}

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Precio final al viajero" hint="Impuestos incluidos.">
          <div className="flex gap-2">
            <Input
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={(event) => update("price", event.target.value)}
              aria-label="Precio final al viajero"
            />
            <select
              value={form.currency}
              onChange={(event) => update("currency", event.target.value as SaleDraft["currency"])}
              className="rounded-md border border-border bg-background px-2 text-sm"
              aria-label="Moneda de venta"
            >
              <option value="MXN">MXN</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
            </select>
          </div>
        </Field>
        <Field label="Comisión de Valladolid.mx" hint="Porcentaje sobre cada venta.">
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={form.commission}
              onChange={(event) => update("commission", event.target.value)}
              aria-label="Comisión de Valladolid.mx"
            />
            <span className="text-sm text-muted-foreground">%</span>
          </div>
        </Field>
        <Field label="Anticipación mínima" hint="Horas antes de la actividad.">
          <Input
            type="number"
            min="0"
            step="1"
            value={form.minLeadHours}
            onChange={(event) => update("minLeadHours", event.target.value)}
            aria-label="Anticipación mínima en horas"
          />
        </Field>
        <Field label="Cupo máximo por reserva">
          <Input
            type="number"
            min="1"
            step="1"
            value={form.maxQuantity}
            onChange={(event) => update("maxQuantity", event.target.value)}
            aria-label="Cupo máximo por reserva"
          />
        </Field>
        <Field label="Política de cancelación" className="sm:col-span-2 lg:col-span-3">
          <Textarea
            rows={3}
            value={form.cancellationPolicy}
            onChange={(event) => update("cancellationPolicy", event.target.value)}
            placeholder="Ejemplo: reembolso completo hasta 48 horas antes."
            aria-label="Política de cancelación"
          />
        </Field>
        <Field label="Términos adicionales" className="sm:col-span-2 lg:col-span-3">
          <Textarea
            rows={3}
            value={form.terms}
            onChange={(event) => update("terms", event.target.value)}
            placeholder="Edades, restricciones, qué incluye y qué no incluye."
            aria-label="Términos adicionales"
          />
        </Field>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {draft.recoveredAt
            ? "Se recuperó el avance que estabas escribiendo en este dispositivo."
            : dirty
              ? "Cambios sin guardar."
              : "Configuración guardada."}
        </p>
        <Button onClick={() => save.mutate()} disabled={save.isPending || !dirty}>
          {save.isPending ? "Guardando…" : form.enabled ? "Guardar y activar venta" : "Guardar configuración"}
        </Button>
      </div>
    </section>
  );
}

function Field({
  label,
  hint,
  className,
  children,
}: {
  label: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <Label className="text-xs font-medium">{label}</Label>
      <div className="mt-1.5">{children}</div>
      {hint ? <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
