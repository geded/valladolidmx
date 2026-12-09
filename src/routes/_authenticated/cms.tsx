/**
 * /_authenticated/cms — Workspace "cms" (Adenda 15.10.5c.4 · Ola 4).
 *
 * Migrado al Workspace Engine v2.0. Toda la estructura visual
 * (sidebar, topbar, inspector, command palette, bottom-nav, sheets,
 * toasts) proviene del Workspace Engine y de los Registries oficiales.
 * Sólo se preserva el gate de UX por rol editorial (la autorización
 * dura sigue ocurriendo server-side en cada server function).
 */
import { useMemo } from "react";
import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { useAuth } from "@/hooks/useAuth";
import { type AppRole } from "@/types/auth";
import { WorkspaceProvider } from "@/components/workspace/WorkspaceProvider";
import { bootstrapWorkspaceDefinitions } from "@/lib/workspace/definitions";
import { canAccessWorkspaceNavigationPath } from "@/lib/workspace/navigation-registry";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";

const EDITORIAL_ROLES: AppRole[] = ["super_admin", "admin", "editor"];

export const Route = createFileRoute("/_authenticated/cms")({
  component: CmsLayout,
});

function CmsLayout() {
  const { roles } = useAuth();
  const location = useLocation();
  const isEditorial = useMemo(() => roles.some((r) => EDITORIAL_ROLES.includes(r)), [roles]);
  const isAssignedDecisionOperator =
    roles.includes("concierge_lead") && location.pathname === "/cms/visitor-intel/decisions";

  if (!isEditorial && !isAssignedDecisionOperator) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="max-w-md text-center">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">403</p>
          <h1 className="mt-2 text-3xl">Acceso restringido</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            El CMS Studio está reservado a los roles editoriales de Valladolid.mx. Si crees que
            deberías tener acceso, contacta al administrador del Blueprint.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center justify-center rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-95"
          >
            Volver al inicio
          </Link>
        </div>
      </main>
    );
  }

  bootstrapWorkspaceDefinitions();
  const allowedArea = canAccessWorkspaceNavigationPath("cms", location.pathname, roles);
  return (
    <WorkspaceProvider initialWorkspaceId="cms">
      <WorkspaceShell title="CMS Studio">
        {allowedArea ? <Outlet /> : (
          <section className="mx-auto max-w-md py-12 text-center">
            <h1 className="text-2xl font-semibold">Acceso restringido</h1>
            <p className="mt-3 text-sm text-muted-foreground">Esta sección está reservada al fundador y a los administradores.</p>
            <Link to="/cms" className="mt-6 inline-flex text-primary underline">Volver al CMS</Link>
          </section>
        )}
      </WorkspaceShell>
    </WorkspaceProvider>
  );
}
