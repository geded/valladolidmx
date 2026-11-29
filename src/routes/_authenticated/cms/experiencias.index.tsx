/**
 * /cms/experiencias — Vista comercial de Administración sobre productos vendibles.
 * Conserva el editor editorial existente y permite archivar/restaurar sin borrar datos.
 */
import { useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CmsEntityPage } from "@/components/cms/CmsEntityPage";
import { StatusBadge } from "@/components/cms/EntityListView";
import { CmsTerritoryBar, useCmsTerritoryOptions } from "@/components/cms/CmsTerritoryBar";
import { CMS_STATUS_OPTIONS, CmsFilterGrid, CmsSelectFilter } from "@/components/cms/CmsFilters";
import { useCmsTerritory } from "@/lib/cms/territory-context";
import { useCmsListField, useCmsListMemory } from "@/lib/cms/list-memory";
import {
  listCommerceExperiences,
  SELLABLE_PRODUCT_TYPES,
  type CommerceExperienceRow,
} from "@/lib/commerce/experiences-admin.functions";
import { transitionEntityStatus } from "@/lib/cms/writes.functions";
import { toast } from "@/lib/toast";

const TYPE_LABELS: Record<string, string> = {
  experiencia: "Experiencia",
  tour: "Tour",
  evento: "Evento",
  transporte: "Transporte",
  servicio: "Servicio",
  artesanal: "Artesanal",
};
const TYPE_OPTIONS = SELLABLE_PRODUCT_TYPES.map((t) => ({ value: t, label: TYPE_LABELS[t] ?? t }));
const SELLABLE_OPTIONS = [
  { value: "sellable", label: "Con venta en línea" },
  { value: "not_sellable", label: "Sin venta en línea" },
];

const money = (amount: number | null, currency: string) =>
  amount == null
    ? "—"
    : new Intl.NumberFormat("es-MX", { style: "currency", currency }).format(amount / 100);

// `price_amount` se guarda en pesos; `direct_sale_price_amount`, en centavos.
const listPrice = (amount: number | null, currency: string) =>
  amount == null
    ? "—"
    : new Intl.NumberFormat("es-MX", {
        style: "currency",
        currency: currency || "MXN",
        maximumFractionDigits: 0,
      }).format(amount);

const displayPrice = (r: CommerceExperienceRow) =>
  r.direct_sale_price_amount != null
    ? money(r.direct_sale_price_amount, r.direct_sale_currency)
    : listPrice(r.price_amount, r.price_currency);

export const Route = createFileRoute("/_authenticated/cms/experiencias/")({
  head: () => ({
    meta: [
      { title: "Experiencias · CMS Studio" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ExperienciasCmsPage,
});

function ExperienceRowActions({ row }: { row: CommerceExperienceRow }) {
  const transition = useServerFn(transitionEntityStatus);
  const qc = useQueryClient();
  const archived = row.status === "archived";
  const mutation = useMutation({
    mutationFn: (to: "archived" | "draft") =>
      transition({ data: { table: "products", id: row.id, to } }),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["cms", "commerce-experiences"] }),
        qc.invalidateQueries({ queryKey: ["cms", "products"] }),
      ]);
      toast.success(archived ? "Experiencia restaurada a borrador." : "Experiencia archivada.");
    },
    onError: () =>
      toast.error(
        archived
          ? "No se pudo restaurar. Inténtalo otra vez desde Editar contenido."
          : "No se pudo archivar. Inténtalo otra vez desde Editar contenido.",
      ),
  });

  const changeStatus = () => {
    if (
      !archived &&
      !window.confirm(
        `¿Archivar «${row.name}»? Dejará de aparecer en el catálogo público. Podrás restaurarla después; no se borran sus fotos, historial ni ventas.`,
      )
    ) {
      return;
    }
    mutation.mutate(archived ? "draft" : "archived");
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link
        to="/cms/experiencias/$productId"
        params={{ productId: row.id }}
        className="text-xs font-medium text-primary hover:underline"
      >
        Ver ficha
      </Link>
      <Link
        to="/cms/productos/$productId/editar"
        params={{ productId: row.id }}
        search={{ from: "experiencias" }}
        className="text-xs font-medium text-primary hover:underline"
      >
        Editar
      </Link>
      <button
        type="button"
        aria-label={`${archived ? "Restaurar" : "Archivar"} ${row.name}`}
        disabled={mutation.isPending}
        onClick={changeStatus}
        className="rounded-md border border-border px-2 py-1 text-xs font-medium hover:bg-accent disabled:opacity-50"
      >
        {mutation.isPending ? "Guardando…" : archived ? "Restaurar" : "Archivar"}
      </button>
    </div>
  );
}

