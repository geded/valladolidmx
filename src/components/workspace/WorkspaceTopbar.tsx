import { useAuth } from "@/hooks/useAuth";
import { useMemo } from "react";
import { Command, Sparkles, PanelRight, ArrowLeft, ChevronRight } from "lucide-react";
import { Link, useRouterState, useRouter } from "@tanstack/react-router";
import { useWorkspace } from "./WorkspaceProvider";
import { WorkspaceSwitcher } from "./WorkspaceSwitcher";
import { ConnectivityIndicator } from "./ConnectivityIndicator";
import { getNavItemsForWorkspace } from "@/lib/workspace/navigation-registry";
import { cn } from "@/lib/utils";
import { UserMenu } from "@/components/layout/UserMenu";
import { ConciergeNotificationsBell } from "@/components/concierge/ConciergeNotificationsBell";
import { UncNotificationsBell } from "@/components/notifications/UncNotificationsBell";

/** Humaniza un segmento de URL para usarlo como crumb. */
function humanizeSegment(seg: string): string {
  const decoded = decodeURIComponent(seg);
  // Ids largos / UUIDs: mostrar prefijo compacto.
  if (/^[0-9a-f-]{16,}$/i.test(decoded)) return "Detalle";
  const map: Record<string, string> = {
    nueva: "Nueva",
    nuevo: "Nuevo",
    editar: "Editar",
    moderar: "Moderar",
    pages: "Páginas",
    "experience-builder": "Editor de páginas",
  };
  if (map[decoded]) return map[decoded];
  const label = decoded.replace(/[-_]+/g, " ");
  return label.charAt(0).toUpperCase() + label.slice(1);
}

interface Crumb {
  label: string;
  to?: string;
}

/**
 * Algunas rutas intermedias no existen como pantalla propia
 * (p. ej. `/cms/eventos/:id` sólo existe como `/editar`, o
 * `/concierge/expedientes` sólo existe con expediente). Antes de
 * enlazar o navegar comprobamos que la ruta realmente resuelva; si no,
 * subimos al ancestro más cercano que sí exista.
 */
function pathResolves(router: ReturnType<typeof useRouter>, path: string): boolean {
  try {
    const matched = router.getMatchedRoutes(path) as unknown as
      | { foundRoute?: { fullPath?: string } }
      | readonly unknown[];
    const found = Array.isArray(matched)
      ? (matched[2] as { fullPath?: string } | undefined)
      : (matched as { foundRoute?: { fullPath?: string } })?.foundRoute;
    if (!found?.fullPath) return false;
    // `getMatchedRoutes` cae al layout más cercano cuando la ruta no
    // existe, así que exigimos que la plantilla encontrada tenga el
    // mismo número de segmentos que la ruta solicitada.
    const seg = (p: string) => p.split("/").filter(Boolean).length;
    return seg(found.fullPath) === seg(path);
  } catch {
    return false;
  }
}

function nearestExistingAncestor(
  router: ReturnType<typeof useRouter>,
  path: string,
  fallback: string,
): string {
  let candidate = path;
  while (candidate && candidate !== "/") {
    if (pathResolves(router, candidate)) return candidate;
    const idx = candidate.lastIndexOf("/");
    candidate = idx > 0 ? candidate.slice(0, idx) : "/";
  }
  return fallback;
}

