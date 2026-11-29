import { portalErrorMessage, portalStatusLabel } from "@/lib/portal/error-messages";
/**
 * /portal/empresas — Listado administrativo de empresas con acceso al
 * detalle por empresa (configuración, paquetes de visibilidad, órdenes).
 */
import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listMyBusinesses } from "@/lib/portal/portal-reads.functions";
import { portalBusinessesInput } from "@/lib/portal/support-session";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const businessRoleLabels: Record<string, string> = {
  admin: "Administrador",
  owner: "Propietario",
  manager: "Encargado",
  staff: "Colaborador",
  editor: "Editor",
};

export const Route = createFileRoute("/_authenticated/portal/empresas/")({
  head: () => ({
    meta: [
      { title: "Mis empresas · Portal Valladolid.mx" },
      {
        name: "description",
        content: "Consulta y administra tus empresas en el Portal de Valladolid.mx.",
      },
      { property: "og:title", content: "Mis empresas · Portal Valladolid.mx" },
      {
        property: "og:description",
        content: "Consulta y administra tus empresas en el Portal de Valladolid.mx.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BusinessesIndex,
});

function BusinessesIndex() {
  const fetchBusinesses = useServerFn(listMyBusinesses);
  const { roles } = useAuth();
  // 3J.4 · El detalle comercial por empresa es una vista administrativa
  // (`getAdminBusinessCommercialStatus` exige admin/super_admin). Mostrar el
  // enlace a un propietario producía un callejón sin salida con "forbidden".
  const canSeeCommercialDetail = roles.some((r) => r === "admin" || r === "super_admin");
  const {
    data: businesses = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["portal", "my-businesses"],
    queryFn: () => fetchBusinesses({ data: portalBusinessesInput() }),
    staleTime: 60_000,
  });
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return businesses;
    return businesses.filter(
      (b) => b.display_name.toLowerCase().includes(q) || b.slug.toLowerCase().includes(q),
    );
  }, [businesses, query]);

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Cargando empresas…</p>;
  }
  if (error) {
    return <p className="text-sm text-destructive">{portalErrorMessage(error)}</p>;
  }

  const isAdminContext = businesses.some((b) => b.role === "admin");

  return (
    <div className="mx-auto min-w-0 max-w-6xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
            Portal Empresarial · Empresas
          </p>
          <h1 className="mt-2 text-3xl font-semibold">
            {isAdminContext ? "Empresa que estás ayudando" : "Tus empresas"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Selecciona una empresa para ver su configuración, paquetes de visibilidad detectados y
            sus órdenes y pagos.
          </p>
        </div>
        {(
          <Button asChild className="h-auto min-h-10 whitespace-normal text-center">
            <Link to="/cuenta/anfitrion">+ Reclamar o registrar otra empresa</Link>
          </Button>
        )}
      </header>

      <div>
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar empresa…"
          aria-label="Buscar empresa"
          className="w-full max-w-sm"
        />
      </div>

      <div className="min-w-0 rounded-lg border border-border bg-card">
        <table className="block w-full text-left text-sm lg:table">
          <thead className="hidden text-xs uppercase tracking-wide text-muted-foreground lg:table-header-group">
            <tr className="border-b border-border">
              <th className="px-5 py-3 font-medium">Empresa</th>
              <th className="px-5 py-3 font-medium">Enlace</th>
              <th className="px-5 py-3 font-medium">Estado</th>
              <th className="px-5 py-3 font-medium">Rol</th>
              <th className="px-5 py-3 font-medium" />
            </tr>
          </thead>
          <tbody className="block lg:table-row-group">
            {filtered.map((b) => (
              <tr key={b.business_id} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-b border-border p-4 last:border-0 lg:table-row lg:p-0">
                <td className="col-span-2 min-w-0 break-words font-medium lg:px-5 lg:py-3">{b.display_name}</td>
                <td className="col-span-2 min-w-0 break-all text-xs text-muted-foreground lg:px-5 lg:py-3 lg:text-sm">/{b.slug}</td>
                <td className="min-w-0 lg:px-5 lg:py-3">
                  <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-xs">
                    {portalStatusLabel(b.status)}
                  </span>
                  {b.verified ? (
                    <span className="ml-2 text-xs text-success">Verificada</span>
                  ) : null}
                </td>
                <td className="text-right text-xs text-muted-foreground lg:px-5 lg:py-3 lg:text-left">
                  {businessRoleLabels[b.role] ?? "Acceso a la empresa"}
                </td>
                <td className="col-span-2 pt-1 text-right lg:px-5 lg:py-3">
                  {canSeeCommercialDetail ? (
                    <Button asChild variant="outline" size="sm" className="min-h-10 w-full lg:min-h-8 lg:w-auto">
                    <Link
                      to="/portal/empresas/$businessId"
                      params={{ businessId: b.business_id }}
                      aria-label={`Ver detalle de ${b.display_name}`}
                    >
                      Ver detalle
                    </Link>
                    </Button>
                  ) : (
                    <Button asChild variant="outline" size="sm" className="min-h-10 w-full lg:min-h-8 lg:w-auto">
                    <Link
                      to="/portal/ficha"
                      aria-label={`Editar ficha de ${b.display_name}`}
                    >
                      Editar ficha
                    </Link>
                    </Button>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 ? (
              <tr className="block lg:table-row">
                <td colSpan={5} className="block px-5 py-6 text-center text-sm text-muted-foreground lg:table-cell">
                  Sin coincidencias.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