function ExperienceMobileRow({ row }: { row: CommerceExperienceRow }) {
  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-medium">{row.name}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {row.business_name ?? "Sin empresa"} · {TYPE_LABELS[row.product_type] ?? row.product_type}
          </p>
        </div>
        <StatusBadge value={row.status} />
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        <span className="font-medium">{displayPrice(row)}</span>
        <span className={row.direct_sale_enabled ? "text-success" : "text-muted-foreground"}>
          {row.direct_sale_enabled ? "Venta autorizada" : "Sin venta en línea"}
        </span>
        {row.sold_orders > 0 ? <span>{row.sold_orders} ventas en 30 días</span> : null}
      </div>
      {row.warnings.length > 0 ? (
        <p className="rounded-lg bg-warning/10 px-3 py-2 text-xs text-warning">
          {row.warnings.join(" · ")}
        </p>
      ) : null}
      <ExperienceRowActions row={row} />
    </div>
  );
}

function ExperienciasCmsPage() {
  const options = useCmsTerritoryOptions();
  const { territory, clear: clearTerritory } = useCmsTerritory();
  const listMemory = useCmsListMemory("experiences.filters");
  const [businessId, setBusinessId] = useCmsListField(listMemory, "businessId");
  const [productType, setProductType] = useCmsListField(listMemory, "productType");
  const [status, setStatus] = useCmsListField(listMemory, "status");
  const [sellable, setSellable] = useCmsListField(listMemory, "sellable");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [resetToken, setResetToken] = useState(0);

  const businesses = useMemo(
    () =>
      territory.destinationId
        ? options.businesses.filter((b) => b.destination_id === territory.destinationId)
        : options.businesses,
    [options.businesses, territory.destinationId],
  );
  const activeFilters = [businessId, productType, status, sellable].filter(Boolean).length;
  const showAll = () => {
    setBusinessId("");
    setProductType("");
    setStatus("");
    setSellable("");
    clearTerritory();
    setResetToken((value) => value + 1);
  };

  return (
    <CmsEntityPage<CommerceExperienceRow>
      queryKey="commerce-experiences"
      resetToken={resetToken}
      fn={listCommerceExperiences}
      title="Experiencias"
      description="Todo el catálogo vendible. Revisa cada ficha, edita su contenido y activa sólo las que estén completas."
      rowKey={(r) => r.id}
      extraParams={{
        destinationId: territory.destinationId || null,
        businessId: businessId || null,
        productType: productType || null,
        status: status || null,
        sellable: sellable || "all",
      }}
      headerActions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={showAll}
            className="inline-flex h-9 items-center rounded-md border border-border px-3 text-xs font-semibold hover:bg-accent"
          >
            Ver todas
          </button>
          <Link
            to="/cms/productos/nueva"
            search={{ from: "experiencias" }}
            className="inline-flex h-9 items-center rounded-md bg-primary px-3 text-xs font-semibold uppercase tracking-wider text-primary-foreground hover:bg-primary/90"
          >
            + Nueva experiencia
          </Link>
        </div>
      }
      filters={
        <>
          <button
            type="button"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((open) => !open)}
            className="mb-3 w-full rounded-md border border-border bg-card px-3 py-2 text-left text-xs font-medium sm:hidden"
          >
            {filtersOpen ? "Ocultar filtros" : "Mostrar filtros"}
            {activeFilters ? ` (${activeFilters} activos)` : ""}
          </button>
          <div className={filtersOpen ? "block sm:block" : "hidden sm:block"}>
            <CmsTerritoryBar options={options} />
            <CmsFilterGrid>
              <CmsSelectFilter
                label="Empresa"
                value={businessId}
                onChange={setBusinessId}
                allLabel={territory.destinationId ? "Todas las del destino" : "Todas las empresas"}
                options={businesses.map((b) => ({ value: b.id, label: b.display_name }))}
              />
              <CmsSelectFilter
                label="Tipo"
                value={productType}
                onChange={setProductType}
                allLabel="Todos los tipos"
                options={TYPE_OPTIONS}
              />
              <CmsSelectFilter
                label="Estado de publicación"
                value={status}
                onChange={setStatus}
                allLabel="Todos los estados"
                options={CMS_STATUS_OPTIONS}
              />
              <CmsSelectFilter
                label="Venta en línea"
                value={sellable}
                onChange={setSellable}
                allLabel="Todas"
                options={SELLABLE_OPTIONS}
              />
            </CmsFilterGrid>
          </div>
        </>
      }
      renderMobileRow={(row) => <ExperienceMobileRow row={row} />}
      columns={[
        {
          key: "name",
          header: "Experiencia",
          render: (r) => (
            <div className="min-w-0">
              <span className="block truncate font-medium">{r.name}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {r.business_name ?? "Sin empresa"} · {TYPE_LABELS[r.product_type] ?? r.product_type}
              </span>
            </div>
          ),
        },
        { key: "status", header: "Publicación", render: (r) => <StatusBadge value={r.status} /> },
        {
          key: "venta",
          header: "Venta en línea",
          render: (r) => (
            <span
              className={
                r.direct_sale_enabled
                  ? "rounded-pill bg-success/10 px-2 py-0.5 text-xs font-medium text-success"
                  : "rounded-pill bg-muted px-2 py-0.5 text-xs text-muted-foreground"
              }
            >
              {r.direct_sale_enabled ? "Autorizada" : "No autorizada"}
            </span>
          ),
        },
        { key: "precio", header: "Precio", render: (r) => <span className="text-xs">{displayPrice(r)}</span> },
        {
          key: "comision",
          header: "Comisión",
          render: (r) => (
            <span className="text-xs text-muted-foreground">
              {r.direct_sale_commission_bps == null
                ? "—"
                : `${(r.direct_sale_commission_bps / 100).toFixed(2)} %`}
            </span>
          ),
        },
        {
          key: "cupo",
          header: "Duración · Cupo",
          render: (r) => (
            <span className="text-xs text-muted-foreground">
              {r.duration_minutes ? `${r.duration_minutes} min` : "—"} ·{" "}
              {r.capacity ? `${r.capacity} lugares` : "—"}
            </span>
          ),
        },
        {
          key: "ventas",
          header: "Ventas 30 días",
          render: (r) => (
            <span className="text-xs">
              {r.sold_orders > 0
                ? `${r.sold_orders} · ${money(r.sold_amount, r.direct_sale_currency)}`
                : "—"}
            </span>
          ),
        },
        {
          key: "avisos",
          header: "Avisos",
          render: (r) =>
            r.warnings.length === 0 ? (
              <span className="text-xs text-muted-foreground">Sin avisos</span>
            ) : (
              <span
                className="rounded-pill bg-warning/10 px-2 py-0.5 text-xs font-medium text-warning"
                title={r.warnings.join(" · ")}
              >
                {r.warnings.length} aviso{r.warnings.length > 1 ? "s" : ""}
              </span>
            ),
        },
        { key: "acciones", header: "", render: (r) => <ExperienceRowActions row={r} /> },
      ]}
      emptyMessage="No hay experiencias con estos filtros."
    />
  );
}