export function WorkspaceTopbar({
  title,
  titleAsText = false,
}: {
  title?: string;
  titleAsText?: boolean;
}) {
  const { roles } = useAuth();
  const { setPaletteOpen, inspector, setInspector, workspace } = useWorkspace();
  const router = useRouter();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const inspectorOpen = inspector !== "closed";

  const { crumbs, parentTo } = useMemo<{ crumbs: Crumb[]; parentTo: string | null }>(() => {
    if (!workspace) return { crumbs: [], parentTo: null };
    const navItems = [
      ...getNavItemsForWorkspace(workspace.id, "sidebar", roles),
      ...getNavItemsForWorkspace(workspace.id, "bottom", roles),
      ...getNavItemsForWorkspace(workspace.id, "palette", roles),
    ];
    // Dedupe by id, orden por longitud de "to" descendente para match más específico primero.
    const uniq = Array.from(new Map(navItems.map((i) => [i.id, i])).values()).sort(
      (a, b) => b.to.length - a.to.length,
    );
    // Raíz del workspace (item primario o el más corto).
    // La raíz es la portada declarada del workspace (`rootPath`); varios
    // items pueden ser `primary` (p. ej. «Hoy» y «Editor de páginas» en CMS)
    // y elegir el primero hacía que «Regresar» llevara al Editor de páginas.
    const rootItem =
      uniq.find((i) => i.to === workspace.rootPath) ??
      uniq.find((i) => i.primary) ??
      [...uniq].sort((a, b) => a.to.length - b.to.length)[0];
    const rootTo = rootItem?.to ?? "/";
    const rootLabel = workspace.label;

    // Match del nav item más específico cuyo "to" sea prefijo de pathname.
    const matched = uniq.find(
      (i) => pathname === i.to || pathname.startsWith(i.to.endsWith("/") ? i.to : i.to + "/"),
    );

    const list: Crumb[] = [{ label: rootLabel, to: rootTo }];
    let parent: string | null = null;

    if (matched && matched.to !== rootTo) {
      list.push({ label: matched.label, to: matched.to });
      parent = rootTo;
    }

    const base = matched?.to ?? rootTo;
    if (pathname !== base) {
      const rest = pathname.slice(base.length).split("/").filter(Boolean);
      rest.forEach((seg, idx) => {
        const isLast = idx === rest.length - 1;
        const to = `${base}/${rest.slice(0, idx + 1).join("/")}`;
        list.push({
          label: humanizeSegment(seg),
          to: isLast || !pathResolves(router, to) ? undefined : to,
        });
      });
      // Padre inmediato = el nav item matched, o el crumb previo si hay más de un segmento.
      if (rest.length > 1) {
        parent = `${base}/${rest.slice(0, rest.length - 1).join("/")}`;
      } else {
        parent = base;
      }
      parent = nearestExistingAncestor(router, parent, rootTo);
    }

    return { crumbs: list, parentTo: parent };
  }, [workspace, pathname, router, roles]);

  const canGoBack = Boolean(parentTo);
  const handleBack = () => {
    // Siempre navegar al padre lógico del workspace. Usar history.back()
    // puede sacar al usuario del workspace (p.ej. al sitio público de
    // donde entró), lo cual rompe la sensación de estar dentro de un panel.
    if (parentTo) void router.navigate({ to: parentTo });
  };

  return (
    <header
      className={cn(
        "relative z-40 flex h-14 items-center gap-2 border-b border-border bg-surface/80 px-3 backdrop-blur md:h-16 md:px-4",
      )}
    >
      <div className="md:hidden">
        <WorkspaceSwitcher compact />
      </div>
      {canGoBack ? (
        <button
          type="button"
          onClick={handleBack}
          aria-label="Regresar"
          className="grid size-9 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
        </button>
      ) : null}
      <div className="min-w-0 flex-1">
        {crumbs.length > 1 ? (
          <nav aria-label="Ruta" className="min-w-0">
            <ol className="flex min-w-0 items-center gap-1 overflow-hidden text-sm">
              {crumbs.map((c, i) => {
                const isLast = i === crumbs.length - 1;
                return (
                  <li
                    key={i}
                    className={cn(
                      "flex min-w-0 items-center gap-1",
                      isLast ? "max-w-full shrink-0" : "shrink",
                    )}
                  >
                    {i > 0 ? (
                      <ChevronRight
                        className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60"
                        aria-hidden
                      />
                    ) : null}
                    {isLast || !c.to ? (
                      <span
                        aria-current={isLast ? "page" : undefined}
                        title={c.label}
                        className={cn(
                          "truncate",
                          isLast
                            ? "font-display text-base text-foreground md:text-lg"
                            : "text-muted-foreground",
                        )}
                      >
                        {c.label}
                      </span>
                    ) : (
                      <Link
                        to={c.to}
                        title={c.label}
                        className="truncate rounded px-1 text-muted-foreground transition hover:text-foreground"
                      >
                        {c.label}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        ) : titleAsText ? (
          <p className="truncate font-display text-base md:text-lg">
            {title ?? workspace?.label ?? "Workspace"}
          </p>
        ) : (
          <h1 className="truncate font-display text-base md:text-lg">
            {title ?? workspace?.label ?? "Workspace"}
          </h1>
        )}
      </div>
      <button
        type="button"
        onClick={() => setPaletteOpen(true)}
        className="hidden min-w-0 max-w-[220px] items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-xs text-muted-foreground hover:bg-surface-raised lg:inline-flex xl:max-w-[280px]"
      >
        <Command className="h-3.5 w-3.5" aria-hidden />
        <span className="truncate">Buscar o ejecutar…</span>
        <kbd className="rounded bg-muted px-1 py-0.5 text-[10px]">⌘K</kbd>
      </button>
      <button
        type="button"
        onClick={() => setPaletteOpen(true)}
        aria-label="Abrir Command Palette"
        className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted lg:hidden"
      >
        <Command className="h-4 w-4" aria-hidden />
      </button>
      <ConnectivityIndicator />
      {workspace?.id === "concierge" ? <ConciergeNotificationsBell /> : null}
      <UncNotificationsBell />
      <button
        type="button"
        onClick={() => setInspector(inspectorOpen ? "closed" : "docked")}
        aria-pressed={inspectorOpen}
        aria-label="Alternar Copiloto"
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-full transition",
          inspectorOpen ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-muted",
        )}
      >
        <Sparkles className="h-4 w-4" aria-hidden />
      </button>
      <button
        type="button"
        onClick={() => setInspector(inspectorOpen ? "closed" : "docked")}
        aria-label="Alternar inspector"
        className="hidden size-10 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted lg:grid"
      >
        <PanelRight className="h-4 w-4" aria-hidden />
      </button>
      <div className="ml-1 shrink-0">
        <UserMenu />
      </div>
    </header>
  );
}
