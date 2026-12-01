import { portalErrorMessage, portalStatusLabel } from "@/lib/portal/error-messages";
/**
 * /_authenticated/portal — Workspace "portal" (Adenda 15.10.5c.3 · Ola 3).
 *
 * Migrado al Workspace Engine v2.0. Toda la estructura visual (sidebar,
 * topbar, inspector, command palette, bottom-nav, sheets, toasts)
 * proviene del Workspace Engine y de los Registries oficiales. El
 * selector de empresa activa, la carga inicial de empresas y los
 * mensajes de estado (loading / error / empty) se preservan 1:1 dentro
 * del shell del workspace; no se introducen layouts paralelos.
 *
 * La autorización por empresa se valida server-side en cada server fn
 * vía has_business_access (Plan 14.30 §5.3).
 */
import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, Outlet, useNavigate, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/useAuth";
import { WorkspaceProvider } from "@/components/workspace/WorkspaceProvider";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { listMyBusinesses, type PortalBusinessSummary } from "@/lib/portal/portal-reads.functions";
import {
  endPortalSupport,
  portalBusinessesInput,
  readPortalSupportBusinessId,
  isValidSupportBusinessId,
  startPortalSupport,
} from "@/lib/portal/support-session";
import { listMyTableBookingShortcuts } from "@/lib/commerce/table-booking.functions";
import { activeTableBookingShortcut } from "@/lib/commerce/table-booking";
import { contributeNavItem, removeNavItem } from "@/lib/workspace/navigation-registry";
import { PORTAL_TABLE_BOOKING_NAV_ITEM } from "@/lib/workspace/definitions";
import { portalEmptyStateTarget, resolveActivePortalBusiness } from "@/lib/portal/active-business";

const STORAGE_KEY = "valladolidmx.portal.activeBusinessId";

export const Route = createFileRoute("/_authenticated/portal")({
  validateSearch: (input: Record<string, unknown>) => ({
    ...(isValidSupportBusinessId(input["businessId"]) ? { businessId: input["businessId"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Portal empresarial · Portal Valladolid.mx" },
      {
        name: "description",
        content: "Administra portal empresarial de tu empresa en el Portal de Valladolid.mx.",
      },
      { property: "og:title", content: "Portal empresarial · Portal Valladolid.mx" },
      {
        property: "og:description",
        content: "Administra portal empresarial de tu empresa en el Portal de Valladolid.mx.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PortalLayout,
});

function PortalLayout() {
  const { businessId: linkedBusinessId } = Route.useSearch();
  const { user, role } = useAuth();
  const { businessId: detailBusinessId } = useParams({ strict: false });
  const navigate = useNavigate();
  const fetchBusinesses = useServerFn(listMyBusinesses);
  const fetchTableShortcuts = useServerFn(listMyTableBookingShortcuts);
  const [, setNavigationRevision] = useState(0);
  const queryClient = useQueryClient();

  const {
    data: businesses = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["portal", "my-businesses", user?.id, linkedBusinessId],
    queryFn: () =>
      fetchBusinesses({
        data: linkedBusinessId ? { supportBusinessId: linkedBusinessId } : portalBusinessesInput(),
      }),
    enabled: Boolean(user?.id),
    staleTime: 60_000,
  });

  const [activeBusinessId, setActiveBusinessIdState] = useState<string | null>(null);
  const { data: tableShortcuts = [] } = useQuery({
    queryKey: ["portal", "table-booking-shortcuts", [activeBusinessId]],
    queryFn: () =>
      fetchTableShortcuts({ data: { businessIds: activeBusinessId ? [activeBusinessId] : [] } }),
    enabled: Boolean(user?.id && activeBusinessId),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
  const tableBookingEnabled = Boolean(activeTableBookingShortcut(tableShortcuts, activeBusinessId));

  // El Navigation Registry conserva una sola autoridad; la empresa activa
  // decide si esta capacidad aparece en sidebar, barra inferior y paleta.
  useEffect(() => {
    if (tableBookingEnabled) contributeNavItem(PORTAL_TABLE_BOOKING_NAV_ITEM);
    else removeNavItem(PORTAL_TABLE_BOOKING_NAV_ITEM.id);
    setNavigationRevision((revision) => revision + 1);
  }, [tableBookingEnabled]);

  useEffect(() => () => removeNavItem(PORTAL_TABLE_BOOKING_NAV_ITEM.id), []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) setActiveBusinessIdState(stored);
  }, []);

  // El detalle y el selector representan la misma empresa. Los permisos
  // siguen procediendo de la lista autorizada y de cada lectura del servidor.
  useEffect(() => {
    if (!businesses.length) return;
    const supportId = readPortalSupportBusinessId();
    const linked = businesses.find((b) => b.business_id === linkedBusinessId);
    if (linked?.role === "admin") startPortalSupport(linked.business_id);
    const preferred =
      linked?.business_id ??
      (supportId && businesses.some((b) => b.business_id === supportId) && !detailBusinessId
        ? supportId
        : activeBusinessId);
    const next = resolveActivePortalBusiness(businesses, preferred, detailBusinessId);
    if (next && next !== activeBusinessId) {
      window.localStorage.setItem(STORAGE_KEY, next);
      setActiveBusinessIdState(next);
      window.dispatchEvent(new CustomEvent("portal:active-business-changed", { detail: next }));
    }
  }, [businesses, activeBusinessId, detailBusinessId, linkedBusinessId]);

  useEffect(() => {
    const h = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (id) setActiveBusinessIdState(id);
    };
    window.addEventListener("portal:active-business-changed", h);
    return () => window.removeEventListener("portal:active-business-changed", h);
  }, []);

  const setActiveBusinessId = (id: string) => {
    if (!businesses.some((b) => b.business_id === id)) return;
    if (linkedBusinessId && linkedBusinessId !== id) {
      void navigate({ to: "/portal/reservaciones-mesa", search: { businessId: id } });
      return;
    }
    // En un detalle, cambiar el selector cambia también la empresa de la URL.
    if (detailBusinessId && detailBusinessId !== id) {
      void navigate({ to: "/portal/empresas/$businessId", params: { businessId: id } });
      return;
    }
    const previous = activeBusinessId;
    setActiveBusinessIdState(id);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, id);
      window.dispatchEvent(new CustomEvent("portal:active-business-changed", { detail: id }));
    }
    if (previous && previous !== id) {
      queryClient.removeQueries({
        predicate: (q) => Array.isArray(q.queryKey) && q.queryKey.includes(previous),
      });
    }
  };

  const exitSupport = () => {
    endPortalSupport();
    window.localStorage.removeItem(STORAGE_KEY);
    queryClient.removeQueries({ queryKey: ["portal", "my-businesses"] });
    void navigate({ to: "/admin/anfitriones" });
  };

  const activeBusiness = useMemo(
    () => businesses.find((b) => b.business_id === activeBusinessId) ?? null,
    [businesses, activeBusinessId],
  );

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">Cargando Portal…</p>
      </main>
    );
  }

  const internalPanel = portalEmptyStateTarget(role);

  if (error) {
    return (
      <PortalShellMessage
        title="No pudimos cargar tus empresas"
        body={portalErrorMessage(error)}
        internalPanel={internalPanel}
      />
    );
  }

  if (!businesses.length) {
    return (
      <PortalShellMessage
        title="Aún no tienes empresas asignadas"
        body="Cuando una empresa te invite como propietario, gerente, editor o lector, aparecerá aquí para que puedas administrarla."
        internalPanel={internalPanel}
      />
    );
  }

  return (
    <WorkspaceProvider initialWorkspaceId="portal">
      <WorkspaceShell title="Portal Empresarial">
        <PortalBusinessSwitcher
          businesses={businesses}
          activeBusinessId={activeBusinessId}
          activeBusiness={activeBusiness}
          onChange={setActiveBusinessId}
          onExitSupport={exitSupport}
        />
        {/* Reiniciar sólo el panel de la empresa: algunos paneles leen la
            selección al montar; el Workspace y su navegación se conservan. */}
        <Outlet key={activeBusinessId} />
      </WorkspaceShell>
    </WorkspaceProvider>
  );
}

function PortalBusinessSwitcher({
  businesses,
  activeBusinessId,
  activeBusiness,
  onChange,
  onExitSupport,
}: {
  businesses: PortalBusinessSummary[];
  activeBusinessId: string | null;
  activeBusiness: PortalBusinessSummary | null;
  onChange: (id: string) => void;
  onExitSupport: () => void;
}) {
  return (
    <div className="mb-6 flex flex-col gap-2 rounded-lg border border-border bg-card/60 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-1">
        <label
          htmlFor="portal-business-select"
          className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground"
        >
          Empresa activa
        </label>
        <select
          id="portal-business-select"
          value={activeBusinessId ?? ""}
          onChange={(e) => onChange(e.target.value)}
          className="rounded-md border border-border bg-background px-3 py-2 text-sm"
        >
          {businesses.map((b) => (
            <option key={b.business_id} value={b.business_id}>
              {b.display_name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-2 sm:items-end">
        {activeBusiness && (
          <p className="text-[11px] text-muted-foreground sm:text-right">
            Tu rol: <span className="font-semibold">{formatRole(activeBusiness.role)}</span>
            {" · "}Estado:{" "}
            <span className="font-semibold">{portalStatusLabel(activeBusiness.status)}</span>
          </p>
        )}
        {activeBusiness?.role === "admin" ? (
          <button
            type="button"
            onClick={onExitSupport}
            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
          >
            Salir de la ayuda y volver a Administración
          </button>
        ) : (
          <Link
            to="/cuenta/anfitrion"
            className="inline-flex items-center gap-1 rounded-md border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/20"
          >
            + Reclamar o registrar otra empresa
          </Link>
        )}
      </div>
    </div>
  );
}

function formatRole(role: PortalBusinessSummary["role"]): string {
  const labels: Record<PortalBusinessSummary["role"], string> = {
    viewer: "lector",
    editor: "editor",
    manager: "gerente",
    owner: "propietario",
    admin: "administrador",
  };
  return labels[role] ?? role;
}

function PortalShellMessage({
  title,
  body,
  internalPanel,
}: {
  title: string;
  body: string;
  internalPanel?: "/admin" | "/cms" | null;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">
          Portal Empresarial
        </p>
        <h1 className="mt-2 text-3xl">{title}</h1>
        <p className="mt-3 text-sm text-muted-foreground">{body}</p>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {internalPanel ? (
            <Link
              to={internalPanel}
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-95"
            >
              {internalPanel === "/admin" ? "Entrar a Administración" : "Entrar al CMS"}
            </Link>
          ) : null}
          <Link
            to="/"
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-border bg-background px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-accent"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    </main>
  );
}
