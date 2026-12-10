/**
 * VisualStudio — Modo Visual (WYSIWYG) del Experience Builder único.
 *
 * Corrección US-01 (15.10.4d): editor visual de página completa.
 *  - Renderiza TODA la Home dentro del canvas, no sólo el Hero.
 *  - Cualquier bloque es seleccionable, editable y reordenable (dnd-kit).
 *  - Inspector schema-driven vía AutoInspector (reusa infra existente).
 *  - Añadir / duplicar / eliminar secciones sin JSON.
 *  - Drawer de versiones con rollback (reutiliza listCompositionRevisions +
 *    restoreCompositionRevision existentes).
 *  - Vista previa = el propio canvas (paridad 1:1 con producción).
 *  - Header/Pie global: visibles y marcados como "compartidos por el sitio";
 *    edición completa se libera cuando exista store de site chrome —
 *    fuera del alcance de esta corrección para respetar "no nueva
 *    infraestructura".
 */

import { NumberInput } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { SeoPreview } from "./SeoPreview";
import { OnboardingTour, HelpButton, hasSeenOnboarding } from "./OnboardingTour";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  History,
  GripVertical,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelsTopLeft,
  Pencil,
  Plus,
  Redo2,
  Search,
  Share2,
  RefreshCw,
  Trash2,
  Undo2,
  Clock,
  CalendarClock,
  X,
} from "lucide-react";
import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { toast } from "@/lib/toast";

import {
  listCompositions,
  getComposition,
  createComposition,
  saveCompositionDraft,
  publishComposition,
  unpublishComposition,
  schedulePublishComposition,
  cancelScheduledPublish,
  listCompositionRevisions,
  createCompositionRevision,
  restoreCompositionRevision,
  issueCompositionPreviewLink,
  getPublishedTree,
  setCompositionWorkflowState,
  type CompositionDetail,
  type CompositionRevisionSummary,
} from "@/lib/experience-builder/studio.functions";
import {
  updateNodeConfig,
  newNodeId,
  type CompositionNode,
  type CompositionTree,
  type CompositionJsonObject,
} from "@/lib/experience-builder/composition-tree";
import { CompositionRenderer } from "@/lib/experience-builder/composition-renderer";
import {
  HOME_PREMIUM_FALLBACK_TREE,
  resolveHomePremiumAuthorityTree,
} from "@/components/home-premium/home-premium-config";
import {
  HOME_RAIL_CONFIG_KEY,
  buildHomeRailEditorRows,
  compactHomeRailEditorOverrides,
  type HomeEditableRail,
} from "@/components/home-premium/home-premium-real";

import { resolveHomePremiumRealContent } from "@/lib/experience-builder/smart-blocks.functions";
import { getBlock, listAuthorableBlocks } from "@/lib/experience-builder/block-registry";
import {
  canListEditorialBlock,
  resolveEditorialActor,
  resolveEditorialSurface,
  type EditorialActorClass,
  type EditorialSurface,
} from "@/lib/experience-builder/editorial-builder-policy";
import type { BlockContract } from "@/lib/experience-builder/block-contract";
import { diffCompositions, type SectionChange } from "@/lib/experience-builder/composition-diff";
import { AutoInspector } from "@/components/experience-builder/AutoInspector";
import {
  fieldBelongsToSection,
  getCompositeSections,
  nextCompositeOrder,
  orderedCompositeSections,
  type CompositeSectionDef,
} from "@/lib/experience-builder/composite-sections";
import {
  SEO_LANDING_SURFACE_KEY,
  getSurfaceSlots,
  slotOfNodeId,
  surfaceReorderableSlots,
  surfaceSlotLabels,
} from "@/lib/experience-builder/studio-standard";
import { readSeoLandingChrome } from "@/lib/experience-builder/seo-landing/seo-landing-template";
import { BlockCommentsPanel } from "@/components/experience-builder/BlockCommentsPanel";
import { PagesPanel } from "@/components/experience-builder/PagesPanel";
import { PublicFooter, PublicHeader } from "@/components/discovery";
// US-R3 · Sub-ola 2.2b — selector reutilizable "Vista previa con…".
import { StudioPreviewContextBar } from "@/components/experience-builder/StudioPreviewContextBar";
import {
  getPreviewProvider,
  PreviewProviderBoundary,
} from "@/lib/experience-builder/preview-registry";
import { useAuth } from "@/hooks/useAuth";
import { FONT_FAMILY_OPTIONS, type BlockAppearance } from "@/lib/experience-builder/appearance";
import { useEditingLock, formatRelativeSince } from "./useEditingLock";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { friendlyError } from "@/lib/ui/friendly-error";

type SaveStatus = "idle" | "saving" | "saved" | "error";
type ChromeArea = "header" | "footer";

const HEADER_CHROME_ID = "__chrome_header";
const FOOTER_CHROME_ID = "__chrome_footer";
const SEO_CHROME_ID = "__chrome_seo";

const DEFAULT_SEO_CONFIG: CompositionJsonObject = {
  title: "",
  description: "",
  og_image: "",
  canonical: "",
  noindex: false,
};

const seoChromeContract: BlockContract = {
  type: "vmx.chrome.seo",
  category: "static",
  version: "1.0.0",
  display_name: "SEO de la página",
  description:
    "Metadatos para buscadores y redes sociales (title, description, imagen de compartir).",
  schema: {
    title: { type: "text", label: "Título (title)", description: "Ideal: 50–60 caracteres." },
    description: {
      type: "rich_text",
      label: "Descripción (meta description)",
      description: "Ideal: 140–160 caracteres.",
    },
    og_image: { type: "media", label: "Imagen de compartir (og:image)", accepts: ["image/*"] },
    canonical: { type: "url", label: "URL canónica" },
    noindex: { type: "boolean", label: "Ocultar de buscadores (noindex)", default: false },
  },
  capabilities: { soporta_seo: true },
};

const DEFAULT_HEADER_CONFIG: CompositionJsonObject = {
  nav: [
    { label: "Destinos", href: "/oriente-maya" },
    { label: "Experiencias", href: "/experiencias" },
    { label: "Arma tu Viaje", href: "/arma-tu-viaje" },
    { label: "Alux", href: "/alux" },
    { label: "Empresas", href: "/empresas" },
  ],
  cta_label: "Arma tu Viaje",
  cta_href: "/arma-tu-viaje",
  show_language: true,
  show_user_menu: true,
  buttons: [
    {
      kind: "cta",
      label: "Arma tu Viaje",
      href: "/arma-tu-viaje",
      icon: "Compass",
      variant: "primary",
      visible: true,
    },
    {
      kind: "language",
      label: "Idioma",
      href: "",
      icon: "",
      variant: "ghost",
      visible: true,
    },
    {
      kind: "user_menu",
      label: "Iniciar sesión",
      href: "",
      icon: "User",
      variant: "primary",
      visible: true,
    },
    {
      kind: "menu_toggle",
      label: "Menú",
      href: "",
      icon: "Menu",
      variant: "ghost",
      visible: true,
    },
  ],
};

const DEFAULT_FOOTER_CONFIG: CompositionJsonObject = {
  tagline: "Plataforma oficial del Oriente Maya de Yucatán.",
  explore_links: [
    { label: "Destinos", href: "/oriente-maya" },
    { label: "Experiencias", href: "/experiencias" },
    { label: "Hoteles", href: "/hoteles" },
    { label: "Restaurantes", href: "/restaurantes" },
    { label: "Eventos", href: "/eventos" },
  ],
  platform_links: [
    { label: "Arma tu Viaje", href: "/arma-tu-viaje" },
    { label: "Alux", href: "/alux" },
    { label: "Empresas", href: "/empresas" },
  ],
  legal_label: "Aviso legal",
  privacy_label: "Privacidad",
  show_language: true,
};

const headerChromeContract: BlockContract = {
  type: "vmx.chrome.header",
  category: "static",
  version: "1.0.0",
  display_name: "Encabezado",
  description:
    "Barra superior del sitio. Compartida por todas las páginas. Cada campo aquí abajo indica dónde aparece.",
  schema: {
    buttons: {
      type: "list",
      label: "Botones del header (orden de izquierda a derecha)",
      description:
        "Arrastra ▲/▼ para reordenar. Puedes ocultar cualquier botón sin borrarlo, o agregar botones nuevos. Los botones de sistema (Idioma, Menú, Sesión) sólo se pueden ocultar/reordenar; los CTA y enlaces personalizados también se pueden borrar.",
      item: {
        type: "object",
        label: "Botón",
        fields: {
          kind: {
            type: "select",
            label: "Tipo",
            description:
              "CTA = botón destacado con enlace. Enlace = botón simple. Los de sistema conectan idioma, sesión o menú móvil.",
            default: "cta",
            options: [
              { value: "cta", label: "Botón destacado (CTA)" },
              { value: "custom_link", label: "Enlace personalizado" },
              { value: "language", label: "Sistema · Selector de idioma" },
              { value: "user_menu", label: "Sistema · Sesión / Iniciar sesión" },
              { value: "menu_toggle", label: "Sistema · Menú móvil (hamburguesa)" },
            ],
          },
          label: {
            type: "text",
            label: "Texto visible",
            description:
              "Etiqueta del botón. Los de sistema usan su texto propio si lo dejas vacío.",
          },
          href: {
            type: "url",
            label: "Enlace",
            description: "Sólo aplica a CTA y enlaces personalizados.",
          },
          icon: {
            type: "select",
            label: "Ícono",
            description: "Ícono opcional a la izquierda del texto.",
            default: "",
            options: [
              { value: "", label: "Sin ícono" },
              { value: "Compass", label: "Brújula (Arma tu viaje)" },
              { value: "Globe", label: "Globo (Idiomas)" },
              { value: "User", label: "Usuario" },
              { value: "Menu", label: "Menú (hamburguesa)" },
              { value: "MapPin", label: "Pin de mapa" },
              { value: "Phone", label: "Teléfono" },
              { value: "Mail", label: "Correo" },
              { value: "ShoppingBag", label: "Bolsa (Comprar)" },
              { value: "Heart", label: "Corazón (Favoritos)" },
              { value: "Sparkles", label: "Chispas" },
              { value: "Calendar", label: "Calendario" },
              { value: "Search", label: "Búsqueda" },
              { value: "Info", label: "Info" },
            ],
          },
          variant: {
            type: "select",
            label: "Estilo",
            description: "Primario = color de marca. Secundario = borde. Fantasma = sólo texto.",
            default: "primary",
            options: [
              { value: "primary", label: "Primario (sólido)" },
              { value: "secondary", label: "Secundario (contorno)" },
              { value: "ghost", label: "Fantasma (sin fondo)" },
              { value: "light", label: "Claro (translúcido sobre foto)" },
            ],
          },
          size: {
            type: "select",
            label: "Tamaño",
            default: "md",
            options: [
              { value: "xs", label: "Extra pequeño" },
              { value: "sm", label: "Pequeño" },
              { value: "md", label: "Mediano (por defecto)" },
              { value: "lg", label: "Grande" },
            ],
          },
          visible: {
            type: "boolean",
            label: "Visible",
            default: true,
            description: "Desactiva para ocultar el botón sin borrarlo.",
          },
        },
      },
    },
    nav: {
      type: "list",
      label: "Menú principal (enlaces del centro/derecha del header)",
      description:
        "Los enlaces que se ven en la barra superior, junto al logotipo. Se muestran de izquierda a derecha en el orden de esta lista.",
      item: {
        type: "object",
        label: "Enlace",
        fields: {
          label: {
            type: "text",
            label: "Texto visible",
            required: true,
            description: 'Lo que lee el visitante (ej. "Destinos").',
          },
          href: {
            type: "url",
            label: "A dónde va",
            required: true,
            description: "URL destino (ej. /destinos).",
          },
        },
      },
    },
    cta_label: {
      type: "text",
      label: "Botón destacado — texto",
      description:
        'Botón resaltado a la derecha del header. Ej.: "Arma tu viaje". Déjalo vacío para ocultarlo.',
    },
    cta_href: {
      type: "url",
      label: "Botón destacado — enlace",
      description: "Enlace del botón destacado del header.",
    },
    show_language: {
      type: "boolean",
      label: "Mostrar selector de idiomas",
      default: true,
      description: "Muestra el globo de idiomas en el extremo derecho del header.",
    },
    show_user_menu: {
      type: "boolean",
      label: "Mostrar acceso de usuario",
      default: true,
      description:
        "Muestra el avatar/menú de sesión (Iniciar sesión / Mi cuenta) a la derecha del header.",
    },
  },
  capabilities: { soporta_preview: true, soporta_i18n: true },
};

const footerChromeContract: BlockContract = {
  type: "vmx.chrome.footer",
  category: "static",
  version: "1.0.0",
  display_name: "Pie de página",
  description:
    "Franja inferior del sitio. Compartida por todas las páginas. Cada campo aquí abajo indica en qué parte del pie aparece.",
  schema: {
    tagline: {
      type: "text",
      label: "Descripción bajo el logotipo",
      description: "Frase corta que aparece debajo del logotipo, en la primera columna del pie.",
    },
    explore_links: {
      type: "list",
      label: 'Columna "Explorar" (2ª columna)',
      description: "Enlaces de la segunda columna del pie. Se listan verticalmente.",
      item: {
        type: "object",
        label: "Enlace",
        fields: {
          label: { type: "text", label: "Texto visible", required: true },
          href: { type: "url", label: "A dónde va", required: true },
        },
      },
    },
    platform_links: {
      type: "list",
      label: 'Columna "Plataforma" (3ª columna)',
      description: "Enlaces de la tercera columna del pie.",
      item: {
        type: "object",
        label: "Enlace",
        fields: {
          label: { type: "text", label: "Texto visible", required: true },
          href: { type: "url", label: "A dónde va", required: true },
        },
      },
    },
    legal_label: {
      type: "text",
      label: "Texto legal (barra inferior · izquierda)",
      description:
        'Aparece en la franja inferior del pie, a la izquierda (ej. "© 2026 Valladolid.mx").',
    },
    privacy_label: {
      type: "text",
      label: "Texto privacidad (barra inferior · derecha)",
      description: 'Enlace corto de la franja inferior a la derecha (ej. "Privacidad").',
    },
    show_language: {
      type: "boolean",
      label: "Mostrar selector de idiomas",
      default: true,
      description: "Muestra el selector de idiomas en la barra inferior del pie.",
    },
  },
  capabilities: { soporta_preview: true, soporta_i18n: true },
};

function getChromeConfig(tree: CompositionTree, area: ChromeArea): CompositionJsonObject {
  const defaults = area === "header" ? DEFAULT_HEADER_CONFIG : DEFAULT_FOOTER_CONFIG;
  return { ...defaults, ...(tree.chrome?.[area] ?? {}) };
}

function getSeoConfig(tree: CompositionTree): CompositionJsonObject {
  return { ...DEFAULT_SEO_CONFIG, ...(tree.chrome?.seo ?? {}) };
}

interface SitePage {
  key: string;
  slug: string;
  page_type: string;
  title: string;
  description: string;
  publicPath: string;
  status: "editable" | "soon";
  soonLabel?: string;
  custom?: boolean;
  /**
   * ID real de `page_compositions` cuando la página se abrió desde el
   * Panel de Páginas. Permite cargar la composición directamente sin
   * hacer un lookup por slug/page_type (que puede fallar y crear
   * duplicados vacíos con sólo header y footer).
   */
  compositionId?: string;
}

type CompoSummary = {
  id: string;
  slug: string;
  status: string;
  page_type: string;
  title?: string;
};

function pickCompositionBySlug<T extends CompoSummary>(
  items: T[],
  slug: string,
  pageType: string,
): T | null {
  const wantedSlug = normalizePageKey(slug);
  const matches = items.filter((item) => normalizePageKey(item.slug) === wantedSlug);
  return (
    matches.find((item) => item.page_type === pageType && item.status === "published") ??
    matches.find((item) => item.page_type === pageType) ??
    matches.find((item) => item.status === "published") ??
    matches[0] ??
    null
  );
}

const SITE_PAGES: SitePage[] = [
  {
    key: "home",
    slug: "home",
    page_type: "home",
    title: "Inicio",
    description: "Página principal que ve todo visitante al llegar a Valladolid.mx.",
    publicPath: "/",
    status: "editable",
  },
  {
    key: "experiencias",
    slug: "experiencias",
    page_type: "landing",
    title: "Experiencias",
    description: "Catálogo de experiencias turísticas.",
    publicPath: "/experiencias",
    status: "editable",
  },
  {
    key: "hoteles",
    slug: "hoteles",
    page_type: "landing",
    title: "Hoteles",
    description: "Hospedaje disponible en el destino.",
    publicPath: "/p/hoteles",
    status: "editable",
  },
  {
    key: "restaurantes",
    slug: "restaurantes",
    page_type: "landing",
    title: "Restaurantes",
    description: "Gastronomía local y recomendada.",
    publicPath: "/p/restaurantes",
    status: "editable",
  },
  {
    key: "eventos",
    slug: "eventos",
    page_type: "landing",
    title: "Eventos",
    description: "Agenda de eventos y actividades.",
    publicPath: "/p/eventos",
    status: "editable",
  },
  {
    key: "empresas",
    slug: "empresas",
    page_type: "landing",
    title: "Empresas",
    description: "Directorio de empresas locales.",
    publicPath: "/p/empresas",
    status: "editable",
  },
  {
    key: "marketplace",
    slug: "marketplace",
    page_type: "landing",
    title: "Catálogo Oriente Maya",
    description: "Tienda y reservaciones.",
    publicPath: "/p/marketplace",
    status: "editable",
  },
  {
    key: "arma-tu-viaje",
    slug: "arma-tu-viaje",
    page_type: "landing",
    title: "Arma tu viaje",
    description: "Planificador interactivo del viaje.",
    publicPath: "/p/arma-tu-viaje",
    status: "editable",
  },
  {
    key: "alux",
    slug: "alux",
    page_type: "landing",
    title: "Alux (IA)",
    description: "Superficie de conversación con Alux.",
    publicPath: "/p/alux",
    status: "editable",
  },
  {
    key: "oriente-maya",
    slug: "oriente-maya",
    page_type: "landing",
    title: "Oriente Maya",
    description: "Portal territorial del Oriente Maya.",
    publicPath: "/p/oriente-maya",
    status: "editable",
  },
];

export interface VisualStudioProps {
  page?: string | null;
  onSelectPage?: (key: string | null) => void;
  /** Modo Profesional: revela editor JSON, biblioteca de reutilizables y metadatos técnicos. */
  advanced?: boolean;
}

export function VisualStudio({
  page = null,
  onSelectPage,
  advanced = false,
}: VisualStudioProps = {}) {
  const list = useServerFn(listCompositions);
  const [internalKey, setInternalKey] = useState<string | null>(page);
  const [customPages, setCustomPages] = useState<SitePage[]>([]);
  const [resolvingDirectPage, setResolvingDirectPage] = useState(false);
  const openKey = normalizePageKey(page ?? internalKey);
  const setOpen = (k: string | null) => {
    const next = normalizePageKey(k);
    setInternalKey(next);
    onSelectPage?.(next);
  };
  const allPages = useMemo(() => [...SITE_PAGES, ...customPages], [customPages]);
  const activePage = openKey
    ? (allPages.find((p) => normalizePageKey(p.key) === openKey) ?? null)
    : null;
  useEffect(() => {
    if (!openKey || activePage) return;
    let cancelled = false;
    setResolvingDirectPage(true);
    void list()
      .then((rows) => {
        if (cancelled) return;
        // «Páginas para Google» abre por id de composición; otros enlaces, por slug.
        const row =
          rows.find((candidate) => normalizePageKey(candidate.slug) === openKey) ??
          rows.find((candidate) => normalizePageKey(candidate.id) === openKey);
        // Sin coincidencia: volver al panel sin dejar la pantalla bloqueada.
        if (!row) {
          setInternalKey(null);
          onSelectPage?.(null);
          return;
        }
        const directPage: SitePage = {
          key: normalizePageKey(row.slug) === openKey ? row.slug : openKey,
          slug: row.slug,
          title: row.title,
          description: row.description ?? "",
          page_type: row.page_type,
          publicPath: row.slug === "experiencias" ? "/experiencias" : `/p/${row.slug}`,
          status: "editable",
          custom: true,
          compositionId: row.id,
        };
        setCustomPages((current) =>
          current.some((candidate) => normalizePageKey(candidate.key) === openKey)
            ? current
            : [...current, directPage],
        );
      })
      .finally(() => {
        if (!cancelled) setResolvingDirectPage(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activePage, list, openKey]);
  if (activePage) {
    return (
      <PageVisualEditor pageDef={activePage} onExit={() => setOpen(null)} advanced={advanced} />
    );
  }
  if (openKey && resolvingDirectPage) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden /> Preparando la página…
      </div>
    );
  }
  return (
    <PagesPanel
      onOpenPage={(p) => {
        const sitePage: SitePage = {
          key: p.key,
          slug: p.slug,
          title: p.title,
          description: p.description,
          page_type: p.page_type,
          publicPath: p.slug === "experiencias" ? "/experiencias" : p.publicPath,
          status: "editable",
          custom: p.custom,
          compositionId: p.id,
        };
        setCustomPages((prev) =>
          prev.some((x) => normalizePageKey(x.key) === normalizePageKey(sitePage.key))
            ? // Reemplazar la entrada previa para que `compositionId` quede
              // actualizado si el usuario abre la misma página después de
              // renombrar/duplicar.
              prev.map((x) =>
                normalizePageKey(x.key) === normalizePageKey(sitePage.key) ? sitePage : x,
              )
            : [...prev, sitePage],
        );
        setOpen(sitePage.key);
      }}
    />
  );
}

/* --------------------------------------------------------------------- */

function PagesPicker({
  onOpen,
  customPages,
  onCreated,
}: {
  onOpen: (key: string) => void;
  customPages: SitePage[];
  onCreated: (page: SitePage) => void;
}) {
  const listAll = useServerFn(listCompositions);
  const create = useServerFn(createComposition);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [dbPages, setDbPages] = useState<SitePage[]>([]);
  const knownKeys = useMemo(
    () =>
      new Set([
        ...SITE_PAGES.map((p) => normalizePageKey(p.key)),
        ...customPages.map((p) => normalizePageKey(p.key)),
      ]),
    [customPages],
  );

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const all = await listAll();
        if (cancelled) return;
        const extras: SitePage[] = all
          .filter((c) => !knownKeys.has(normalizePageKey(c.slug)))
          .map((c) => ({
            key: normalizePageKey(c.slug) ?? c.slug,
            slug: normalizePageKey(c.slug) ?? c.slug,
            page_type: c.page_type,
            title: c.title,
            description: c.description ?? "Página personalizada creada desde el editor.",
            publicPath: `/p/${c.slug}`,
            status: "editable" as const,
            custom: true,
          }));
        setDbPages(extras);
      } catch {
        /* silencioso — el picker sigue funcionando */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [listAll, knownKeys]);

  const allPages = useMemo(
    () => [...SITE_PAGES, ...customPages, ...dbPages],
    [customPages, dbPages],
  );

  const handleCreate = async (form: { title: string; slug: string; description: string }) => {
    setCreating(true);
    setCreateError(null);
    try {
      const cleanSlug = form.slug
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-+|-+$/g, "");
      if (!cleanSlug) {
        setCreateError("La dirección web no puede quedar vacía.");
        setCreating(false);
        return;
      }
      if (allPages.some((p) => p.slug === cleanSlug)) {
        setCreateError(`Ya existe una página con la dirección "${cleanSlug}".`);
        setCreating(false);
        return;
      }
      await create({
        data: {
          slug: cleanSlug,
          title: form.title.trim() || cleanSlug,
          description: form.description.trim() || undefined,
          page_type: "landing",
        },
      });
      const created: SitePage = {
        key: cleanSlug,
        slug: cleanSlug,
        page_type: "landing",
        title: form.title.trim() || cleanSlug,
        description: form.description.trim() || "Página personalizada creada desde el editor.",
        publicPath: `/p/${cleanSlug}`,
        status: "editable",
        custom: true,
      };
      setShowCreate(false);
      onCreated(created);
    } catch (e) {
      setCreateError((e as Error).message);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-primary">
            Elige una página
          </p>
          <h2 className="mt-2 text-2xl font-semibold">¿Qué página quieres editar?</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Selecciona cualquier página del sitio para verla y modificarla tal como la ven los
            visitantes. Todas las secciones ya son editables desde aquí; también puedes crear nuevas
            landing pages (videomapping, campañas, eventos especiales) y publicarlas en{" "}
            <code>/p/&lt;identificador&gt;</code>.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-95"
        >
          <Plus className="size-3.5" aria-hidden /> Crear nueva página
        </button>
      </header>

      <section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {allPages.map((p) => {
          const editable = p.status === "editable";
          const openPage = () => editable && onOpen(p.key);
          const cardBase =
            "flex h-full flex-col justify-between rounded-2xl border p-5 text-left transition-colors";
          const cardCls = editable
            ? `${cardBase} cursor-pointer border-primary/30 bg-primary/5 hover:bg-primary/10`
            : `${cardBase} border-border bg-card opacity-80`;
          return (
            <div
              key={p.key}
              className={cardCls}
              aria-disabled={!editable}
              role={editable ? "button" : undefined}
              tabIndex={editable ? 0 : undefined}
              onClick={openPage}
              onKeyDown={(event) => {
                if (!editable) return;
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  openPage();
                }
              }}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-semibold">{p.title}</h3>
                  {p.custom ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-background px-2 py-0.5 text-[10px] font-semibold text-primary">
                      Nueva
                    </span>
                  ) : editable ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">
                      <Pencil className="size-2.5" aria-hidden /> Editable
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                      <Lock className="size-2.5" aria-hidden /> En preparación
                    </span>
                  )}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">{p.description}</p>
                <p className="mt-3 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  {p.publicPath}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between gap-2">
                {editable ? (
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onOpen(p.key);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-95 active:opacity-90"
                  >
                    Abrir editor →
                  </button>
                ) : (
                  <span className="text-[10px] text-muted-foreground">
                    {p.soonLabel ? `Se habilita en ${p.soonLabel}` : "Se habilita pronto"}
                  </span>
                )}
                <a
                  href={p.publicPath}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(event) => event.stopPropagation()}
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-[10px] font-medium text-foreground hover:bg-accent"
                  aria-label={`Ver ${p.title} en el sitio`}
                >
                  Ver <ExternalLink className="size-3" aria-hidden />
                </a>
              </div>
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="flex h-full min-h-[180px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-primary/40 bg-background p-5 text-center transition-colors hover:bg-primary/5"
        >
          <span className="inline-flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Plus className="size-4" aria-hidden />
          </span>
          <span className="text-sm font-semibold">Crear nueva página</span>
          <span className="max-w-[220px] text-[11px] text-muted-foreground">
            Landing pages para videomapping, campañas, eventos especiales, promociones…
          </span>
        </button>
      </section>
      {showCreate ? (
        <CreatePageModal
          busy={creating}
          error={createError}
          onCancel={() => setShowCreate(false)}
          onSubmit={handleCreate}
        />
      ) : null}
    </div>
  );
}

function CreatePageModal({
  busy,
  error,
  onCancel,
  onSubmit,
}: {
  busy: boolean;
  error: string | null;
  onCancel: () => void;
  onSubmit: (form: { title: string; slug: string; description: string }) => void | Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const slugTouched = useRef(false);
  const slugify = (value: string) =>
    value
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-4 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-primary">
              Nueva página
            </p>
            <h3 className="text-sm font-semibold">Crear una landing page</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Cerrar"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void onSubmit({ title, slug, description });
          }}
        >
          <label className="block text-xs font-medium">
            Título
            <input
              type="text"
              value={title}
              placeholder="Ej. Videomapping Centro Histórico"
              onChange={(e) => {
                setTitle(e.target.value);
                if (!slugTouched.current) setSlug(slugify(e.target.value));
              }}
              className="mt-1 w-full rounded-md border border-border bg-background px-2 py-1.5 text-sm"
              required
              autoFocus
            />
          </label>
          <label className="block text-xs font-medium">
            Dirección web
            <div className="mt-1 flex items-center gap-1">
              <span className="rounded-md bg-muted px-2 py-1.5 text-xs text-muted-foreground">
                /p/
              </span>
              <input
                type="text"
                value={slug}
                placeholder="videomapping-centro"
                onChange={(e) => {
                  slugTouched.current = true;
                  setSlug(slugify(e.target.value));
                }}
                className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-sm font-mono"
                required
              />
            </div>
            <span className="mt-1 block text-[10px] text-muted-foreground">
              Se usa en el enlace público. Solo minúsculas, números y guiones. Ejemplo:{" "}
              <code>videomapping-centro</code>.
            </span>
          </label>
          <label className="block text-xs font-medium">
            Descripción (opcional)
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 min-h-[70px] w-full rounded-md border border-border bg-background px-2 py-1.5 text-sm"
            />
          </label>
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-accent"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-95 disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden />
              ) : (
                <Plus className="size-3.5" aria-hidden />
              )}
              Crear y abrir editor
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function normalizePageKey(key: string | null | undefined): string | null {
  const clean = key?.trim().toLowerCase();
  return clean || null;
}

/* --------------------------------------------------------------------- */

function PageVisualEditor({
  pageDef,
  onExit,
  advanced = false,
}: {
  pageDef: SitePage;
  onExit: () => void;
  advanced?: boolean;
}) {
  const list = useServerFn(listCompositions);
  const get = useServerFn(getComposition);
  const create = useServerFn(createComposition);
  const save = useServerFn(saveCompositionDraft);
  const publish = useServerFn(publishComposition);
  const unpublish = useServerFn(unpublishComposition);
  const schedulePublish = useServerFn(schedulePublishComposition);
  const cancelSchedule = useServerFn(cancelScheduledPublish);
  const fetchPublishedTree = useServerFn(getPublishedTree);
  const listRevs = useServerFn(listCompositionRevisions);
  const createRevision = useServerFn(createCompositionRevision);
  const restore = useServerFn(restoreCompositionRevision);
  const issuePreview = useServerFn(issueCompositionPreviewLink);
  const setWorkflow = useServerFn(setCompositionWorkflowState);
  const resolveHomeReal = useServerFn(resolveHomePremiumRealContent);
  const queryClient = useQueryClient();
  const { roles, user } = useAuth();
  const workspace = useWorkspace();
  const editorialSurface = resolveEditorialSurface(pageDef.page_type);
  const editorialActor = resolveEditorialActor(roles);
  const canPublish = roles.includes("admin") || roles.includes("super_admin");
  const isAdmin = canPublish;
  const canForceLock = canPublish;
  const [workflowBusy, setWorkflowBusy] = useState(false);
  // US-03 · Conteo de comentarios abiertos por bloque (para badge en overlay).
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>({});
  const { data: homeRealContent } = useQuery({
    queryKey: ["home-premium-real-content"],
    queryFn: () => resolveHomeReal(),
    staleTime: 60_000,
    enabled: pageDef.page_type === "home",
  });

  /**
   * Reconciliación explícita del conflicto de borrador: trae la versión
   * vigente del servidor y la adopta como base de edición. No publica, no
   * sobrescribe el servidor y no toca la página publicada.
   */
  const reloadDraftFromServer = async () => {
    if (!page) return;
    setReloadingDraft(true);
    try {
      const refreshed = (await get({ data: { id: page.id } })) as CompositionDetail | null;
      if (refreshed) {
        draftHashRef.current = refreshed.draft_hash;
        setPage(refreshed);
        skipNextAutoSave.current = true;
        savedSignatureRef.current = canonicalizeClient(refreshed.current_draft);
        setTree(refreshed.current_draft);
        resetHistory();
        setDraftConflict(false);
        setSaveStatus("idle");
        setMessage("Borrador actualizado con la versión del servidor.");
      }
    } catch (e) {
      setMessage(`No se pudo recargar el borrador: ${friendlyError(e)}`);
    } finally {
      setReloadingDraft(false);
    }
  };

  const changeWorkflow = async (next: "draft" | "in_review" | "approved") => {
    if (!page) return;
    setWorkflowBusy(true);
    try {
      // La máquina oficial no permite draft → approved directo
      // (draft → in_review → approved). Cuando un administrador aprueba desde
      // borrador, se ejecutan ambas transiciones válidas en orden, sin
      // saltarse la máquina ni su auditoría.
      if (next === "approved" && page.workflow_state === "draft") {
        await setWorkflow({ data: { id: page.id, next_state: "in_review" } });
      }
      const res = await setWorkflow({ data: { id: page.id, next_state: next } });
      setPage((p) =>
        p
          ? {
              ...p,
              workflow_state: res.workflow_state as CompositionDetail["workflow_state"],
              workflow_updated_at: new Date().toISOString(),
            }
          : p,
      );
      const labels: Record<string, string> = {
        draft: "Borrador",
        in_review: "En revisión",
        approved: "Aprobado",
      };
      toast.success(`Estado actualizado: ${labels[res.workflow_state] ?? res.workflow_state}`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg.includes("forbidden_approve")) {
        toast.error("Sólo un administrador puede aprobar la página.");
      } else {
        toast.error(`No se pudo actualizar el estado: ${msg}`);
      }
    } finally {
      setWorkflowBusy(false);
    }
  };

  const [page, setPage] = useState<CompositionDetail | null>(null);
  const [tree, setTree] = useState<CompositionTree | null>(null);
  /** Composición ya cargada en este montaje; evita recargas que pisan la edición. */
  const loadedCompositionKeyRef = useRef<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [publishing, setPublishing] = useState(false);
  const [unpublishing, setUnpublishing] = useState(false);
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleValue, setScheduleValue] = useState<string>("");
  const [scheduling, setScheduling] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  // Conflicto de borrador: el servidor tiene una versión más nueva. No se
  // sobrescribe nada de forma silenciosa; el editor decide recargar.
  const [draftConflict, setDraftConflict] = useState(false);
  const [reloadingDraft, setReloadingDraft] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showLibrary, setShowLibrary] = useState(false);
  /** Posición donde se insertará el elemento elegido en la biblioteca. */
  const [insertAt, setInsertAt] = useState<number | null>(null);
  const openLibrary = (atIndex?: number) => {
    setInsertAt(typeof atIndex === "number" ? atIndex : null);
    setShowLibrary(true);
  };
  const [showVersions, setShowVersions] = useState(false);
  const [restoringPublished, setRestoringPublished] = useState(false);
  const [versions, setVersions] = useState<CompositionRevisionSummary[]>([]);
  const [previewMode, setPreviewMode] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [shareLink, setShareLink] = useState<{ url: string; expires_at: string } | null>(null);
  const [showTour, setShowTour] = useState(false);
  // El panel de estructura ya no ocupa una columna fija: se abre como capa
  // superpuesta bajo demanda para que el lienzo use todo el ancho disponible.
  const [structureCollapsed, setStructureCollapsed] = useState(true);
  // Sección interna activa dentro de una plantilla compuesta.
  const [subSectionKey, setSubSectionKey] = useState<string | null>(null);
  const [focusMode, setFocusMode] = useState(false);
  const focusModeRef = useRef(false);
  const previousSidebarRef = useRef(workspace.sidebar);
  const currentSidebarRef = useRef(workspace.sidebar);
  const setSidebarRef = useRef(workspace.setSidebar);
  currentSidebarRef.current = workspace.sidebar;
  setSidebarRef.current = workspace.setSidebar;

  // En tablet el menú general del CMS deja menos de la mitad de la pantalla
  // para el lienzo. El Studio toma temporalmente todo el ancho disponible y
  // restaura exactamente el estado anterior al salir o volver a escritorio.
  useEffect(() => {
    const media = window.matchMedia("(max-width: 1279px)");
    let hiddenByStudio = false;
    let sidebarBeforeStudio = currentSidebarRef.current;
    const syncWorkspaceSidebar = () => {
      if (media.matches) {
        if (!hiddenByStudio) sidebarBeforeStudio = currentSidebarRef.current;
        hiddenByStudio = true;
        setSidebarRef.current("hidden");
      } else if (hiddenByStudio && !focusModeRef.current) {
        hiddenByStudio = false;
        setSidebarRef.current(sidebarBeforeStudio);
      }
    };
    syncWorkspaceSidebar();
    media.addEventListener("change", syncWorkspaceSidebar);
    return () => {
      media.removeEventListener("change", syncWorkspaceSidebar);
      if (hiddenByStudio && !focusModeRef.current) setSidebarRef.current(sidebarBeforeStudio);
    };
  }, []);

  const toggleFocusMode = useCallback(() => {
    const next = !focusMode;
    focusModeRef.current = next;
    if (next) {
      previousSidebarRef.current = workspace.sidebar;
      workspace.setSidebar("hidden");
      setStructureCollapsed(true);
    } else {
      workspace.setSidebar(previousSidebarRef.current);
    }
    setFocusMode(next);
  }, [focusMode, workspace]);

  useEffect(() => {
    return () => {
      if (focusModeRef.current) setSidebarRef.current(previousSidebarRef.current);
    };
  }, []);
  // US-R3 · Sub-ola 2.2b — Preview data para plantillas dinámicas.
  // Se resuelve por `page_type`/`slug` desde el Preview Registry. Cuando
  // no aplica (Home, landings estáticos), `previewProvider` es null y ni
  // la barra ni el Provider se pintan — cero impacto en flujo existente.
  const previewProvider = useMemo(
    () => getPreviewProvider(pageDef.page_type, pageDef.slug),
    [pageDef.page_type, pageDef.slug],
  );
  const [previewData, setPreviewData] = useState<unknown>(null);
  const handlePreviewDataChange = useCallback((data: unknown) => {
    setPreviewData(data);
  }, []);
  /** US-01 · Soft lock por página. */
  const lock = useEditingLock(page?.id ?? null);
  const [, forceLockTick] = useState(0);
  useEffect(() => {
    if (!lock.blockedBy) return;
    const t = window.setInterval(() => forceLockTick((n) => n + 1), 15_000);
    return () => window.clearInterval(t);
  }, [lock.blockedBy]);
  /** US-C · Diff resumen antes de publicar. */
  const [publishDiff, setPublishDiff] = useState<{
    open: boolean;
    loading: boolean;
    changes: SectionChange[];
    error: string | null;
  }>({ open: false, loading: false, changes: [], error: null });
  /**
   * Hash canónico del `tree` en edición para comparar contra
   * `page.published_hash` (calculado en el servidor sobre el snapshot de
   * la revisión activa). Alimenta el badge "Cambios sin publicar".
   */
  const [draftHash, setDraftHash] = useState<string | null>(null);
  useEffect(() => {
    if (!tree) {
      setDraftHash(null);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const hex = await hashTreeClient(tree);
        if (!cancelled) setDraftHash(hex);
      } catch {
        if (!cancelled) setDraftHash(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tree]);
  const publishState: "never" | "dirty" | "clean" = !page?.published_hash
    ? "never"
    : draftHash && draftHash === page.published_hash
      ? "clean"
      : "dirty";
  useEffect(() => {
    if (!hasSeenOnboarding()) {
      const t = window.setTimeout(() => setShowTour(true), 500);
      return () => window.clearTimeout(t);
    }
  }, []);
  const skipNextAutoSave = useRef(false);
  /**
   * Firma canónica (misma función que el cliente usa siempre) del último
   * árbol persistido: cargado del servidor o guardado con éxito.
   */
  const savedSignatureRef = useRef<string | null>(null);

  /**
   * Historial visual (US-14). Guardamos snapshots del árbol en `pastRef`
   * al aplicar cada mutación desde `commitTree`. `undo` / `redo` restauran
   * sin disparar `commitTree` de nuevo (marcan `skipHistory`). El
   * autoguardado sigue tal cual — cuando se restaura una versión, el
   * `setTree` normal se dispara y persiste el estado al backend.
   */
  const pastRef = useRef<CompositionTree[]>([]);
  const futureRef = useRef<CompositionTree[]>([]);
  const HISTORY_LIMIT = 50;
  const [historyTick, setHistoryTick] = useState(0);
  const bumpHistory = () => setHistoryTick((n) => (n + 1) % 1_000_000);
  const resetHistory = () => {
    pastRef.current = [];
    futureRef.current = [];
    bumpHistory();
  };
  const commitTree = (next: CompositionTree) => {
    if (tree) {
      pastRef.current.push(tree);
      if (pastRef.current.length > HISTORY_LIMIT) pastRef.current.shift();
      futureRef.current = [];
      bumpHistory();
    }
    setTree(next);
  };
  const canUndo = pastRef.current.length > 0;
  const canRedo = futureRef.current.length > 0;
  const undo = () => {
    if (!tree || pastRef.current.length === 0) return;
    const prev = pastRef.current.pop()!;
    futureRef.current.push(tree);
    bumpHistory();
    setTree(prev);
  };
  const redo = () => {
    if (!tree || futureRef.current.length === 0) return;
    const next = futureRef.current.pop()!;
    pastRef.current.push(tree);
    bumpHistory();
    setTree(next);
  };
  /**
   * Viewport del canvas (mobile-first, coherente con la doctrina del
   * proyecto: el turismo consume mayormente en celular). Persistido
   * por usuario en localStorage.
   */
  const [deviceViewport, setDeviceViewport] = useState<DeviceViewport>(() => {
    if (typeof window === "undefined") return "mobile";
    const stored = window.localStorage.getItem("eb.canvas.device");
    return isDeviceViewport(stored) ? stored : "mobile";
  });
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("eb.canvas.device", deviceViewport);
  }, [deviceViewport]);

  useEffect(() => {
    // Una recarga del efecto (por re-render o cambio de identidad de funciones)
    // jamás debe sustituir el árbol en edición: sólo cargamos una vez por
    // composición. Cambiar de página sí vuelve a cargar.
    const loadKey = `${pageDef.compositionId ?? ""}|${pageDef.slug}|${pageDef.page_type}`;
    if (loadedCompositionKeyRef.current === loadKey) return;
    loadedCompositionKeyRef.current = loadKey;
    let cancelled = false;
    let settled = false;
    void (async () => {
      try {
        let detail: CompositionDetail | null = null;
        // Preferir carga por ID real (viene del Panel de Páginas). Esto
        // evita el bug donde un lookup por slug/page_type no encontraba
        // la composición y creaba una nueva vacía (sólo header/footer).
        if (pageDef.compositionId) {
          detail = (await get({ data: { id: pageDef.compositionId } })) as CompositionDetail | null;
        }
        if (!detail) {
          const all = await list();
          const existing = pickCompositionBySlug(all, pageDef.slug, pageDef.page_type);
          if (existing) {
            detail = (await get({ data: { id: existing.id } })) as CompositionDetail | null;
          } else {
            const { id } = await create({
              data: {
                slug: pageDef.slug,
                title: pageDef.title,
                page_type: pageDef.page_type,
                description: pageDef.description,
              },
            });
            detail = (await get({ data: { id } })) as CompositionDetail | null;
          }
        }
        if (cancelled) return;
        if (!detail) {
          // Sin autoridad no hay editor: fail-closed visible en vez de spinner.
          setLoadError("No se encontró la composición de esta página.");
          return;
        }
        settled = true;
        draftHashRef.current = detail.draft_hash;
        setPage(detail);
        skipNextAutoSave.current = true;
        savedSignatureRef.current = canonicalizeClient(detail.current_draft);
        setTree(detail.current_draft);
        resetHistory();
      } catch (e) {
        if (!cancelled) setLoadError((e as Error).message);
      } finally {
        // Si el efecto se desmontó o falló antes de aplicar el borrador, la
        // clave debe liberarse para que el siguiente montaje vuelva a cargar
        // (de lo contrario el editor se queda en "Preparando el editor…").
        if (!settled && loadedCompositionKeyRef.current === loadKey) {
          loadedCompositionKeyRef.current = null;
        }
      }
    })();
    return () => {
      cancelled = true;
      if (!settled && loadedCompositionKeyRef.current === loadKey) {
        loadedCompositionKeyRef.current = null;
      }
    };

  }, [
    list,
    get,
    create,
    pageDef.compositionId,
    pageDef.slug,
    pageDef.page_type,
    pageDef.title,
    pageDef.description,
  ]);

  const saveTimer = useRef<number | null>(null);
  /**
   * Huella vigente del borrador en el servidor. Se mantiene en ref para que
   * guardados encadenados usen siempre la última firma devuelta y no la del
   * render anterior (causa real del falso `draft_conflict`).
   */
  const draftHashRef = useRef<string | null>(null);
  const draftHashPageIdRef = useRef<string | null>(null);
  const draftVersionRef = useRef(-1);
  const saveChainRef = useRef<Promise<unknown>>(Promise.resolve());
  const pendingSaveRef = useRef<{
    pageId: string;
    tree: CompositionTree;
    signature: string;
  } | null>(null);
  const saveDrainActiveRef = useRef(false);
  useEffect(() => {
    // Sólo una huella emitida por el servidor es un token de concurrencia.
    // `draftHash` corresponde al árbol local (posiblemente aún sin guardar) y
    // nunca debe sustituir la base esperada por el servidor.
    if (!page) {
      draftHashPageIdRef.current = null;
      draftVersionRef.current = -1;
      draftHashRef.current = null;
      return;
    }
    // Una respuesta anterior (por ejemplo, un refresh iniciado antes del
    // autoguardado) nunca puede rebajar el token de concurrencia ya confirmado.
    if (
      draftHashPageIdRef.current !== page.id ||
      page.draft_version >= draftVersionRef.current
    ) {
      draftHashPageIdRef.current = page.id;
      draftVersionRef.current = page.draft_version;
      draftHashRef.current = page?.draft_hash ?? null;
    }
  }, [page]);

  useEffect(() => {
    if (!page || !tree) return;
    if (skipNextAutoSave.current) {
      skipNextAutoSave.current = false;
      setSaveStatus("idle");
      return;
    }
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    setSaveStatus("saving");
    saveTimer.current = window.setTimeout(() => {
      const signature = canonicalizeClient(tree);
      // Latest-wins: mientras un guardado está en vuelo conservamos sólo el árbol
      // más reciente. Así una edición rápida no genera una cola de escrituras que
      // compiten por el mismo bloqueo de la composición.
      pendingSaveRef.current = { pageId: page.id, tree, signature };
      if (saveDrainActiveRef.current) return;
      saveDrainActiveRef.current = true;


      const drainPendingSaves = async () => {
        try {
          while (pendingSaveRef.current) {
            const pending = pendingSaveRef.current;
            pendingSaveRef.current = null;
            try {
              const res = await save({
                data: {
                  id: pending.pageId,
                  tree: pending.tree,
                  expected_hash: draftHashRef.current ?? "",
                },
              });
              draftHashRef.current = res.draft_hash;
              draftHashPageIdRef.current = pending.pageId;
              draftVersionRef.current = res.draft_version;
              setPage((current) =>
                current?.id === pending.pageId
                  ? { ...current, draft_hash: res.draft_hash, draft_version: res.draft_version }
                  : current,
              );
              savedSignatureRef.current = pending.signature;
              setSaveStatus(pendingSaveRef.current ? "saving" : "saved");
            } catch (e) {
              setSaveStatus("error");
              const msg = e instanceof Error ? e.message : String(e);
              if (msg.includes("draft_busy")) {
                // Otra petición está terminando el mismo borrador. Conservamos
                // cualquier cambio más nuevo y reintentamos sin bloquear la UI.
                pendingSaveRef.current ??= pending;
                setSaveStatus("saving");
                await new Promise((resolve) => window.setTimeout(resolve, 700));
                continue;
              }
              if (msg.includes("draft_conflict")) {
                setDraftConflict(true);
                setMessage(
                  "Conflicto de edición: el borrador cambió en el servidor. Recarga el borrador para seguir trabajando.",
                );
              }
              break;
            }
          }
        } finally {
          saveDrainActiveRef.current = false;
        }
      };

      saveChainRef.current = saveChainRef.current
        .catch(() => undefined)
        .then(drainPendingSaves);
    }, 900);
    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tree]);

  const selectedNode = useMemo(
    () =>
      tree && selectedId ? (tree.root.children.find((n) => n.id === selectedId) ?? null) : null,
    [tree, selectedId],
  );
  const selectedChrome: ChromeArea | "seo" | null =
    selectedId === HEADER_CHROME_ID
      ? "header"
      : selectedId === FOOTER_CHROME_ID
        ? "footer"
        : selectedId === SEO_CHROME_ID
          ? "seo"
          : null;
  const selectedContract = useMemo(() => {
    if (selectedChrome === "header") return headerChromeContract;
    if (selectedChrome === "footer") return footerChromeContract;
    if (selectedChrome === "seo") return seoChromeContract;
    const contract = selectedNode ? (getBlock(selectedNode.type) ?? null) : null;
    if (contract && selectedNode?.type === "vmx.listing.premium-g5" && selectedNode.config["family"] === "experiencias") {
      return { ...contract, display_name: "Portada del catálogo de experiencias", schema: Object.fromEntries(
        Object.entries(contract.schema).filter(([field]) => field === "hero_media_url" || field === "hero_media_alt"),
      ) };
    }
    return contract;
  }, [selectedChrome, selectedNode]);
  const selectedConfig = useMemo(() => {
    if (!tree) return null;
    if (selectedChrome === "header" || selectedChrome === "footer")
      return getChromeConfig(tree, selectedChrome);
    if (selectedChrome === "seo") return getSeoConfig(tree);
    return selectedNode?.config as Record<string, unknown> | null;
  }, [selectedChrome, selectedNode, tree]);

  /**
   * Plantillas compuestas: sus secciones internas se tratan como secciones de
   * trabajo reales (registro `composite-sections`). Las plantillas con varias
   * secciones siguen funcionando exactamente igual.
   */
  const compositeEntry = useMemo(
    () => (selectedNode ? getCompositeSections(selectedNode.type) : null),
    [selectedNode],
  );
  const compositeSections = useMemo(
    () => (compositeEntry ? orderedCompositeSections(compositeEntry, selectedConfig) : []),
    [compositeEntry, selectedConfig],
  );
  const activeSection: CompositeSectionDef | null =
    compositeSections.find((s) => s.key === subSectionKey) ?? compositeSections[0] ?? null;
  /**
   * Puente editable del corpus real: cada carril del Home muestra en el
   * inspector las tarjetas publicadas y permite ajustar texto, imagen y
   * enlace sin crear contenido ni sustituir el catálogo del CMS.
   */
  const sectionRails: HomeEditableRail[] = useMemo(() => {
    if (selectedNode?.type !== "vmx.home.premium-g4") return [];
    switch (activeSection?.key) {
      case "destinos":
        return ["destinos"];
      case "rutas":
        return ["rutas"];
      case "experiencias":
        return ["experiencias"];
      case "servicios":
        return ["stays", "food"];
      case "eventos":
        return ["eventos"];
      default:
        return [];
    }
  }, [activeSection?.key, selectedNode?.type]);

  const inspectorConfig = useMemo(() => {
    if (!selectedConfig || sectionRails.length === 0) return selectedConfig;
    const next = { ...selectedConfig };
    for (const rail of sectionRails) {
      const key = HOME_RAIL_CONFIG_KEY[rail];
      next[key] = buildHomeRailEditorRows(rail, homeRealContent, selectedConfig[key]);
    }
    return next;
  }, [homeRealContent, sectionRails, selectedConfig]);

  const updateInspectorConfig = (next: Record<string, unknown>) => {
    if (!selectedConfig || sectionRails.length === 0) {
      updateSelectedConfig(next);
      return;
    }
    const compacted = { ...next };
    for (const rail of sectionRails) {
      const key = HOME_RAIL_CONFIG_KEY[rail];
      compacted[key] = compactHomeRailEditorOverrides(rail, homeRealContent, next[key]);
    }
    updateSelectedConfig(compacted);
  };

  /**
   * Reordenar tarjetas arrastrándolas dentro de la propia sección del lienzo.
   * Usa exactamente el mismo puente editable que el inspector: sólo cambia el
   * orden y se guardan diferencias explícitas sobre el corpus del CMS.
   */
  const RAIL_BY_SECTION: Record<string, HomeEditableRail> = {
    destinos: "destinos",
    rutas: "rutas",
    experiencias: "experiencias",
  };

  const reorderRailCard = (sectionKey: string, from: number, to: number) => {
    const rail = RAIL_BY_SECTION[sectionKey];
    const node = tree?.root.children.find((n) => n.id === compositeStructure?.nodeId);
    if (!rail || !node) return;
    const config = (node.config as Record<string, unknown> | null) ?? {};
    const key = HOME_RAIL_CONFIG_KEY[rail];
    const rows = buildHomeRailEditorRows(rail, homeRealContent, config[key]);
    if (!Array.isArray(rows) || from === to) return;
    if (from < 0 || to < 0 || from >= rows.length || to >= rows.length) return;
    const next = arrayMove(rows as unknown[], from, to);
    commitTree(
      updateNodeConfig(tree!, node.id, {
        ...config,
        [key]: compactHomeRailEditorOverrides(rail, homeRealContent, next),
      }),
    );
  };




  const selectUnit = (id: string, sub: string | null) => {
    setSelectedId(id);
    setSubSectionKey(sub);
  };

  /**
   * Navegación sección por sección: lista ordenada de secciones editables,
   * incluidas las secciones internas de las plantillas compuestas.
   */
  const sectionNav = useMemo(() => {
    const items: Array<{ id: string; sub: string | null; value: string; label: string }> = [];
    for (const n of tree?.root.children ?? []) {
      const entry = getCompositeSections(n.type);
      if (entry) {
        for (const section of orderedCompositeSections(
          entry,
          n.config as Record<string, unknown> | null,
        )) {
          items.push({
            id: n.id,
            sub: section.key,
            value: `${n.id}::${section.key}`,
            label: section.label,
          });
        }
      } else {
        items.push({
          id: n.id,
          sub: null,
          value: n.id,
          label: getBlock(n.type)?.display_name ?? n.type,
        });
      }
    }
    const current = selectedNode
      ? activeSection
        ? `${selectedNode.id}::${activeSection.key}`
        : selectedNode.id
      : "";
    const index = current ? items.findIndex((i) => i.value === current) : -1;
    return { items, index, current };
  }, [tree, selectedNode, activeSection]);

  const moveCompositeSection = (dir: -1 | 1) => {
    if (!compositeEntry?.orderKey || !activeSection || !selectedConfig) return;
    const keys = orderedCompositeSections(compositeEntry, selectedConfig)
      .filter((s) => s.reorderable)
      .map((s) => s.key);
    const i = keys.indexOf(activeSection.key);
    const target = keys[i + dir];
    if (i < 0 || !target) return;
    const order = nextCompositeOrder(compositeEntry, selectedConfig, activeSection.key, target);
    if (!order) return;
    updateSelectedConfig({ ...selectedConfig, [compositeEntry.orderKey]: order });
  };

  const toggleCompositeSection = () => {
    const key = activeSection?.visibilityKey;
    if (!key || !selectedConfig) return;
    updateSelectedConfig({ ...selectedConfig, [key]: selectedConfig[key] === false });
  };

  /**
   * Estructura de una plantilla publicada como un único bloque compuesto:
   * se listan sus secciones internas en lugar de "una sola sección".
   */
  const compositeStructure = useMemo(() => {
    const structureTree =
      pageDef.page_type === "home" && tree ? resolveHomePremiumAuthorityTree(tree) : tree;
    const children = structureTree?.root.children ?? [];
    if (children.length !== 1) return null;
    const node = children[0]!;
    const entry = getCompositeSections(node.type);
    if (!entry) return null;
    const config = (node.config ?? {}) as Record<string, unknown>;
    return {
      nodeId: node.id,
      orderKey: entry.orderKey,
      entry,
      config,
      sections: orderedCompositeSections(entry, config),
    };
  }, [pageDef.page_type, tree]);

  const onCompositeDragEnd = (e: DragEndEvent) => {
    if (!tree || !compositeStructure || !e.over || e.active.id === e.over.id) return;
    const { entry, config, nodeId, orderKey } = compositeStructure;
    if (!orderKey) return;
    const order = nextCompositeOrder(entry, config, String(e.active.id), String(e.over.id));
    if (!order) return;
    commitTree(updateNodeConfig(tree, nodeId, { ...config, [orderKey]: order }));
  };

  // Escape cierra el panel de edición desde cualquier punto del scroll.
  useEffect(() => {
    if (!selectedId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || target?.isContentEditable) return;
      setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId]);

  /**
   * 18.51 · Publicar/programar NUNCA guarda de forma implícita. Sólo se
   * invocan las RPC existentes cuando no hay cambios locales pendientes,
   * `workflow_state` es `approved` y `draft_hash` coincide exactamente
   * con `approved_snapshot_hash`.
   */
  const releaseBlocker = (): string | null => {
    if (!page || !tree) return "No hay composición cargada.";
    if (saveStatus === "saving")
      return "Hay cambios locales sin guardar. Espera a que termine el guardado.";
    if (saveStatus === "error") return "El último guardado falló. Resuélvelo antes de publicar.";
    // La firma del servidor (`draft_hash`) se calcula sobre el texto jsonb de
    // Postgres y no es comparable byte a byte con una firma calculada en el
    // navegador. Para decidir "hay cambios locales sin guardar" comparamos la
    // misma canonicalización a ambos lados: el árbol en pantalla contra el
    // último árbol efectivamente persistido en esta sesión.
    if (canonicalizeClient(tree) !== savedSignatureRef.current)
      return "Hay cambios locales sin guardar. Guarda antes de publicar o programar.";

    if (page.workflow_state !== "approved")
      return "La composición debe estar en estado aprobado antes de publicar o programar.";
    if (!page.approved_snapshot_hash || page.draft_hash !== page.approved_snapshot_hash)
      return "El borrador no coincide con el snapshot aprobado. Solicita una nueva aprobación.";
    return null;
  };

  const onPublish = async () => {
    if (!page || !tree) return;
    const blocker = releaseBlocker();
    if (blocker) {
      setMessage(`No se pudo publicar: ${blocker}`);
      return;
    }
    setPublishing(true);
    setMessage(null);
    try {
      await publish({ data: { id: page.id, notes: "Publicado desde Modo Visual" } });
      if (pageDef.page_type === "home") {
        await queryClient.invalidateQueries({ queryKey: ["eb", "published-home", "default"] });
      }
      await queryClient.invalidateQueries({ queryKey: ["eb", "published-by-slug", pageDef.slug] });
      setMessage(`Cambios publicados en ${pageDef.publicPath}.`);
      if (showVersions) void refreshVersions();
      // Refrescar `published_hash` para que el badge pase a "Todo publicado".
      try {
        const refreshed = (await get({ data: { id: page.id } })) as CompositionDetail | null;
        if (refreshed) {
          setPage(refreshed);
          // El servidor inyecta traducciones automáticas al guardar. Sin
          // resincronizar el árbol local, el hash del borrador queda
          // desalineado con `published_hash` y el badge se queda en
          // "Cambios sin publicar" aun después de publicar.
          if (refreshed.current_draft) {
            skipNextAutoSave.current = true;
            setTree(refreshed.current_draft);
          }
        }
      } catch {
        /* best-effort */
      }
    } catch (e) {
      setMessage(`No se pudo publicar: ${friendlyError(e)}`);
    } finally {
      setPublishing(false);
    }
  };

  /**
   * US-C · Abre el modal de diff resumen. Si la página nunca se ha
   * publicado saltamos el diff y publicamos directamente.
   */
  const openPublishDialog = async () => {
    if (!page || !tree) return;
    if (!page.published_hash) {
      void onPublish();
      return;
    }
    setPublishDiff({ open: true, loading: true, changes: [], error: null });
    try {
      const published = (await fetchPublishedTree({
        data: { id: page.id },
      })) as CompositionTree | null;
      const labelFor = (t: string) => getBlock(t)?.display_name ?? t;
      const changes = diffCompositions(published, tree, labelFor);
      setPublishDiff({ open: true, loading: false, changes, error: null });
    } catch (e) {
      setPublishDiff({
        open: true,
        loading: false,
        changes: [],
        error: (e as Error).message,
      });
    }
  };

  const confirmPublishFromDialog = async () => {
    setPublishDiff((s) => ({ ...s, open: false }));
    await onPublish();
  };

  /**
   * US-E · Despublicar la página desde el Studio. Invoca el RPC
   * `eb_unpublish_composition` (ya existente) y refresca el estado local
   * para que el badge pase a "Sin publicar" y el diff quede desactivado.
   */
  const onUnpublish = async () => {
    if (!page) return;
    setUnpublishing(true);
    setMessage(null);
    try {
      await unpublish({ data: { id: page.id, notes: "Despublicado desde Modo Visual" } });
      if (pageDef.page_type === "home") {
        await queryClient.invalidateQueries({ queryKey: ["eb", "published-home", "default"] });
      }
      await queryClient.invalidateQueries({ queryKey: ["eb", "published-by-slug", pageDef.slug] });
      setMessage(`Página despublicada. ${pageDef.publicPath} ya no está disponible al público.`);
      try {
        const refreshed = (await get({ data: { id: page.id } })) as CompositionDetail | null;
        if (refreshed) setPage(refreshed);
      } catch {
        /* best-effort */
      }
    } catch (e) {
      setMessage(`No se pudo despublicar: ${friendlyError(e)}`);
    } finally {
      setUnpublishing(false);
      setConfirmUnpublish(false);
    }
  };

  /**
   * US-D · Programar publicación. Guarda el borrador actual y agenda una
   * publicación futura vía RPC. Un job de sistema (cada 5 min) publica
   * automáticamente cuando llega la fecha.
   */
  const openScheduleDialog = () => {
    // Valor por defecto: dentro de 1 hora, redondeado a minutos, formato datetime-local
    const d = new Date(Date.now() + 60 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, "0");
    setScheduleValue(
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`,
    );
    setScheduleError(null);
    setScheduleOpen(true);
  };

  const onSchedule = async () => {
    if (!page || !tree) return;
    const scheduleBlocker = releaseBlocker();
    if (scheduleBlocker) {
      setScheduleError(scheduleBlocker);
      return;
    }
    setScheduling(true);
    setScheduleError(null);
    try {
      const when = new Date(scheduleValue);
      if (isNaN(when.getTime()) || when.getTime() <= Date.now()) {
        setScheduleError("Elige una fecha y hora en el futuro.");
        setScheduling(false);
        return;
      }
      await schedulePublish({
        data: {
          id: page.id,
          scheduled_at: when.toISOString(),
          notes: "Programado desde Modo Visual",
        },
      });
      setMessage(`Publicación programada para ${when.toLocaleString()}.`);
      setScheduleOpen(false);
      try {
        const refreshed = (await get({ data: { id: page.id } })) as CompositionDetail | null;
        if (refreshed) setPage(refreshed);
      } catch {
        /* best-effort */
      }
    } catch (e) {
      setScheduleError((e as Error).message);
    } finally {
      setScheduling(false);
    }
  };

  const onCancelSchedule = async () => {
    if (!page) return;
    setScheduling(true);
    try {
      await cancelSchedule({ data: { id: page.id, notes: "Cancelado desde Modo Visual" } });
      setMessage("Publicación programada cancelada.");
      const refreshed = (await get({ data: { id: page.id } })) as CompositionDetail | null;
      if (refreshed) setPage(refreshed);
    } catch (e) {
      setMessage(`No se pudo cancelar la programación: ${friendlyError(e)}`);
    } finally {
      setScheduling(false);
    }
  };

  const updateSelectedConfig = (nextConfig: Record<string, unknown>) => {
    if (!tree) return;
    if (selectedChrome === "header" || selectedChrome === "footer") {
      commitTree({
        ...tree,
        chrome: {
          ...(tree.chrome ?? {}),
          [selectedChrome]: nextConfig as CompositionJsonObject,
        },
      });
      return;
    }
    if (selectedChrome === "seo") {
      commitTree({
        ...tree,
        chrome: {
          ...(tree.chrome ?? {}),
          seo: nextConfig as CompositionJsonObject,
        },
      });
      return;
    }
    if (!selectedNode) return;
    if (
      !editorialSurface ||
      !editorialActor ||
      !canListEditorialBlock(selectedNode.type, editorialSurface, editorialActor)
    ) {
      toast.error("Este bloque histórico está protegido y no admite edición.");
      return;
    }
    commitTree(updateNodeConfig(tree, selectedNode.id, nextConfig));
  };

  const canMutateEditorialNode = (node: CompositionNode | undefined): node is CompositionNode => {
    const allowed = Boolean(
      node &&
      editorialSurface &&
      editorialActor &&
      canListEditorialBlock(node.type, editorialSurface, editorialActor),
    );
    if (!allowed) toast.error("Este bloque histórico está confinado y no puede modificarse.");
    return allowed;
  };

  const moveNode = (nodeId: string, dir: -1 | 1) => {
    if (!tree) return;
    const idx = tree.root.children.findIndex((n) => n.id === nodeId);
    if (idx < 0) return;
    if (!canMutateEditorialNode(tree.root.children[idx])) return;
    const to = Math.max(0, Math.min(tree.root.children.length - 1, idx + dir));
    if (to === idx) return;
    const next = [...tree.root.children];
    const [item] = next.splice(idx, 1);
    next.splice(to, 0, item);
    commitTree({ ...tree, root: { children: next } });
  };

  const duplicateNode = (nodeId: string) => {
    if (!tree) return;
    const src = tree.root.children.find((n) => n.id === nodeId);
    if (!canMutateEditorialNode(src)) return;
    const clone: CompositionNode = { ...src, id: newNodeId(), config: { ...src.config } };
    const idx = tree.root.children.findIndex((n) => n.id === nodeId);
    const next = [...tree.root.children];
    next.splice(idx + 1, 0, clone);
    commitTree({ ...tree, root: { children: next } });
    setSelectedId(clone.id);
  };

  const removeNodeById = (nodeId: string) => {
    if (!tree) return;
    const idx = tree.root.children.findIndex((n) => n.id === nodeId);
    if (idx < 0) return;
    const removed = tree.root.children[idx];
    if (!canMutateEditorialNode(removed)) return;
    const contract = getBlock(removed.type);
    const label = contract?.display_name ?? removed.type;
    const next = tree.root.children.filter((n) => n.id !== nodeId);
    const treeBefore = tree;
    commitTree({ ...tree, root: { children: next } });
    if (selectedId === nodeId) setSelectedId(null);
    // Undo (10 s): restaura el árbol previo — funciona también con hijos
    // anidados en un futuro porque restauramos el snapshot completo.
    toast.success(`Sección "${label}" eliminada`, {
      duration: 10000,
      action: {
        label: "Deshacer",
        onClick: () => {
          commitTree(treeBefore);
          setSelectedId(removed.id);
        },
      },
    });
  };

  const toggleHiddenNode = (nodeId: string) => {
    if (!tree) return;
    if (!canMutateEditorialNode(tree.root.children.find((node) => node.id === nodeId))) return;
    let becameHidden = false;
    let label = "";
    const nextChildren = tree.root.children.map((n) => {
      if (n.id !== nodeId) return n;
      becameHidden = !n.hidden;
      label = getBlock(n.type)?.display_name ?? n.type;
      return { ...n, hidden: !n.hidden };
    });
    commitTree({ ...tree, root: { children: nextChildren } });
    toast(becameHidden ? `"${label}" oculto en el sitio publicado` : `"${label}" visible`, {
      description: becameHidden
        ? "Sigue visible en el editor, pero no aparece en el sitio."
        : undefined,
    });
  };

  const insertBlock = (type: string, atIndex?: number) => {
    if (!tree) return;
    const contract = getBlock(type);
    if (!contract) return;
    const config: Record<string, unknown> = {};
    for (const [k, def] of Object.entries(contract.schema)) {
      if (def.default !== undefined) config[k] = def.default;
    }
    const node: CompositionNode = {
      id: newNodeId(),
      type: contract.type,
      version: contract.version,
      config,
    };
    const next = [...tree.root.children];
    const idx = atIndex ?? next.length;
    next.splice(idx, 0, node);
    commitTree({ ...tree, root: { children: next } });
    setSelectedId(node.id);
    setShowLibrary(false);
  };

  const insertReusable = (entry: ReusableBlock) => {
    if (!tree) return;
    if (
      !editorialSurface ||
      !editorialActor ||
      !canListEditorialBlock(entry.type, editorialSurface, editorialActor)
    ) {
      toast.error("El bloque reutilizable no está autorizado para esta superficie.");
      return;
    }
    const node: CompositionNode = {
      id: newNodeId(),
      type: entry.type,
      version: entry.version,
      config: JSON.parse(JSON.stringify(entry.config)) as CompositionNode["config"],
    };
    const next = [...tree.root.children, node];
    commitTree({ ...tree, root: { children: next } });
    setSelectedId(node.id);
    setShowLibrary(false);
  };

  const refreshVersions = async () => {
    if (!page) return;
    const revs = await listRevs({ data: { id: page.id } });
    setVersions(revs);
  };
  const openVersions = async () => {
    setShowVersions(true);
    await refreshVersions();
  };
  const doRollback = async (rev: CompositionRevisionSummary) => {
    if (!page) return;
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        `Restaurar la versión #${rev.revision_number} como borrador actual?\n\n` +
          "Tu borrador actual se reemplazará por esta versión. El historial no se elimina: " +
          "cuando publiques se creará una nueva versión.",
      )
    )
      return;
    // Una restauración no puede competir con un autoguardado pendiente. Se
    // incorpora a la misma cola y toma la huella vigente al comenzar.
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    const restoreTask = saveChainRef.current.catch(() => undefined).then(() =>
      restore({
        data: {
          id: page.id,
          revision_id: rev.id,
          expected_hash: draftHashRef.current ?? "",
        },
      }),
    );
    saveChainRef.current = restoreTask;
    const restored = await restoreTask;
    draftHashRef.current = restored.draft_hash;
    draftHashPageIdRef.current = page.id;
    draftVersionRef.current = restored.draft_version;
    const detail = (await get({ data: { id: page.id } })) as CompositionDetail | null;
    if (detail) {
      skipNextAutoSave.current = true;
      setPage(detail);
      setTree(detail.current_draft);
      resetHistory();
      setSelectedId(null);
      setMessage(
        `Versión #${rev.revision_number} restaurada como borrador. Publica para hacerla la versión activa.`,
      );
      void refreshVersions();
    }
  };

  const restorePublishedAsDraft = async () => {
    if (!page || pageDef.page_type !== "home" || !page.active_revision_id) return;
    const activeRevisionId = page.active_revision_id;
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        "¿Usar la Home publicada como nuevo borrador editable?\n\n" +
          "Guardaremos primero el borrador actual en Versiones. El sitio público no cambiará hasta que vuelvas a publicar.",
      )
    )
      return;
    setRestoringPublished(true);
    setMessage(null);
    try {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
      const restoreTask = saveChainRef.current.catch(() => undefined).then(async () => {
        await createRevision({
          data: { id: page.id, notes: "Respaldo automático antes de recuperar la Home publicada" },
        });
        return restore({
          data: {
            id: page.id,
            revision_id: activeRevisionId,
            expected_hash: draftHashRef.current ?? "",
          },
        });
      });
      saveChainRef.current = restoreTask;
      const restored = await restoreTask;
      draftHashRef.current = restored.draft_hash;
      draftHashPageIdRef.current = page.id;
      draftVersionRef.current = restored.draft_version;
      const detail = (await get({ data: { id: page.id } })) as CompositionDetail | null;
      if (detail) {
        skipNextAutoSave.current = true;
        savedSignatureRef.current = canonicalizeClient(detail.current_draft);
        setPage(detail);
        setTree(detail.current_draft);
        resetHistory();
        setSelectedId(null);
        setMessage(
          "La Home publicada ya es el borrador editable. El borrador anterior quedó respaldado en Versiones.",
        );
        void refreshVersions();
      }
    } catch (e) {
      setMessage(`No se pudo recuperar la Home publicada: ${friendlyError(e)}`);
    } finally {
      setRestoringPublished(false);
    }
  };

  const sensors = useSensors(
    // dnd-kit no admite PointerSensor y TouchSensor a la vez: en Safari/iOS
    // ambos compiten por el mismo gesto y el arrastre se vuelve intermitente.
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),

    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const onDragEnd = (e: DragEndEvent) => {
    if (!tree || !e.over || e.active.id === e.over.id) return;
    const oldIdx = tree.root.children.findIndex((n) => n.id === e.active.id);
    const newIdx = tree.root.children.findIndex((n) => n.id === e.over!.id);
    if (oldIdx < 0 || newIdx < 0) return;
    if (!canMutateEditorialNode(tree.root.children[oldIdx])) return;
    const next = arrayMove(tree.root.children, oldIdx, newIdx);
    commitTree({ ...tree, root: { children: next } });
  };

  const shareDraftPreview = async () => {
    if (!page || sharing) return;
    setSharing(true);
    try {
      const { token, expires_at, snapshot_hash } = await issuePreview({
        data: { composition_id: page.id, ttl_minutes: 60 * 24 },
      });
      const url = `${window.location.origin}/preview/composition/${token}`;
      setShareLink({ url, expires_at });
      setMessage(`Enlace de vista previa generado para el snapshot ${snapshot_hash.slice(0, 12)}…`);
      try {
        await navigator.clipboard.writeText(url);
        setMessage(`Enlace de vista previa copiado. Snapshot ${snapshot_hash.slice(0, 12)}…`);
      } catch {
        setMessage("Enlace de vista previa generado.");
      }
    } catch (e) {
      setMessage(`No se pudo generar el enlace: ${friendlyError(e)}`);
    } finally {
      setSharing(false);
    }
  };

  // Atajos de teclado: Cmd/Ctrl+Z para deshacer, Cmd/Ctrl+Shift+Z (o Ctrl+Y)
  // para rehacer. Se ignora cuando el foco está en un input, textarea o
  // elemento editable para no romper el undo nativo de los campos.
  useEffect(() => {
    const isEditable = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
      if (el.isContentEditable) return true;
      return false;
    };
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      if (isEditable(e.target)) return;
      const key = e.key.toLowerCase();
      if (key === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((key === "z" && e.shiftKey) || key === "y") {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tree]);

  // G7-C · Altura acotada real del editor: el shell del Studio se mide contra
  // el viewport de layout. `getBoundingClientRect().top` ya está expresado en
  // coordenadas de viewport; sumarle `window.scrollY` acortaba el editor al
  // desplazarse dentro del Workspace y hacía que Safari pareciera atorarse.
  const shellRef = useRef<HTMLDivElement | null>(null);
  const [shellHeight, setShellHeight] = useState<number | null>(null);
  useEffect(() => {
    const measure = () => {
      const el = shellRef.current;
      if (!el) return;
      const top = Math.max(0, el.getBoundingClientRect().top);
      const viewportHeight = document.documentElement.clientHeight;
      const height = Math.max(360, Math.round(viewportHeight - top));
      setShellHeight((current) =>
        current === null || Math.abs(current - height) > 1 ? height : current,
      );
    };
    measure();
    // No se observa el propio shell: su altura es la que este efecto escribe y
    // observarla provoca un bucle de medición (parpadeo/vibración del editor).
    window.addEventListener("resize", measure);
    window.addEventListener("orientationchange", measure);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("orientationchange", measure);
    };
  }, [page, tree]);

  if (loadError)
    return (
      <FullScreenState title="No se pudo abrir el editor" detail={loadError} onExit={onExit} />
    );
  if (!page || !tree)
    return (
      <FullScreenState
        title="Preparando el editor…"
        detail={`Cargando ${pageDef.title}.`}
        spinner
        onExit={onExit}
      />
    );

  return (
    <div
      ref={shellRef}
      data-eb-studio-shell=""
      style={shellHeight ? { height: shellHeight } : undefined}
      className={`flex h-[100svh] min-h-0 flex-col overflow-hidden bg-background lg:h-[100dvh] ${focusMode ? "fixed inset-0 z-[70]" : ""}`}
    >
      <div className="sticky top-0 z-40 flex shrink-0 flex-nowrap items-center gap-3 overflow-x-auto border-b border-border bg-background/95 px-4 py-2 backdrop-blur [-webkit-overflow-scrolling:touch]">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
          aria-label="Volver al listado de páginas"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Páginas
        </button>
        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Editando
          </p>
          <h1 className="truncate text-sm font-semibold">{pageDef.title}</h1>
          <p className="truncate text-[10px] text-muted-foreground">{pageDef.publicPath}</p>
        </div>
        <div className="ml-auto flex shrink-0 flex-nowrap items-center gap-2">
          {!previewMode ? (
            <button
              type="button"
              onClick={() => setStructureCollapsed((current) => !current)}
              title={structureCollapsed ? "Mostrar estructura" : "Ocultar estructura"}
              aria-label={structureCollapsed ? "Mostrar estructura" : "Ocultar estructura"}
              aria-pressed={structureCollapsed}
              className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-background text-foreground hover:bg-accent"
            >
              {structureCollapsed ? (
                <PanelLeftOpen className="size-3.5" aria-hidden />
              ) : (
                <PanelLeftClose className="size-3.5" aria-hidden />
              )}
            </button>
          ) : null}
          <button
            type="button"
            onClick={toggleFocusMode}
            title={focusMode ? "Salir del área amplia" : "Ampliar área de trabajo"}
            aria-label={focusMode ? "Salir del área amplia" : "Ampliar área de trabajo"}
            aria-pressed={focusMode}
            className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-background text-foreground hover:bg-accent"
          >
            {focusMode ? (
              <Minimize2 className="size-3.5" aria-hidden />
            ) : (
              <Maximize2 className="size-3.5" aria-hidden />
            )}
          </button>
          <SaveIndicator status={saveStatus} />
          <div
            className="inline-flex items-center gap-0.5 rounded-md border border-border bg-background p-0.5"
            role="group"
            aria-label="Historial"
          >
            <button
              type="button"
              onClick={undo}
              disabled={!canUndo}
              title="Deshacer (⌘Z / Ctrl+Z)"
              aria-label="Deshacer"
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-foreground hover:bg-accent disabled:opacity-40 disabled:hover:bg-transparent"
            >
              <Undo2 className="size-3.5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={!canRedo}
              title="Rehacer (⇧⌘Z / Ctrl+Y)"
              aria-label="Rehacer"
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-foreground hover:bg-accent disabled:opacity-40 disabled:hover:bg-transparent"
            >
              <Redo2 className="size-3.5" aria-hidden />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setSelectedId(HEADER_CHROME_ID)}
            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent"
          >
            Editar encabezado
          </button>
          <button
            type="button"
            onClick={() => setSelectedId(FOOTER_CHROME_ID)}
            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent"
          >
            Editar pie
          </button>
          <button
            type="button"
            onClick={() => setSelectedId(SEO_CHROME_ID)}
            className={`inline-flex items-center gap-1 rounded-md border px-3 py-1.5 text-xs font-semibold hover:bg-accent ${
              selectedId === SEO_CHROME_ID
                ? "border-primary bg-primary/10 text-primary"
                : "border-primary/40 bg-primary/5 text-primary"
            }`}
            title="Título, descripción, imagen social y buscadores"
          >
            <Search className="size-3.5" aria-hidden />
            SEO y compartir
          </button>
          <button
            type="button"
            onClick={() => setPreviewMode((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-accent ${previewMode ? "border-primary bg-primary/10 text-primary" : "border-border bg-background text-foreground"}`}
          >
            {previewMode ? "Salir de vista previa" : "Vista previa"}
          </button>
          <DeviceToggle value={deviceViewport} onChange={setDeviceViewport} />
          <button
            type="button"
            onClick={() => void openVersions()}
            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent"
          >
            <History className="size-3.5" aria-hidden />
            Versiones
          </button>
          {pageDef.page_type === "home" && publishState === "dirty" ? (
            <button
              type="button"
              onClick={() => void restorePublishedAsDraft()}
              disabled={restoringPublished || saveStatus === "saving"}
              title="Respalda el borrador actual y recupera como borrador la Home que hoy ve el público"
              className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent disabled:opacity-60"
            >
              {restoringPublished ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden />
              ) : (
                <RefreshCw className="size-3.5" aria-hidden />
              )}
              Usar versión publicada
            </button>
          ) : null}
          <PublishStateBadge state={publishState} publishedAt={page?.published_at ?? null} />
          {page ? (
            <WorkflowChip
              state={page.workflow_state ?? "draft"}
              busy={workflowBusy}
              canApprove={canPublish}
              onChange={changeWorkflow}
            />
          ) : null}
          <HelpButton onOpen={() => setShowTour(true)} />
          <a
            href={pageDef.publicPath}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent"
          >
            Ver en el sitio
            <ExternalLink className="size-3.5" aria-hidden />
          </a>
          <button
            type="button"
            onClick={() => void shareDraftPreview()}
            disabled={sharing}
            title="Genera un enlace temporal para compartir el borrador actual sin publicarlo"
            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent disabled:opacity-60"
          >
            {sharing ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
            ) : (
              <Share2 className="size-3.5" aria-hidden />
            )}
            Compartir vista previa
          </button>
          {canPublish ? (
            <button
              type="button"
              onClick={() => void openPublishDialog()}
              disabled={publishing}
              className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-95 disabled:opacity-60"
            >
              {publishing ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" aria-hidden />
                  Publicando…
                </>
              ) : (
                <>
                  <Check className="size-3.5" aria-hidden />
                  Publicar cambios
                </>
              )}
            </button>
          ) : (
            <span className="text-[11px] text-muted-foreground">
              Sólo administradores pueden publicar.
            </span>
          )}
          {canPublish ? (
            page?.scheduled_publish_at ? (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-900">
                <Clock className="size-3" aria-hidden />
                Programada · {new Date(page.scheduled_publish_at).toLocaleString()}
                <button
                  type="button"
                  onClick={() => void onCancelSchedule()}
                  disabled={scheduling}
                  className="ml-1 rounded px-1.5 py-0.5 text-[10px] font-semibold text-amber-900 underline-offset-2 hover:underline disabled:opacity-60"
                >
                  Cancelar
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={openScheduleDialog}
                disabled={publishing || scheduling}
                title="Publica esta página automáticamente en una fecha futura"
                className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent disabled:opacity-60"
              >
                <CalendarClock className="size-3.5" aria-hidden />
                Programar
              </button>
            )
          ) : null}
          {canPublish && publishState !== "never" ? (
            <button
              type="button"
              onClick={() => setConfirmUnpublish(true)}
              disabled={unpublishing || publishing}
              title="Retira la página del sitio público. El borrador se conserva."
              className="inline-flex items-center gap-1 rounded-md border border-rose-300 bg-background px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-60"
            >
              {unpublishing ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : null}
              Despublicar
            </button>
          ) : null}
        </div>
      </div>

      {advanced ? (
        <div className="border-b border-amber-300/60 bg-amber-50 px-4 py-1.5 text-center text-[11px] font-medium text-amber-900">
          Modo Profesional activo · se muestran controles avanzados (JSON, variables dinámicas,
          bloques reutilizables).
        </div>
      ) : null}

      {lock.blockedBy ? (
        <div className="flex flex-wrap items-center justify-center gap-3 border-b border-amber-300/70 bg-amber-100/70 px-4 py-2 text-[12px] text-amber-900">
          <Lock className="size-3.5" aria-hidden />
          <span>
            <strong>{lock.blockedBy.user_name}</strong> está editando esta página
            {" · "}
            última actividad {formatRelativeSince(lock.blockedBy.heartbeat_at)}
          </span>
          <span className="text-amber-800/80">Tus cambios podrían sobrescribirse.</span>
          <button
            type="button"
            onClick={() => void lock.refresh()}
            className="rounded-md border border-amber-400 bg-white px-2 py-0.5 text-[11px] font-medium text-amber-900 hover:bg-amber-50"
          >
            Reintentar
          </button>
          {canForceLock ? (
            <button
              type="button"
              onClick={() => void lock.forceAcquire()}
              className="rounded-md border border-amber-500 bg-amber-500 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-amber-600"
              title="Toma el control de la edición (solo administradores). Se registra en la bitácora."
            >
              Forzar edición
            </button>
          ) : null}
        </div>
      ) : null}

      {message ? (
        <div className="flex flex-wrap items-center justify-center gap-2 border-b border-border bg-primary/5 px-4 py-2 text-center text-xs text-foreground">
          <span>{message}</span>
          {draftConflict ? (
            <button
              type="button"
              onClick={() => void reloadDraftFromServer()}
              disabled={reloadingDraft}
              className="rounded-pill border border-border bg-background px-3 py-1 font-semibold ring-focus disabled:opacity-60"
            >
              {reloadingDraft ? "Recargando…" : "Recargar borrador"}
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {!previewMode && structureCollapsed ? (
          <button
            type="button"
            onClick={() => setStructureCollapsed(false)}
            className="absolute bottom-4 left-4 z-[65] inline-flex h-11 items-center gap-2 rounded-pill border border-border bg-background px-4 text-xs font-semibold text-foreground shadow-floating hover:bg-accent"
            aria-label="Mostrar estructura de la página"
            title="Mostrar estructura de la página"
          >
            <PanelsTopLeft className="size-4" aria-hidden />
            Estructura
          </button>
        ) : null}
        {!previewMode && structureCollapsed ? (
          <button
            type="button"
            onClick={() => openLibrary()}
            className="absolute bottom-4 left-36 z-[65] inline-flex h-11 items-center gap-2 rounded-pill border border-border bg-background px-4 text-xs font-semibold text-foreground shadow-floating hover:bg-accent"
            aria-label="Ver elementos que puedo añadir"
            title="Ver elementos que puedo añadir"
          >
            <Plus className="size-4" aria-hidden />
            Elementos
          </button>
        ) : null}
        {!previewMode && !structureCollapsed ? (
          <>
            <button
              type="button"
              aria-label="Cerrar estructura"
              onClick={() => setStructureCollapsed(true)}
              className="absolute inset-0 z-[70] bg-foreground/20"
            />
            <aside
              className="absolute inset-y-0 left-0 z-[75] flex w-[86vw] max-w-[18rem] flex-col border-r border-border bg-card shadow-xl"
              aria-label="Estructura de la página"
            >
              <div className="flex items-start gap-2 border-b border-border p-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    Estructura
                  </p>
                  <h2 className="mt-1 text-sm font-semibold">Secciones de la página</h2>
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    Arrastra para reordenar. Clic para editar.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStructureCollapsed(true)}
                  className="shrink-0 rounded-md border border-border px-2 py-1 text-[11px] text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  Cerrar
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-2">
                {pageDef.slug === "experiencias" && tree.root.children.length === 0 ? <Button
                  variant="outline" className="mb-3 w-full whitespace-normal h-auto min-h-11"
                  onClick={() => {
                    const node: CompositionNode = { id: newNodeId(), type: "vmx.listing.premium-g5", version: "1.0.0",
                      config: { family: "experiencias", variant: "listado-premium-g5-approved", hero_media_url: "", hero_media_alt: "" } };
                    commitTree({ ...tree, root: { children: [node] } });
                    selectUnit(node.id, "hero");
                  }}
                ><Plus aria-hidden /> Conectar catálogo real</Button> : null}
                <ChromeItem
                  label="Encabezado"
                  note="Menú, enlaces y botón destacado"
                  selected={selectedId === HEADER_CHROME_ID}
                  onSelect={() => setSelectedId(HEADER_CHROME_ID)}
                />
                {compositeStructure ? (
                  // Plantilla compuesta: la estructura muestra sus secciones
                  // internas reales, con arrastre entre las reordenables.
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={onCompositeDragEnd}
                  >
                    <SortableContext
                      items={compositeStructure.sections.map((s) => s.key)}
                      strategy={verticalListSortingStrategy}
                    >
                      {compositeStructure.sections.map((section) => (
                        <SortableCompositeItem
                          key={section.key}
                          section={section}
                          draggable={Boolean(compositeStructure.orderKey && section.reorderable)}
                          hidden={
                            section.visibilityKey
                              ? compositeStructure.config[section.visibilityKey] === false
                              : false
                          }
                          selected={
                            selectedId === compositeStructure.nodeId &&
                            activeSection?.key === section.key
                          }
                          onSelect={() => selectUnit(compositeStructure.nodeId, section.key)}
                          onToggleHidden={() => {
                            const key = section.visibilityKey;
                            if (!key) return;
                            selectUnit(compositeStructure.nodeId, section.key);
                            updateSelectedConfig({
                              ...compositeStructure.config,
                              [key]: compositeStructure.config[key] === false,
                            });
                          }}
                        />
                      ))}
                    </SortableContext>
                  </DndContext>
                ) : (
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={onDragEnd}
                  >
                    <SortableContext
                      items={tree.root.children.map((n) => n.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      {tree.root.children.map((n, index) => (
                        <div key={n.id}>
                          <InsertHere onClick={() => openLibrary(index)} />
                          <SortableSectionItem
                            node={n}
                            selected={selectedId === n.id}
                            onSelect={() => selectUnit(n.id, null)}
                            onToggleHidden={() => toggleHiddenNode(n.id)}
                          />
                        </div>
                      ))}
                      <InsertHere onClick={() => openLibrary(tree.root.children.length)} />
                    </SortableContext>
                  </DndContext>
                )}
                <ChromeItem
                  label="Pie de página"
                  note="Columnas, enlaces y textos legales"
                  selected={selectedId === FOOTER_CHROME_ID}
                  onSelect={() => setSelectedId(FOOTER_CHROME_ID)}
                />
                <ChromeItem
                  label="SEO y compartir"
                  note="Título, descripción, imagen social, canonical"
                  selected={selectedId === SEO_CHROME_ID}
                  onSelect={() => setSelectedId(SEO_CHROME_ID)}
                />
                <button
                  type="button"
                  onClick={() => setShowLibrary(true)}
                  className="mt-3 flex w-full items-center justify-center gap-1 rounded-md border border-dashed border-border bg-background px-2 py-2 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <Plus className="size-3.5" aria-hidden /> Añadir sección
                </button>
              </div>
            </aside>
          </>
        ) : null}

        {(() => {
          const canvas = (
            <HomeCanvas
              tree={tree}
              pageType={pageDef.page_type}
              previewMode={previewMode}
              deviceViewport={deviceViewport}
              selectedId={selectedId}
              selectedCompositeSectionKey={activeSection?.key ?? null}
              onSelect={(id) => selectUnit(id, null)}
              onSelectChrome={(area) =>
                setSelectedId(area === "header" ? HEADER_CHROME_ID : FOOTER_CHROME_ID)
              }
              onDelete={(id) => {
                if (typeof window !== "undefined") {
                  const node = tree?.root.children.find((n) => n.id === id);
                  const label = node
                    ? (getBlock(node.type)?.display_name ?? node.type)
                    : "esta sección";
                  if (
                    !window.confirm(
                      `¿Eliminar "${label}"?\n\nPodrás deshacerlo durante 10 segundos.`,
                    )
                  )
                    return;
                }
                removeNodeById(id);
              }}
              onDuplicate={duplicateNode}
              onToggleHidden={toggleHiddenNode}
              onMove={moveNode}
              onReorderRoot={(activeId, overId) => {
                if (!tree) return;
                const oldIdx = tree.root.children.findIndex((n) => n.id === activeId);
                const newIdx = tree.root.children.findIndex((n) => n.id === overId);
                if (oldIdx < 0 || newIdx < 0) return;
                if (!canMutateEditorialNode(tree.root.children[oldIdx])) return;
                const next = arrayMove(tree.root.children, oldIdx, newIdx);
                commitTree({ ...tree, root: { children: next } });
              }}
              onSelectCompositeSection={(nodeId, sectionKey) => selectUnit(nodeId, sectionKey)}
              onReorderCard={reorderRailCard}
              onReorderCompositeSection={(activeKey, overKey) => {
                if (!tree || !compositeStructure?.orderKey) return;
                const order = nextCompositeOrder(
                  compositeStructure.entry,
                  compositeStructure.config,
                  activeKey,
                  overKey,
                );
                if (!order) return;
                commitTree(
                  updateNodeConfig(tree, compositeStructure.nodeId, {
                    ...compositeStructure.config,
                    [compositeStructure.orderKey]: order,
                  }),
                );
              }}
              onReorderLandingBody={(activeId, overId) => {
                /* Landing SEO: el cuerpo se ordena con el campo `order` que ya
                   declara cada bloque de la maqueta aprobada. No se crean
                   campos nuevos ni se altera la maqueta. */
                if (!tree) return;
                const BODY = ["intro", "offers", "infoGrid", "map"];
                const slotOf = (id: string) => id.split("-").pop() ?? "";
                const bodyNodes = tree.root.children.filter((n) => BODY.includes(slotOf(n.id)));
                const ordered = [...bodyNodes].sort((a, b) => {
                  const ao = Number((a.config as Record<string, unknown>)?.["order"]);
                  const bo = Number((b.config as Record<string, unknown>)?.["order"]);
                  const av = Number.isFinite(ao) ? ao : BODY.indexOf(slotOf(a.id)) + 1;
                  const bv = Number.isFinite(bo) ? bo : BODY.indexOf(slotOf(b.id)) + 1;
                  return av - bv;
                });
                const from = ordered.findIndex((n) => n.id === activeId);
                const to = ordered.findIndex((n) => n.id === overId);
                if (from < 0 || to < 0 || from === to) return;
                if (!canMutateEditorialNode(ordered[from])) return;
                const next = arrayMove(ordered, from, to);
                let draft = tree;
                next.forEach((node, index) => {
                  draft = updateNodeConfig(draft, node.id, {
                    ...((node.config ?? {}) as Record<string, unknown>),
                    order: index + 1,
                  });
                });
                commitTree(draft);
              }}
              commentCounts={commentCounts}
            />
          );
          if (!previewProvider) return canvas;
          const Provider = previewProvider.Provider;
          return (
            <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
              <StudioPreviewContextBar
                provider={previewProvider}
                onDataChange={handlePreviewDataChange}
              />
              <PreviewProviderBoundary kind={previewProvider.kind}>
                <Provider data={previewData as never}>{canvas}</Provider>
              </PreviewProviderBoundary>
            </div>
          );
        })()}

        {!previewMode && structureCollapsed && selectedContract && selectedConfig ? (
          <aside
            className="fixed inset-x-0 bottom-0 z-[80] flex h-[42dvh] max-h-[42dvh] w-full flex-col border-t border-border bg-card shadow-xl xl:static xl:inset-auto xl:h-full xl:max-h-none xl:w-[360px] xl:max-w-[32vw] xl:shrink-0 xl:border-l xl:border-t-0 xl:shadow-none"
            aria-label="Herramientas para editar el bloque seleccionado"
          >
            <header className="shrink-0 border-b border-border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-primary">
                    Editando sección
                    {sectionNav.index >= 0
                      ? ` ${sectionNav.index + 1} de ${sectionNav.items.length}`
                      : ""}
                  </p>
                  <h2 className="truncate text-base font-semibold">
                    {activeSection?.label ?? selectedContract.display_name}
                  </h2>
                  {activeSection ? (
                    <p className="truncate text-[11px] text-muted-foreground">
                      {selectedContract.display_name}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-pill border border-border px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
                  aria-label="Cerrar edición de la sección"
                  title="Cerrar (Esc)"
                >
                  <X className="size-3.5" aria-hidden /> Cerrar
                </button>
              </div>

              {sectionNav.items.length > 1 ? (
                <div className="mt-3 flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={sectionNav.index <= 0}
                    onClick={() => {
                      const prev = sectionNav.items[sectionNav.index - 1];
                      if (prev) selectUnit(prev.id, prev.sub);
                    }}
                    className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-40"
                    aria-label="Sección anterior"
                    title="Sección anterior"
                  >
                    <ChevronUp className="size-3.5" aria-hidden />
                  </button>
                  <button
                    type="button"
                    disabled={
                      sectionNav.index < 0 || sectionNav.index >= sectionNav.items.length - 1
                    }
                    onClick={() => {
                      const next = sectionNav.items[sectionNav.index + 1];
                      if (next) selectUnit(next.id, next.sub);
                    }}
                    className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-40"
                    aria-label="Sección siguiente"
                    title="Sección siguiente"
                  >
                    <ChevronDown className="size-3.5" aria-hidden />
                  </button>
                  <select
                    value={sectionNav.index >= 0 ? sectionNav.current : ""}
                    onChange={(e) => {
                      const item = sectionNav.items.find((i) => i.value === e.target.value);
                      if (item) selectUnit(item.id, item.sub);
                    }}
                    className="h-8 min-w-0 flex-1 rounded-md border border-border bg-background px-2 text-xs"
                    aria-label="Ir a otra sección de la página"
                  >
                    {sectionNav.index < 0 ? <option value="">Ir a una sección…</option> : null}
                    {sectionNav.items.map((item, i) => (
                      <option key={item.value} value={item.value}>
                        {i + 1}. {item.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
            </header>

            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
              {selectedNode && activeSection ? (
                <div className="flex flex-wrap gap-1.5">
                  {compositeEntry?.orderKey && activeSection.reorderable ? (
                    <>
                      <ToolBtn
                        onClick={() => moveCompositeSection(-1)}
                        icon={<ChevronUp className="size-3" />}
                        label="Subir"
                      />
                      <ToolBtn
                        onClick={() => moveCompositeSection(1)}
                        icon={<ChevronDown className="size-3" />}
                        label="Bajar"
                      />
                    </>
                  ) : null}
                  {activeSection.visibilityKey ? (
                    <ToolBtn
                      onClick={toggleCompositeSection}
                      icon={
                        selectedConfig[activeSection.visibilityKey] === false ? (
                          <Eye className="size-3" />
                        ) : (
                          <EyeOff className="size-3" />
                        )
                      }
                      label={
                        selectedConfig[activeSection.visibilityKey] === false
                          ? "Mostrar"
                          : "Ocultar"
                      }
                    />
                  ) : null}
                </div>
              ) : selectedNode ? (
                <div className="flex flex-wrap gap-1.5">
                  <ToolBtn
                    onClick={() => moveNode(selectedNode.id, -1)}
                    icon={<ChevronUp className="size-3" />}
                    label="Subir"
                  />
                  <ToolBtn
                    onClick={() => moveNode(selectedNode.id, 1)}
                    icon={<ChevronDown className="size-3" />}
                    label="Bajar"
                  />
                  <ToolBtn
                    onClick={() => duplicateNode(selectedNode.id)}
                    icon={<Copy className="size-3" />}
                    label="Duplicar"
                  />
                  <ToolBtn
                    onClick={() => toggleHiddenNode(selectedNode.id)}
                    icon={
                      selectedNode.hidden ? (
                        <Eye className="size-3" />
                      ) : (
                        <EyeOff className="size-3" />
                      )
                    }
                    label={selectedNode.hidden ? "Mostrar" : "Ocultar"}
                  />
                  <ToolBtn
                    onClick={() => {
                      const label = getBlock(selectedNode.type)?.display_name ?? selectedNode.type;
                      if (
                        typeof window !== "undefined" &&
                        !window.confirm(
                          `¿Eliminar "${label}"?\n\nPodrás deshacerlo durante 10 segundos.`,
                        )
                      )
                        return;
                      removeNodeById(selectedNode.id);
                    }}
                    icon={<Trash2 className="size-3" />}
                    label="Eliminar"
                    tone="danger"
                  />
                </div>
              ) : null}

              {selectedChrome === "seo" ? (
                <SeoPreview
                  config={selectedConfig as Parameters<typeof SeoPreview>[0]["config"]}
                  slug={pageDef.slug}
                />
              ) : null}

              <AutoInspector
                contract={selectedContract}
                config={inspectorConfig ?? selectedConfig}
                onChange={updateInspectorConfig}
                simple={!advanced}
                hideHeader={Boolean(activeSection)}
                fieldFilter={
                  activeSection ? (field) => fieldBelongsToSection(field, activeSection) : undefined
                }
                activeBreakpoint={
                  deviceViewport === "tablet"
                    ? "md"
                    : deviceViewport === "mobile" || deviceViewport === "mobile430"
                      ? "base"
                      : "lg"
                }
              />

              {selectedNode ? (
                <details className="rounded-md border border-border">
                  <summary className="cursor-pointer select-none px-3 py-2 text-xs font-semibold">
                    Apariencia
                  </summary>
                  <div className="border-t border-border p-3">
                    <AppearancePanel
                      config={selectedConfig}
                      onChange={(next: Record<string, unknown>) => updateSelectedConfig(next)}
                    />
                  </div>
                </details>
              ) : null}

              {advanced && selectedNode ? (
                <details className="rounded-md border border-border">
                  <summary className="cursor-pointer select-none px-3 py-2 text-xs font-semibold">
                    Avanzado
                  </summary>
                  <div className="border-t border-border p-3">
                    <AdvancedPanel
                      node={selectedNode}
                      config={selectedConfig}
                      onChange={(next) => updateSelectedConfig(next)}
                    />
                  </div>
                </details>
              ) : null}

              {selectedNode && page ? (
                <details className="rounded-md border border-border">
                  <summary className="cursor-pointer select-none px-3 py-2 text-xs font-semibold">
                    Comentarios
                  </summary>
                  <div className="border-t border-border p-3">
                    <BlockCommentsPanel
                      compositionId={page.id}
                      blockId={selectedNode.id}
                      blockLabel={selectedContract?.display_name ?? selectedNode.type}
                      currentUserId={user?.id ?? null}
                      isAdmin={isAdmin}
                      onCountsChange={setCommentCounts}
                    />
                  </div>
                </details>
              ) : null}
            </div>
          </aside>
        ) : null}

        {showLibrary ? (
          <BlockLibraryModal
            advanced={advanced}
            surface={editorialSurface}
            actor={editorialActor}
            onClose={() => setShowLibrary(false)}
            insertAt={insertAt}
            onPick={(type) => insertBlock(type, insertAt ?? undefined)}
            onPickReusable={(entry) => insertReusable(entry)}
          />
        ) : null}
        {showVersions ? (
          <VersionsDrawer
            versions={versions}
            onClose={() => setShowVersions(false)}
            onRestore={doRollback}
          />
        ) : null}
        {shareLink ? (
          <SharePreviewModal
            url={shareLink.url}
            expiresAt={shareLink.expires_at}
            onClose={() => setShareLink(null)}
          />
        ) : null}
      </div>
      <OnboardingTour open={showTour} onClose={() => setShowTour(false)} />
      {publishDiff.open ? (
        <PublishDiffModal
          loading={publishDiff.loading}
          changes={publishDiff.changes}
          error={publishDiff.error}
          publishing={publishing}
          publicPath={pageDef.publicPath}
          onCancel={() => setPublishDiff((s) => ({ ...s, open: false }))}
          onConfirm={() => void confirmPublishFromDialog()}
        />
      ) : null}
      {scheduleOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="schedule-title"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-background/70 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md overflow-hidden rounded-lg border border-border bg-card shadow-xl">
            <header className="border-b border-border px-4 py-3">
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                Programar publicación
              </p>
              <h2 id="schedule-title" className="mt-0.5 text-base font-semibold">
                ¿Cuándo publicar esta página?
              </h2>
            </header>
            <div className="space-y-3 px-4 py-3 text-xs text-muted-foreground">
              <p>
                Guardaremos el borrador actual y la publicaremos automáticamente en la fecha y hora
                que elijas. Puedes cancelar la programación en cualquier momento antes de esa fecha.
              </p>
              <label className="block">
                <span className="mb-1 block text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                  Fecha y hora
                </span>
                <input
                  type="datetime-local"
                  value={scheduleValue}
                  min={new Date(Date.now() + 60_000).toISOString().slice(0, 16)}
                  onChange={(e) => setScheduleValue(e.target.value)}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs text-foreground"
                />
              </label>
              {scheduleError ? <p className="text-rose-600">{scheduleError}</p> : null}
            </div>
            <footer className="flex items-center justify-end gap-2 border-t border-border bg-muted/30 px-4 py-3">
              <button
                type="button"
                onClick={() => setScheduleOpen(false)}
                disabled={scheduling}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent disabled:opacity-60"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void onSchedule()}
                disabled={scheduling || !scheduleValue}
                className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-95 disabled:opacity-60"
              >
                {scheduling ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" aria-hidden />
                    Programando…
                  </>
                ) : (
                  <>
                    <CalendarClock className="size-3.5" aria-hidden />
                    Programar publicación
                  </>
                )}
              </button>
            </footer>
          </div>
        </div>
      ) : null}
      {confirmUnpublish ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="unpublish-title"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-background/70 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md overflow-hidden rounded-lg border border-border bg-card shadow-xl">
            <header className="border-b border-border px-4 py-3">
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                Despublicar página
              </p>
              <h2 id="unpublish-title" className="mt-0.5 text-base font-semibold">
                ¿Retirar del sitio público?
              </h2>
            </header>
            <div className="space-y-2 px-4 py-3 text-xs text-muted-foreground">
              <p>
                <span className="font-mono">{pageDef.publicPath}</span> dejará de estar disponible
                para los visitantes y responderá 404.
              </p>
              <p>
                El borrador y el historial de versiones se conservan. Puedes volver a publicar
                cuando quieras.
              </p>
            </div>
            <footer className="flex items-center justify-end gap-2 border-t border-border bg-muted/30 px-4 py-3">
              <button
                type="button"
                onClick={() => setConfirmUnpublish(false)}
                disabled={unpublishing}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent disabled:opacity-60"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void onUnpublish()}
                disabled={unpublishing}
                className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-rose-700 disabled:opacity-60"
              >
                {unpublishing ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" aria-hidden />
                    Despublicando…
                  </>
                ) : (
                  "Despublicar"
                )}
              </button>
            </footer>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SharePreviewModal({
  url,
  expiresAt,
  onClose,
}: {
  url: string;
  expiresAt: string;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const expiresLabel = new Date(expiresAt).toLocaleString();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Compartir vista previa"
    >
      <div className="w-full max-w-md rounded-lg border border-border bg-card p-5 shadow-xl">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-primary">
              Vista previa compartible
            </p>
            <h2 className="text-base font-semibold">Enlace generado</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Cerrar"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Cualquiera con este enlace puede ver el borrador actual sin publicarlo. Caduca el{" "}
          {expiresLabel}.
        </p>
        <div className="mt-4 flex items-center gap-2 rounded-md border border-border bg-background p-2">
          <input
            type="text"
            readOnly
            value={url}
            className="min-w-0 flex-1 bg-transparent px-1 text-xs text-foreground outline-none"
            onFocus={(e) => e.target.select()}
          />
          <button
            type="button"
            onClick={() => void copy()}
            className="inline-flex items-center gap-1 rounded bg-primary px-2 py-1 text-[11px] font-semibold text-primary-foreground hover:opacity-95"
          >
            {copied ? (
              <Check className="size-3.5" aria-hidden />
            ) : (
              <Copy className="size-3.5" aria-hidden />
            )}
            {copied ? "Copiado" : "Copiar"}
          </button>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent"
          >
            Abrir <ExternalLink className="size-3.5" aria-hidden />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-95"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------- */

const HOME_CANVAS_WIDTH = 1280;

/**
 * G7-C · Presets exactos del canvas (ancho y alto lógicos del dispositivo).
 * El iframe siempre recibe estas medidas lógicas; cuando el editor dispone de
 * menos espacio se aplica una escala visual externa que NO altera container
 * queries, breakpoints ni medidas internas del documento aislado.
 */
type DeviceViewport =
  | "auto"
  | "mobile"
  | "mobile430"
  | "tablet"
  | "w1024"
  | "desktop"
  | "w1440";

interface DevicePreset {
  id: DeviceViewport;
  width: number;
  height: number;
  short: string;
  label: string;
}

const DEVICE_PRESETS: readonly DevicePreset[] = [
  { id: "mobile", width: 390, height: 844, short: "390", label: "Móvil · 390 × 844" },
  { id: "mobile430", width: 430, height: 932, short: "430", label: "Móvil grande · 430 × 932" },
  { id: "tablet", width: 768, height: 1024, short: "768", label: "Tablet · 768 × 1024" },
  { id: "w1024", width: 1024, height: 1366, short: "1024", label: "iPad Pro · 1024 × 1366" },
  { id: "desktop", width: 1280, height: 800, short: "1280", label: "Escritorio · 1280 × 800" },
  { id: "w1440", width: 1440, height: 900, short: "1440", label: "Escritorio amplio · 1440 × 900" },
  // "Real": el documento se compone al ancho real disponible del editor y
  // SIEMPRE al 100%. Es la única vista que reproduce 1:1 la página publicada
  // tal como la ve el usuario en este dispositivo (sin reducción de escala).
  { id: "auto", width: 0, height: 900, short: "Real", label: "Ancho real · 100%" },
] as const;

const DEVICE_PRESET_BY_ID = new Map<DeviceViewport, DevicePreset>(
  DEVICE_PRESETS.map((preset) => [preset.id, preset]),
);

const DEVICE_WIDTHS: Record<DeviceViewport, number> = Object.fromEntries(
  DEVICE_PRESETS.map((preset) => [preset.id, preset.width]),
) as Record<DeviceViewport, number>;

function getDevicePreset(id: DeviceViewport): DevicePreset {
  return DEVICE_PRESET_BY_ID.get(id) ?? DEVICE_PRESETS[0];
}

function isDeviceViewport(value: unknown): value is DeviceViewport {
  return typeof value === "string" && DEVICE_PRESET_BY_ID.has(value as DeviceViewport);
}

/**
 * G7-C · Variante determinista del encabezado dentro del canvas.
 *
 * overlay  → el primer bloque visible es un Hero cinematográfico (full-bleed)
 *            con al menos un medio válido.
 * solid    → Hero editorial dividido, Hero sin medio, primer bloque no Hero
 *            o estado desconocido (fail-closed).
 */
function resolveCanvasHeaderVariant(tree: CompositionTree | null | undefined): "overlay" | "solid" {
  const first = tree?.root?.children?.find((node) => !node.hidden);
  if (!first || first.type !== "vmx.hero") return "solid";
  const config = (first.config ?? {}) as Record<string, unknown>;
  const variant = typeof config.variant === "string" ? config.variant : "cinematic";
  if (variant !== "cinematic") return "solid";
  const media = Array.isArray(config.background_images) ? config.background_images : [];
  const hasMedia = media.some((item) => {
    const src = (item as { src?: unknown } | null)?.src;
    return typeof src === "string" && src.trim() !== "";
  });
  return hasMedia ? "overlay" : "solid";
}

/**
 * Anchos exactos de auditoría (G3-H03 = 1024 px, G3-H04 = 1440 px).
 * Sólo disponibles en entornos NO productivos (preview / local). No añaden
 * rutas, no activan flags y no alteran el comportamiento del canvas.
 */
const AUDIT_HOSTNAMES_BLOCKED = new Set([
  "valladolidmx.lovable.app",
  "quehacerenvalladolid.com",
  "www.quehacerenvalladolid.com",
]);

function auditWidthsEnabled(): boolean {
  if (typeof window === "undefined") return false;
  return !AUDIT_HOSTNAMES_BLOCKED.has(window.location.hostname);
}

/**
 * G7-C · Selector de presets del canvas (seis dispositivos exactos).
 * Default móvil — el turismo se consume mayormente en celular y así el
 * empresario ve la verdad del turista sin publicar.
 */
function DeviceToggle({
  value,
  onChange,
}: {
  value: DeviceViewport;
  onChange: (v: DeviceViewport) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Vista previa por dispositivo"
      data-eb-device-presets={DEVICE_PRESETS.length}
      className="flex max-w-full items-center overflow-x-auto rounded-md border border-border bg-background"
    >
      {DEVICE_PRESETS.map((preset) => {
        const active = preset.id === value;
        return (
          <button
            key={preset.id}
            type="button"
            onClick={() => onChange(preset.id)}
            aria-pressed={active}
            title={preset.label}
            data-eb-device-preset={preset.id}
            className={`px-2.5 py-1.5 text-[11px] font-medium transition ${
              active ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-accent"
            }`}
          >
            {preset.short}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Escala mínima del escenario. El documento conserva su ancho lógico; sólo
 * cambia el tamaño con el que se presenta. Por debajo de
 * `CANVAS_PRECISE_EDIT_SCALE` el lienzo avisa que conviene acercar o usar el
 * panel Estructura en vez de comportarse de forma imprecisa.
 */
const CANVAS_MIN_SCALE = 0.2;
const CANVAS_PRECISE_EDIT_SCALE = 0.45;

/**
 * Familia `premium-seo-landing`: la maqueta aprobada se edita región por
 * región sobre la MISMA superficie pública. Las declaraciones ya NO viven
 * aquí: son parte del Studio Standard (`studio-standard.ts`), de modo que
 * cualquier familia futura obtenga selección, inspector y arrastrar/pegar
 * sólo por declararse.
 */
const SEO_LANDING_SECTION_LABELS: Record<string, string> =
  surfaceSlotLabels(SEO_LANDING_SURFACE_KEY);
/**
 * Sólo el cuerpo editorial admite reordenamiento: la maqueta aprobada fija la
 * posición de portada, señales de confianza, Alux y galería.
 */
const SEO_LANDING_REORDERABLE_SLOTS: readonly string[] =
  surfaceReorderableSlots(SEO_LANDING_SURFACE_KEY);
/** Ancla lógica del lienzo cuando la maqueta se edita por regiones. */
const SEO_LANDING_CANVAS_ID =
  getSurfaceSlots(SEO_LANDING_SURFACE_KEY)?.canvasId ?? "__seo_landing_surface__";

/** Slot declarado por el identificador persistido del nodo (`...-hero`). */
const seoLandingSlotOf = slotOfNodeId;

function roundScale(value: number): number {
  return Math.round(Math.min(1, Math.max(CANVAS_MIN_SCALE, value)) * 1000) / 1000;
}

function HomeCanvas({
  tree,
  pageType,
  previewMode,
  deviceViewport,
  selectedId,
  selectedCompositeSectionKey,
  onSelect,
  onSelectChrome,
  onDelete,
  onDuplicate,
  onToggleHidden,
  onMove,
  onReorderRoot,
  onSelectCompositeSection,
  onReorderCompositeSection,
  onReorderLandingBody,
  onReorderCard,
  commentCounts,
}: {
  tree: CompositionTree;
  pageType: string;
  previewMode: boolean;
  deviceViewport: DeviceViewport;
  selectedId: string | null;
  selectedCompositeSectionKey: string | null;
  onSelect: (id: string) => void;
  onSelectChrome: (area: ChromeArea) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onToggleHidden: (id: string) => void;
  onMove: (id: string, dir: -1 | 1) => void;
  onReorderRoot: (activeId: string, overId: string) => void;
  onSelectCompositeSection: (nodeId: string, sectionKey: string) => void;
  onReorderCompositeSection: (activeKey: string, overKey: string) => void;
  onReorderLandingBody: (activeId: string, overId: string) => void;
  onReorderCard?: (sectionKey: string, from: number, to: number) => void;
  commentCounts?: Record<string, number>;
}) {
  const preset = getDevicePreset(deviceViewport);
  const [zoomOverride, setZoomOverride] = useState<number | null>(null);
  const rootIds = tree.root.children.map((n) => n.id);
  const rootIdSet = new Set(rootIds);
  const canvasSensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),

    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const handleCanvasDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    onReorderRoot(String(e.active.id), String(e.over.id));
  };

  // El documento interno SIEMPRE se compone contra el ancho lógico del preset:
  // la vista elegida manda y el espacio libre del editor jamás re-responsiviza
  // la plantilla. "Ajustar" reduce sólo el tamaño de presentación del conjunto.
  const scrollportRef = useRef<HTMLDivElement | null>(null);
  const [availableWidth, setAvailableWidth] = useState<number | null>(null);
  useEffect(() => {
    const el = scrollportRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const read = () => setAvailableWidth(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const usableWidth = availableWidth == null ? null : Math.max(0, availableWidth - 24);
  // Vista "Real": el ancho lógico ES el ancho disponible del editor y la escala
  // queda fija en 1. Así la plantilla se compone exactamente igual que en la
  // página publicada vista en este mismo dispositivo.
  const isAutoWidth = deviceViewport === "auto";
  const logicalWidth = isAutoWidth
    ? Math.max(320, Math.round(usableWidth && usableWidth > 0 ? usableWidth : 1024))
    : preset.width;
  const fitScale =
    isAutoWidth || usableWidth == null || usableWidth <= 0 || usableWidth >= logicalWidth
      ? 1
      : roundScale(usableWidth / logicalWidth);
  const scale = isAutoWidth ? 1 : roundScale(zoomOverride ?? fitScale);
  useEffect(() => setZoomOverride(null), [deviceViewport]);
  useEffect(() => {
    const scrollport = scrollportRef.current;
    if (!scrollport) return;
    // Cada vista abre desde su borde inicial. Conservar el desplazamiento de
    // una vista más ancha hacía que Safari mostrara el centro recortado.
    scrollport.scrollTo({ left: 0, top: 0 });
  }, [deviceViewport]);
  const changeZoom = (delta: number) => {
    // En vista "Real" la escala es siempre 100%: no hay zoom que desvirtúe la
    // correspondencia con la página publicada.
    if (isAutoWidth) return;
    setZoomOverride((current) => roundScale((current ?? fitScale) + delta));
  };
  const headerVariant = resolveCanvasHeaderVariant(tree);
  // R1-F1L-R2 · La autoridad Premium de Home se aísla de composiciones antiguas.
  // El caso `previewMode && pageType === "home"` queda cubierto porque la
  // resolución se aplica a TODA la superficie Home (edición y vista previa),
  // nunca a otras familias de plantilla.
  const renderedTree =
    pageType === "home"
      ? (resolveHomePremiumAuthorityTree(tree) ?? HOME_PREMIUM_FALLBACK_TREE)
      : tree;
  const renderedCompositeNode =
    renderedTree.root.children.length === 1 ? renderedTree.root.children[0] : undefined;
  const renderedCompositeEntry = renderedCompositeNode
    ? getCompositeSections(renderedCompositeNode.type)
    : null;
  const reorderableSectionKeys = renderedCompositeEntry
    ? orderedCompositeSections(
        renderedCompositeEntry,
        renderedCompositeNode?.config as Record<string, unknown> | null,
      )
        .filter((section) => section.reorderable)
        .map((section) => section.key)
    : [];
  const sectionLabels = renderedCompositeEntry
    ? Object.fromEntries(
        orderedCompositeSections(
          renderedCompositeEntry,
          renderedCompositeNode?.config as Record<string, unknown> | null,
        ).map((section) => [section.key, section.label]),
      )
    : {};

  /* Landing SEO Premium: la maqueta aprobada se conserva intacta y cada región
     visible se vuelve punto de selección. El nodo real se resuelve por slot,
     de modo que el inspector edita exactamente el bloque de esa región. */
  const landingSlotNodes: Record<string, string> | null = readSeoLandingChrome(renderedTree)
    ? Object.fromEntries(
        renderedTree.root.children
          .map((node) => [seoLandingSlotOf(node.id), node.id] as const)
          .filter(([slot]) => slot.length > 0),
      )
    : null;
  const landingSectionLabels = landingSlotNodes
    ? Object.fromEntries(
        Object.keys(landingSlotNodes)
          .filter((slot) => SEO_LANDING_SECTION_LABELS[slot])
          .map((slot) => [slot, SEO_LANDING_SECTION_LABELS[slot] as string]),
      )
    : null;
  const landingSelectedSlot =
    landingSlotNodes && selectedId
      ? (Object.entries(landingSlotNodes).find(([, id]) => id === selectedId)?.[0] ?? null)
      : null;

  return (
    <div
      ref={scrollportRef}
      data-eb-canvas-scrollport="editor"
      className="flex min-h-0 min-w-0 flex-1 touch-pan-x touch-pan-y items-start justify-start overflow-auto overscroll-contain bg-muted/20 p-3 [-webkit-overflow-scrolling:touch]"
    >
      <CanvasViewport
        key={deviceViewport}
        device={deviceViewport}
        width={logicalWidth}
        minimumHeight={preset.height}
        scale={scale}
        fitScale={fitScale}
        minimumScale={CANVAS_MIN_SCALE}
        isFit={zoomOverride === null}
        onZoomIn={() => changeZoom(0.1)}
        onZoomOut={() => changeZoom(-0.1)}
        onFit={() => setZoomOverride(null)}
        presetLabel={preset.label}
        compositeNodeId={
          landingSlotNodes ? SEO_LANDING_CANVAS_ID : (renderedCompositeNode?.id ?? null)
        }
        selectedSectionKey={landingSlotNodes ? landingSelectedSlot : selectedCompositeSectionKey}
        reorderableSectionKeys={
          landingSlotNodes
            ? SEO_LANDING_REORDERABLE_SLOTS.filter((slot) => landingSlotNodes[slot])
            : reorderableSectionKeys
        }
        sectionLabels={landingSectionLabels ?? sectionLabels}
        editingEnabled={!previewMode}
        onSelectSection={
          landingSlotNodes
            ? (_nodeId, sectionKey) => {
                const targetId = landingSlotNodes[sectionKey];
                if (targetId) onSelect(targetId);
              }
            : onSelectCompositeSection
        }
        onReorderSection={
          landingSlotNodes
            ? (activeKey, overKey) => {
                /* Landing: el cuerpo se ordena con el campo `order` que ya
                   declara cada bloque de la maqueta aprobada. No se altera la
                   maqueta, sólo la posición persistida de esas columnas. */
                const activeId = landingSlotNodes[activeKey];
                const overId = landingSlotNodes[overKey];
                if (activeId && overId && activeId !== overId) {
                  onReorderLandingBody(activeId, overId);
                }
              }
            : onReorderCompositeSection
        }
        onReorderCard={onReorderCard}
      >
        <InertChrome
          label="Encabezado"
          selected={selectedId === HEADER_CHROME_ID}
          onSelect={() => onSelectChrome("header")}
          sticky
        >
          <PublicHeader
            variant={headerVariant}
            config={getChromeConfig(tree, "header")}
            interactionMode="editor"
          />
        </InertChrome>
        <DndContext
          sensors={canvasSensors}
          collisionDetection={closestCenter}
          onDragEnd={handleCanvasDragEnd}
        >
          <SortableContext items={rootIds} strategy={verticalListSortingStrategy}>
            <CompositionRenderer
              tree={renderedTree}
              pageType={pageType}
              wrap={
                previewMode
                  ? undefined
                  : (node, content) => (
                      <BlockOverlay
                        key={node.id}
                        node={node}
                        selected={
                          selectedId === node.id && node.id !== renderedCompositeNode?.id
                        }
                        onSelect={() => onSelect(node.id)}
                        onDelete={() => onDelete(node.id)}
                        onDuplicate={() => onDuplicate(node.id)}
                        onToggleHidden={() => onToggleHidden(node.id)}
                        onMoveUp={() => onMove(node.id, -1)}
                        onMoveDown={() => onMove(node.id, 1)}
                        sortable={rootIdSet.has(node.id) && node.id !== renderedCompositeNode?.id}
                        sectionManaged={node.id === renderedCompositeNode?.id}
                        commentCount={commentCounts?.[node.id] ?? 0}
                      >
                        {content}
                      </BlockOverlay>
                    )
              }
            />
          </SortableContext>
        </DndContext>
        <InertChrome
          label="Pie de página"
          selected={selectedId === FOOTER_CHROME_ID}
          onSelect={() => onSelectChrome("footer")}
        >
          <PublicFooter config={getChromeConfig(tree, "footer")} />
        </InertChrome>
      </CanvasViewport>
    </div>
  );
}

/** Geometría medida de una sección editable dentro del documento lógico. */
interface CanvasSectionRect {
  key: string;
  top: number;
  height: number;
}

/**
 * CanvasViewport — escenario aislado del Studio.
 *
 * Renderiza el árbol del canvas dentro de un `<iframe>` same-origin con el
 * ancho lógico exacto del dispositivo elegido. Al ser un documento propio:
 *  - las media queries (`sm:`, `md:`, `lg:`) se resuelven contra 390/768/1280
 *    y no contra la ventana del editor;
 *  - la distribución, proporciones y tipografía son las reales de ese ancho;
 *  - el overflow horizontal aparece (o no) exactamente igual que en público.
 *
 * El zoom sólo escala el conjunto; nunca recalcula la plantilla por sección.
 * Toda la capa de edición (contornos, etiquetas y asas) vive FUERA del
 * documento de la plantilla, proyectada sobre coordenadas medidas.
 */
function CanvasViewport({
  device,
  width,
  minimumHeight,
  scale,
  fitScale,
  minimumScale,
  isFit,
  onZoomIn,
  onZoomOut,
  onFit,
  presetLabel: _presetLabel,
  compositeNodeId,
  selectedSectionKey,
  reorderableSectionKeys,
  sectionLabels,
  editingEnabled,
  onSelectSection,
  onReorderSection,
  onReorderCard,

  children,
}: {
  device: DeviceViewport;
  width: number;
  minimumHeight: number;
  scale: number;
  fitScale: number;
  minimumScale: number;
  isFit: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  presetLabel: string;
  compositeNodeId: string | null;
  selectedSectionKey: string | null;
  reorderableSectionKeys: string[];
  sectionLabels: Record<string, string>;
  editingEnabled: boolean;
  onSelectSection: (nodeId: string, sectionKey: string) => void;
  onReorderSection: (activeKey: string, overKey: string) => void;
  onReorderCard?: (sectionKey: string, from: number, to: number) => void;

  children: React.ReactNode;
}) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [iframeLoadVersion, setIframeLoadVersion] = useState(0);
  const [mount, setMount] = useState<HTMLElement | null>(null);
  const [documentHeight, setDocumentHeight] = useState(minimumHeight);
  const [sectionRects, setSectionRects] = useState<CanvasSectionRect[]>([]);
  const [stylesReady, setStylesReady] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const [geometryWidth, setGeometryWidth] = useState<number | null>(null);
  const [canvasScrollTop, setCanvasScrollTop] = useState(0);
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [dropKey, setDropKey] = useState<string | null>(null);
  // Punto de inserción explícito: `before` indica si la sección arrastrada
  // quedará arriba de la sección destino. Da control real de destino en vez de
  // "soltar sobre el bloque" sin retroalimentación.
  const [dropBefore, setDropBefore] = useState(true);
  const [dragPointer, setDragPointer] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const iframe = iframeRef.current;
    const doc = iframe?.contentDocument;
    if (!doc) return;

    doc.documentElement.lang = document.documentElement.lang || "es";
    doc.body.style.margin = "0";
    doc.body.style.background = "";

    // El documento conserva el ancho lógico exacto. El elemento raíz mantiene
    // el scroll nativo del viewport del iframe; `body` conserva el flujo normal
    // de la página. Forzar `body { height:100%; overflow:auto }` crea en WebKit
    // una segunda caja de composición y deja secciones parcialmente pintadas.
    const viewportStyle = doc.createElement("style");
    viewportStyle.setAttribute("data-eb-canvas-viewport-style", "");
    viewportStyle.textContent = `
      html, body {
        width: ${width}px;
        min-width: ${width}px;
        max-width: ${width}px;
      }
      html {
        height: 100%;
        overflow-x: hidden;
        overflow-y: auto;
        overscroll-behavior: contain;
        -webkit-overflow-scrolling: touch;
      }
      body {
        min-height: 100%;
        height: auto;
        overflow-x: hidden;
        overflow-y: visible;
      }
      [data-eb-canvas-root] { width: ${width}px; min-width: ${width}px; }
    `;
    doc.head.appendChild(viewportStyle);

    let frame = 0;
    let styleGeneration = 0;
    const syncStyles = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        doc.documentElement.className = document.documentElement.className;
        const generation = String(++styleGeneration);
        const nextStyles: HTMLElement[] = [];
        document.querySelectorAll('style, link[rel="stylesheet"]').forEach((node) => {
          const clone = node.cloneNode(true) as HTMLElement;
          clone.setAttribute("data-eb-canvas-style", "");
          clone.setAttribute("data-eb-canvas-style-generation", generation);
          nextStyles.push(clone);
          doc.head.appendChild(clone);
        });
        // El nuevo juego se inserta antes de retirar el anterior. Así el
        // documento nunca queda un fotograma sin estilos mientras el editor
        // o Vite actualizan el <head> anfitrión.
        doc.head
          .querySelectorAll<HTMLElement>(
            `[data-eb-canvas-style]:not([data-eb-canvas-style-generation="${generation}"])`,
          )
          .forEach((node) => node.remove());
        if (nextStyles.length > 0) {
          const activeGeneration = styleGeneration;
          // `document.fonts.ready` puede resolverse antes de que las hojas
          // clonadas registren Fraunces/Inter en Safari. Solicitar las familias
          // explícitamente evita mostrar primero la fuente de respaldo y el
          // posterior salto de líneas del Hero.
          void Promise.all([
            doc.fonts.load("400 16px Fraunces"),
            doc.fonts.load("600 16px Fraunces"),
            doc.fonts.load("400 16px Inter"),
            doc.fonts.load("600 16px Inter"),
          ]).finally(() => {
            if (activeGeneration === styleGeneration) setStylesReady(true);
          });
        }
      });
    };
    syncStyles();

    const observer = new MutationObserver(syncStyles);
    observer.observe(document.head, { childList: true, subtree: true });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    // Inercia del canvas: ninguna navegación ni envío desde la vista previa.
    const blockNavigation = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest?.("a[href], button[type='submit'], form")) {
        event.preventDefault();
      }
    };
    doc.addEventListener("click", blockNavigation, true);
    doc.addEventListener("submit", blockNavigation, true);

    const canvasRoot = doc.createElement("div");
    canvasRoot.setAttribute("data-eb-canvas-root", "");
    doc.body.appendChild(canvasRoot);
    setMount(canvasRoot);
    return () => {
      setMount(null);
      cancelAnimationFrame(frame);
      observer.disconnect();
      doc.removeEventListener("click", blockNavigation, true);
      doc.removeEventListener("submit", blockNavigation, true);
      viewportStyle.remove();
      canvasRoot.remove();
    };
  }, [iframeLoadVersion, width]);

  useEffect(() => {
    setDocumentHeight(minimumHeight);
    setSectionRects([]);
    setGeometryWidth(null);
    setCanvasReady(false);
    setCanvasScrollTop(0);
  }, [device, minimumHeight, width]);

  // Fuente ÚNICA de altura y de geometría de secciones. Una sola lectura por
  // fotograma evita que la medición compita con el desplazamiento (causa de
  // los saltos y bloqueos al bajar por el lienzo).
  useEffect(() => {
    if (!mount) return;
    const doc = mount.ownerDocument;
    const win = doc.defaultView;
    let frame = 0;
    let cancelled = false;
    let fontsSettled = !doc.fonts;
    let forceReady = false;
    const trackedImages = new WeakSet<HTMLImageElement>();
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (cancelled) return;
        const images = Array.from(mount.querySelectorAll("img"));
        images.forEach((image) => {
          // El documento del canvas no tiene desplazamiento propio: el único
          // scroll vive fuera del iframe. Safari/WebKit no vuelve a evaluar
          // de forma fiable las imágenes lazy cuando sólo crece la altura del
          // iframe, por lo que podían quedarse en blanco indefinidamente.
          // Esta promoción ocurre únicamente en el DOM editorial; la página
          // pública conserva intacta su estrategia de carga diferida.
          if (image.loading === "lazy") image.loading = "eager";
          if (trackedImages.has(image)) return;
          trackedImages.add(image);
          image.addEventListener("load", measure, { once: true });
          image.addEventListener("error", measure, { once: true });
        });
        const nextHeight = Math.max(minimumHeight, Math.ceil(mount.scrollHeight));
        setDocumentHeight((current) => (Math.abs(current - nextHeight) > 2 ? nextHeight : current));
        const base = mount.getBoundingClientRect().top;
        const next = Array.from(doc.querySelectorAll<HTMLElement>("[data-eb-section]"))
          .map((section) => {
            const rect = section.getBoundingClientRect();
            return {
              key: section.dataset.ebSection ?? "",
              // Ambas cajas se mueven juntas dentro de la misma ventana. Su
              // diferencia ya es la coordenada lógica de la sección; sumar
              // `scrollY` otra vez enviaba la selección hacia otra sección.
              top: Math.max(0, Math.round(rect.top - base)),
              height: Math.round(rect.height),
            };
          })
          .filter((section) => section.key.length > 0);
        setSectionRects((current) =>
          current.length === next.length &&
          current.every(
            (item, index) =>
              item.key === next[index].key &&
              Math.abs(item.top - next[index].top) <= 1 &&
              Math.abs(item.height - next[index].height) <= 1,
          )
            ? current
            : next,
        );
        setGeometryWidth(width);
        if (stylesReady && fontsSettled && (forceReady || images.every((image) => image.complete))) {
          setCanvasReady(true);
        }
      });
    };
    measure();
    void doc.fonts?.ready.then(() => {
      fontsSettled = true;
      measure();
    });
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(mount);
    const mutationObserver = new MutationObserver(measure);
    mutationObserver.observe(mount, { childList: true, subtree: true, attributes: true });
    // Un medio remoto no debe bloquear indefinidamente el editor. Tras este
    // límite mostramos la geometría medida; cualquier carga posterior vuelve
    // a medir mediante los listeners dinámicos anteriores.
    const readyTimer = win?.setTimeout(() => {
      forceReady = true;
      measure();
    }, 2500);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      if (readyTimer != null) win?.clearTimeout(readyTimer);
    };
  }, [device, minimumHeight, mount, stylesReady, width]);

  // El scroll pertenece al viewport lógico del iframe. Sólo reflejamos su
  // posición para proyectar los controles externos; no vuelve a medir layout.
  useEffect(() => {
    if (!mount) return;
    const doc = mount.ownerDocument;
    const win = doc.defaultView;
    if (!win) return;
    let frame = 0;
    const read = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setCanvasScrollTop(win.scrollY);
      });
    };
    read();
    doc.addEventListener("scroll", read, { passive: true, capture: true });
    return () => {
      cancelAnimationFrame(frame);
      doc.removeEventListener("scroll", read, true);
    };
  }, [mount]);

  // Seleccionar tocando el contenido real de la sección.
  useEffect(() => {
    if (!mount || !compositeNodeId || !editingEnabled) return;
    const doc = mount.ownerDocument;
    const onClick = (event: MouseEvent) => {
      const key = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-eb-section]")
        ?.dataset.ebSection;
      if (!key) return;
      onSelectSection(compositeNodeId, key);
    };
    doc.addEventListener("click", onClick, true);
    return () => doc.removeEventListener("click", onClick, true);
  }, [compositeNodeId, editingEnabled, mount, onSelectSection]);

  /**
   * Arrastrar y soltar DENTRO de una sección: mantén pulsada una tarjeta del
   * carril (destinos, rutas, experiencias) y suéltala sobre otra para cambiar
   * su posición. Sólo actúa en el documento editorial; la plantilla pública y
   * su contenido permanecen intactos y sólo se guarda el nuevo orden.
   */
  useEffect(() => {
    if (!mount || !compositeNodeId || !editingEnabled || !onReorderCard) return;
    const doc = mount.ownerDocument;
    const win = doc.defaultView;
    if (!win) return;
    const view = win;
    let pressTimer: number | null = null;
    let active: { sectionKey: string; from: number; el: HTMLElement } | null = null;
    let target: number | null = null;
    let marked: HTMLElement | null = null;
    let suppressClick = false;

    const clearMark = () => {
      if (!marked) return;
      marked.style.outline = "";
      marked.style.outlineOffset = "";
      marked = null;
    };

    function cardAt(x: number, y: number): HTMLElement | null {
      const el = doc.elementFromPoint(x, y) as HTMLElement | null;
      return el?.closest<HTMLElement>("[data-eb-card]") ?? null;
    }

    function cleanup() {
      if (pressTimer != null) {
        view.clearTimeout(pressTimer);
        pressTimer = null;
      }
      if (active) {
        active.el.style.opacity = "";
        doc.body.style.touchAction = "";
        doc.body.style.userSelect = "";
      }
      clearMark();
      active = null;
      target = null;
      doc.removeEventListener("pointermove", onMove, true);
      doc.removeEventListener("pointerup", onUp, true);
      doc.removeEventListener("pointercancel", onCancel, true);
    }

    function onMove(event: PointerEvent) {
      if (!active) {
        // Un desplazamiento antes de que se cumpla la pulsación larga es
        // scroll normal del lienzo, no un arrastre.
        cleanup();
        return;
      }
      event.preventDefault();
      const over = cardAt(event.clientX, event.clientY);
      const overSection = over?.closest<HTMLElement>("[data-eb-section]")?.dataset.ebSection;
      if (!over || overSection !== active.sectionKey) return;
      const index = Number(over.dataset.ebCard);
      if (!Number.isInteger(index)) return;
      if (marked !== over) {
        clearMark();
        marked = over;
        over.style.outline = "3px solid var(--primary, #a1662f)";
        over.style.outlineOffset = "2px";
      }
      target = index;
    }

    function onUp() {
      if (active && target != null && target !== active.from) {
        suppressClick = true;
        onReorderCard?.(active.sectionKey, active.from, target);
      }
      cleanup();
    }

    function onCancel() {
      cleanup();
    }

    const onDown = (event: PointerEvent) => {
      const card = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-eb-card]");
      if (!card) return;
      const sectionKey = card.closest<HTMLElement>("[data-eb-section]")?.dataset.ebSection;
      const from = Number(card.dataset.ebCard);
      if (!sectionKey || !Number.isInteger(from)) return;
      doc.addEventListener("pointermove", onMove, true);
      doc.addEventListener("pointerup", onUp, true);
      doc.addEventListener("pointercancel", onCancel, true);
      pressTimer = view.setTimeout(() => {
        pressTimer = null;
        active = { sectionKey, from, el: card };
        target = from;
        card.style.opacity = "0.6";
        doc.body.style.touchAction = "none";
        doc.body.style.userSelect = "none";
      }, 320);
    };

    const onClickCapture = (event: MouseEvent) => {
      if (!suppressClick) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    };

    doc.addEventListener("pointerdown", onDown, true);
    doc.addEventListener("click", onClickCapture, true);
    return () => {
      doc.removeEventListener("pointerdown", onDown, true);
      doc.removeEventListener("click", onClickCapture, true);
      cleanup();
    };
  }, [compositeNodeId, editingEnabled, mount, onReorderCard]);


  // Revelar la sección activa SÓLO si está fuera de pantalla. Antes el lienzo
  // saltaba siempre al borde superior de la sección al seleccionarla, de modo
  // que el editor perdía de vista justo lo que estaba por modificar.
  useEffect(() => {
    if (!mount || !selectedSectionKey) return;
    const target = sectionRects.find((section) => section.key === selectedSectionKey);
    if (!target) return;
    const win = mount.ownerDocument.defaultView;
    if (!win) return;
    let frame = 0;
    frame = requestAnimationFrame(() => {
      const iframeRect = iframeRef.current?.getBoundingClientRect();
      const inspector = document.querySelector<HTMLElement>(
        '[aria-label="Herramientas para editar el bloque seleccionado"]',
      );
      const inspectorRect = inspector?.getBoundingClientRect();
      const visiblePhysicalBottom = iframeRect
        ? Math.min(
            iframeRect.bottom,
            inspectorRect && inspectorRect.top > iframeRect.top
              ? inspectorRect.top - 8
              : iframeRect.bottom,
          )
        : null;
      const visibleLogicalHeight =
        iframeRect && visiblePhysicalBottom != null
          ? Math.max(0, (visiblePhysicalBottom - iframeRect.top) / scale)
          : win.innerHeight;
      const viewportTop = win.scrollY;
      const viewportBottom = viewportTop + Math.min(win.innerHeight, visibleLogicalHeight);
      const visibleOverlap = Math.max(
        0,
        Math.min(target.top + target.height, viewportBottom - 24) -
          Math.max(target.top, viewportTop + 24),
      );
      const requiredOverlap = Math.min(target.height, 160);
      if (visibleOverlap >= requiredOverlap) return;
      win.scrollTo({ top: Math.max(0, Math.round(target.top - 16)), behavior: "smooth" });
    });
    return () => cancelAnimationFrame(frame);
  }, [mount, scale, sectionRects, selectedSectionKey]);

  // HUD de medición (sólo entornos no productivos).
  const [hud, setHud] = useState(false);
  const [metrics, setMetrics] = useState<{
    innerWidth: number;
    overflowX: number;
    scrollY: number;
    headerPosition: string;
    headerTop: number;
    headerVisible: boolean;
  } | null>(null);

  useEffect(() => setHud(auditWidthsEnabled()), []);

  useEffect(() => {
    if (!hud || !mount) return;
    const win = mount.ownerDocument.defaultView;
    const doc = mount.ownerDocument;
    if (!win) return;
    const read = () => {
      const scroller = doc.scrollingElement ?? doc.documentElement;
      const header = doc.querySelector("header");
      const rect = header?.getBoundingClientRect();
      setMetrics({
        innerWidth: win.innerWidth,
        overflowX: Math.max(0, Math.round(scroller.scrollWidth - scroller.clientWidth)),
        scrollY: Math.round(win.scrollY),
        headerPosition: header ? win.getComputedStyle(header).position : "n/a",
        headerTop: rect ? Math.round(rect.top) : -1,
        headerVisible: !!rect && rect.bottom > 0 && rect.top < win.innerHeight,
      });
    };
    read();
    const id = win.setInterval(read, 250);
    doc.addEventListener("scroll", read, true);
    win.addEventListener("resize", read);
    return () => {
      win.clearInterval(id);
      doc.removeEventListener("scroll", read, true);
      win.removeEventListener("resize", read);
    };
  }, [hud, mount, width]);

  // Geometría única: marco, iframe y capa de edición comparten el mismo valor.
  const scaled = scale;
  const frameWidth = Math.round(width * scaled);
  // El documento lógico completo define la altura del marco: el escenario del
  // editor es la única superficie con scroll, de modo que cada sección visible
  // conserva su asa de arrastre sin quedar recortada.
  const canvasHeight = Math.max(minimumHeight, documentHeight);
  const frameHeight = Math.round(canvasHeight * scaled);
  const editableRects = sectionRects.filter((section) =>
    reorderableSectionKeys.includes(section.key),
  );
  const preciseEditing = scaled >= CANVAS_PRECISE_EDIT_SCALE;
  const geometryIsCurrent = canvasReady && geometryWidth === width;
  const showEditingLayer = editingEnabled && Boolean(compositeNodeId) && geometryIsCurrent;

  /**
   * Arrastrar y soltar ÚNICO del lienzo: gestos de puntero (ratón, lápiz y
   * táctil) resueltos contra la geometría proyectada, con auto-desplazamiento
   * del escenario y una sola confirmación del cambio.
   */
  const resolveDropPlacement = (clientY: number): { key: string; before: boolean } | null => {
    const frame = iframeRef.current;
    if (!frame || editableRects.length === 0) return null;
    const frameTop = frame.getBoundingClientRect().top;
    let last: { key: string; before: boolean } | null = null;
    for (const section of editableRects) {
      const top = frameTop + (section.top - canvasScrollTop) * scaled;
      const bottom = top + section.height * scaled;
      const middle = top + (bottom - top) / 2;
      if (clientY < top) return last ?? { key: section.key, before: true };
      if (clientY <= bottom) return { key: section.key, before: clientY < middle };
      last = { key: section.key, before: false };
    }
    return last;
  };

  /**
   * Traduce el punto de inserción al contrato existente de reordenamiento
   * (`activeKey` toma la posición de `overKey`). Así el usuario decide el lugar
   * exacto y el contrato de orden del bloque compuesto no cambia.
   */
  const resolveReorderTarget = (
    sourceKey: string,
    placement: { key: string; before: boolean },
  ): string | null => {
    const keys = editableRects.map((s) => s.key);
    const from = keys.indexOf(sourceKey);
    const overIndex = keys.indexOf(placement.key);
    if (from < 0 || overIndex < 0) return null;
    let insertAt = placement.before ? overIndex : overIndex + 1;
    if (insertAt > from) insertAt -= 1;
    if (insertAt === from) return null;
    const bounded = Math.max(0, Math.min(keys.length - 1, insertAt));
    return keys[bounded] ?? null;
  };

  const startSectionDrag = (event: React.PointerEvent<HTMLButtonElement>, key: string) => {
    if (!compositeNodeId) return;
    event.preventDefault();
    const handle = event.currentTarget;
    const pointerId = event.pointerId;
    handle.setPointerCapture(pointerId);
    setDragKey(key);
    setDropKey(key);
    setDropBefore(true);
    setDragPointer({ x: event.clientX, y: event.clientY });
    const canvasScroller = mount?.ownerDocument.defaultView;

    const applyPlacement = (clientY: number) => {
      const placement = resolveDropPlacement(clientY);
      if (!placement) return null;
      setDropKey(placement.key);
      setDropBefore(placement.before);
      return placement;
    };

    const onMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== pointerId) return;
      moveEvent.preventDefault();
      setDragPointer({ x: moveEvent.clientX, y: moveEvent.clientY });
      applyPlacement(moveEvent.clientY);
      const frame = iframeRef.current;
      if (!canvasScroller || !frame) return;
      const rect = frame.getBoundingClientRect();
      const edge = 56;
      const logicalStep = 18 / scaled;
       if (moveEvent.clientY < rect.top + edge)
         canvasScroller.scrollBy({ top: -logicalStep, behavior: "auto" });
      else if (moveEvent.clientY > rect.bottom - edge)
         canvasScroller.scrollBy({ top: logicalStep, behavior: "auto" });
    };
    const cleanup = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("dragstart", blockNativeDrag, true);
      setDragKey(null);
      setDropKey(null);
      setDragPointer(null);
    };
    const onUp = (upEvent: PointerEvent) => {
      if (upEvent.pointerId !== pointerId) return;
      if (handle.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId);
      const placement = resolveDropPlacement(upEvent.clientY);
      cleanup();
      if (!placement) return;
      const target = resolveReorderTarget(key, placement);
      if (target && target !== key) onReorderSection(key, target);
    };
    const onCancel = (cancelEvent: PointerEvent) => {
      if (cancelEvent.pointerId !== pointerId) return;
      cleanup();
    };
    // WebKit intenta iniciar su propio arrastre nativo del documento/iframe y
    // "levanta" la plantilla completa. Bloquearlo mientras dura el gesto deja
    // sólo la sección en movimiento.
    const blockNativeDrag = (dragEvent: Event) => dragEvent.preventDefault();
    // Safari cancela la captura cuando el asa sale del área visible durante el
    // auto-scroll. Escuchar en la ventana mantiene vivo el gesto hasta soltarlo.
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("dragstart", blockNativeDrag, true);
  };

  return (
    <div className="flex min-h-0 min-w-0 flex-col items-center gap-1.5">
      <div className="sticky left-0 z-20 flex max-w-full items-center gap-1 self-start rounded-md bg-foreground/90 p-1 text-background shadow-sm">
        <div
          data-eb-canvas-indicator=""
          className="flex min-w-0 flex-wrap items-center justify-center gap-x-2 gap-y-0.5 px-1 font-mono text-[10px] leading-tight"
        >
          <span>{`${width} px · ${Math.round(scaled * 100)}%`}</span>
          {isFit ? <span>Ajustado</span> : null}
          {hud && metrics ? (
            <span data-eb-canvas-hud="">
              innerWidth {metrics.innerWidth}px · overflowX {metrics.overflowX}px · header{" "}
              {metrics.headerPosition} top {metrics.headerTop}px ·{" "}
              {metrics.headerVisible ? "visible" : "OCULTO"} · scrollY {metrics.scrollY}px
            </span>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onZoomOut}
          disabled={scaled <= minimumScale}
          className="inline-flex size-7 items-center justify-center rounded text-sm font-semibold hover:bg-background/15 disabled:opacity-40"
          aria-label="Alejar lienzo"
          title="Alejar"
        >
          −
        </button>
        <button
          type="button"
          onClick={onFit}
          disabled={isFit && Math.abs(scaled - fitScale) < 0.01}
          className="inline-flex h-7 items-center justify-center rounded px-2 text-[10px] font-semibold hover:bg-background/15 disabled:opacity-60"
          aria-label="Ajustar lienzo al espacio de trabajo"
          title="Ajustar al espacio de trabajo"
        >
          Ajustar
        </button>
        <button
          type="button"
          onClick={onZoomIn}
          disabled={scaled >= 1}
          className="inline-flex size-7 items-center justify-center rounded text-sm font-semibold hover:bg-background/15 disabled:opacity-40"
          aria-label="Acercar lienzo"
          title="Acercar"
        >
          +
        </button>
      </div>
      {showEditingLayer && !preciseEditing ? (
        <p
          data-eb-canvas-precision-notice=""
          className="max-w-full self-start rounded-md border border-border bg-background px-2.5 py-1.5 text-[11px] leading-snug text-muted-foreground"
        >
          La plantilla se ve muy reducida a este tamaño. Puedes acercar con “+”, reordenar desde el
          panel Estructura, o continuar en una computadora para trabajar con más precisión.
        </p>
      ) : null}
      <div
        data-eb-canvas-frame=""
        className="relative shrink-0 select-none overflow-hidden rounded-lg bg-background shadow-sm ring-1 ring-border/70"
        style={{ width: frameWidth, height: frameHeight }}
        onDragStartCapture={(event) => event.preventDefault()}
      >
        <iframe
          ref={iframeRef}
          title="Vista previa del canvas"
          srcDoc="<!doctype html><html><head></head><body></body></html>"
          onLoad={() => setIframeLoadVersion((version) => version + 1)}
          data-eb-canvas-device={device}
          data-eb-canvas-width={width}
          data-eb-canvas-height={documentHeight}
          data-eb-canvas-scale={scaled}
          className={`absolute left-0 top-0 block origin-top-left border-0 bg-background transition-opacity ${geometryIsCurrent ? "opacity-100" : "opacity-0"}`}
          style={{
            width,
            height: canvasHeight,
            // El transform se aplica a un viewport acotado, no al documento
            // completo. Conserva ancho lógico, media queries y tipografía sin
            // activar el fallo de pintura de WebKit en capas gigantes.
            transform: `scale(${scaled})`,
          }}
        />
        {mount ? createPortal(children, mount) : null}
        {!geometryIsCurrent ? (
          <div
            className="absolute inset-x-0 top-0 grid min-h-40 place-items-center bg-background text-xs font-medium text-muted-foreground"
            aria-live="polite"
          >
            Preparando la vista de {width} px…
          </div>
        ) : null}
        {showEditingLayer ? (
          <div
            data-eb-canvas-edit-layer=""
            data-eb-debug-rects={sectionRects.map((s) => s.key).join(",")}
            data-eb-debug-reorderable={reorderableSectionKeys.join(",")}
            className="pointer-events-none absolute inset-0 z-50"
            aria-label="Controles de secciones"
          >
            {editableRects.map((section) => {
               const top = (section.top - canvasScrollTop) * scaled;
              const height = Math.max(24, section.height * scaled);
               const visible = top + height > 0 && top < frameHeight;
               // No desmontar el asa origen durante el auto-scroll: Safari
               // perdería la captura y nunca entregaría el `pointerup` final.
               if (!visible && dragKey !== section.key) return null;
              const selected = selectedSectionKey === section.key;
              const isDropTarget = dragKey !== null && dropKey === section.key;
              const isDragSource = dragKey === section.key;
              // El asa acompaña la parte visible de la sección: si su inicio ya
              // quedó arriba del borde, el control permanece a la vista en vez
              // de desaparecer mientras la sección sigue en pantalla.
              const controlsOffset = Math.min(
                Math.max(8, 8 - top),
                Math.max(8, height - 52),
              );
              return (
                <div key={section.key} className="absolute inset-x-0" style={{ top, height }}>
                  <div
                    aria-hidden
                    className={`pointer-events-none absolute inset-0 rounded-md transition-colors ${
                      isDragSource
                        ? "bg-foreground/5 outline outline-2 outline-dashed outline-primary/70"
                        : isDropTarget
                          ? "bg-primary/10 outline outline-2 outline-primary"
                          : selected
                            ? "outline outline-2 outline-primary"
                            : "outline outline-1 outline-border/60"
                    }`}
                  />
                  {isDropTarget && !isDragSource ? (
                    <div
                      aria-hidden
                      data-eb-canvas-drop-indicator={dropBefore ? "before" : "after"}
                      className="pointer-events-none absolute inset-x-1 h-1 rounded-full bg-primary shadow-[0_0_0_3px_hsl(var(--primary)/0.25)]"
                      style={dropBefore ? { top: -2 } : { top: height - 2 }}
                    />
                  ) : null}
                  <span
                    aria-hidden
                    className="pointer-events-none absolute left-2 max-w-[60%] truncate rounded bg-foreground/85 px-1.5 py-0.5 text-[10px] font-medium text-background"
                    style={{ top: controlsOffset }}
                  >
                    {sectionLabels[section.key] ?? section.key}
                  </span>
                  <button
                    type="button"
                    data-eb-external-section-handle={section.key}
                    aria-label={`Mover o editar ${sectionLabels[section.key] ?? section.key}`}
                    title="Arrastra para reordenar; pulsa para editar"
                    draggable={false}
                    style={{ touchAction: "none", top: controlsOffset }}
                    onPointerDown={(event) => startSectionDrag(event, section.key)}
                    onDragStart={(event) => event.preventDefault()}
                    onClick={() =>
                      compositeNodeId && onSelectSection(compositeNodeId, section.key)
                    }
                    className="pointer-events-auto absolute right-2 inline-flex size-11 cursor-grab items-center justify-center rounded-full border border-border bg-background text-foreground shadow-lg active:cursor-grabbing"
                  >
                    <GripVertical className="size-4" aria-hidden />
                  </button>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
      {dragKey && dragPointer
        ? createPortal(
            <div
              aria-hidden
              data-eb-canvas-drag-ghost={dragKey}
              className="pointer-events-none fixed z-[9999] -translate-x-1/2 -translate-y-1/2 rounded-full border border-primary bg-background px-3 py-1.5 text-[11px] font-semibold text-foreground shadow-lg"
              style={{ left: dragPointer.x, top: dragPointer.y - 28 }}
            >
              {sectionLabels[dragKey] ?? dragKey}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

/* --------------------------------------------------------------------- */

/**
 * G9 · Contenido vivo del lienzo (comportamiento tipo Wix).
 *
 * Antes el contenido se envolvía con `pointer-events-none`, lo que congelaba
 * los carruseles horizontales de la plantilla (destinos, experiencias,
 * hoteles, eventos) y hacía que el lienzo pareciera una imagen fija.
 * Ahora el contenido conserva sus gestos reales y sólo se neutraliza la
 * navegación/envío en fase de captura, de modo que el clic siga seleccionando
 * la sección para editarla en vez de salir de la página.
 */
function CanvasLiveContent({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      data-eb-canvas-live-content=""
      className={`select-none ${className ?? ""}`}
      onClickCapture={(event) => {
        const target = event.target as HTMLElement | null;
        const control = target?.closest(
          "a,button,input,select,textarea,label,summary,[role='button'],[role='link']",
        ) as HTMLElement | null;
        // El envoltorio de selección de bloque también expone `role="button"`.
        // Si es el coincidente más cercano, el clic es editorial (seleccionar la
        // sección) y NO debe neutralizarse; de lo contrario las plantillas por
        // bloques quedan inseleccionables.
        if (control && !control.hasAttribute("data-eb-block-overlay")) {
          // `preventDefault()` sólo cancela navegación/envío; no impide que
          // los handlers React del sitio abran menús, diálogos o cambien el
          // estado de la plantilla dentro del canvas. El documento debe
          // conservar gestos de desplazamiento, pero sus controles públicos
          // son inertes mientras se edita.
          event.preventDefault();
          // Los campos de formulario sí se aíslan; enlaces y botones dejan
          // burbujear el clic para que la sección quede seleccionada.
          if (control.closest("input,select,textarea,label")) event.stopPropagation();
        }
      }}
      onAuxClickCapture={(event) => event.preventDefault()}
      onSubmitCapture={(event) => event.preventDefault()}
      onDragStartCapture={(event) => event.preventDefault()}
      onKeyDownCapture={(event) => {
        if (event.key === "Enter" || event.key === " ") event.preventDefault();
      }}
    >
      {children}
    </div>
  );
}

function InertChrome({
  label,
  selected,
  onSelect,
  sticky = false,
  children,
}: {
  label: string;
  selected: boolean;
  onSelect: () => void;
  sticky?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClickCapture={(event) => {
        event.stopPropagation();
        event.preventDefault();
        onSelect();
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect();
        }
      }}
      className={`group cursor-pointer outline-none ring-inset ${sticky ? "sticky top-0 z-30" : "relative"} ${selected ? "ring-4 ring-primary" : "hover:ring-2 hover:ring-primary/40"}`}
      aria-label={`Editar ${label}`}
    >
      <CanvasLiveContent>{children}</CanvasLiveContent>
      <span
        className={`pointer-events-none absolute left-3 top-3 z-30 rounded-full bg-primary px-2.5 py-1 text-[10px] font-semibold text-primary-foreground shadow-lg transition-opacity ${selected ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}
      >
        {label}
      </span>
    </div>
  );
}

function ChromeItem({
  label,
  note,
  selected,
  onSelect,
}: {
  label: string;
  note: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`mb-2 w-full rounded-md border px-3 py-2 text-left transition-colors ${selected ? "border-primary bg-primary/10" : "border-dashed border-border bg-muted/30 hover:bg-accent"}`}
    >
      <p className="text-[11px] font-semibold text-foreground">{label}</p>
      <p className="text-[10px] text-muted-foreground">{note}</p>
    </button>
  );
}

/** Sección interna de una plantilla compuesta dentro del panel de estructura. */
function SortableCompositeItem({
  section,
  draggable,
  hidden,
  selected,
  onSelect,
  onToggleHidden,
}: {
  section: CompositeSectionDef;
  draggable: boolean;
  hidden: boolean;
  selected: boolean;
  onSelect: () => void;
  onToggleHidden: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: section.key,
    disabled: !draggable,
  });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`mb-1 flex items-center gap-1 rounded-md border px-2 py-1.5 text-left text-xs ${
        selected ? "border-primary bg-primary/10" : "border-border bg-background hover:bg-accent"
      } ${hidden ? "opacity-60" : ""}`}
    >
      {draggable ? (
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label="Arrastrar para reordenar"
          title="Arrastra para mover la sección"
          style={{ touchAction: "none" }}
          className="inline-flex size-7 shrink-0 cursor-grab items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground active:cursor-grabbing"
        >
          <GripVertical className="size-3.5" aria-hidden />
        </button>
      ) : (
        <span className="inline-flex size-7 shrink-0" aria-hidden />
      )}
      <button
        type="button"
        onClick={onSelect}
        className={`min-w-0 flex-1 truncate text-left font-medium ${hidden ? "line-through" : ""}`}
      >
        {section.label}
      </button>
      {section.visibilityKey ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleHidden();
          }}
          aria-label={hidden ? "Mostrar en el sitio" : "Ocultar en el sitio"}
          title={hidden ? "Mostrar en el sitio" : "Ocultar en el sitio"}
          className="inline-flex size-5 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          {hidden ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
        </button>
      ) : null}
    </div>
  );
}

function SortableSectionItem({
  node,
  selected,
  onSelect,
  onToggleHidden,
}: {
  node: CompositionNode;
  selected: boolean;
  onSelect: () => void;
  onToggleHidden: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: node.id,
  });
  const contract = getBlock(node.type);
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`mb-1 flex items-center gap-1 rounded-md border px-2 py-1.5 text-left text-xs ${
        selected ? "border-primary bg-primary/10" : "border-border bg-background hover:bg-accent"
      } ${node.hidden ? "opacity-60" : ""}`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label="Arrastrar para reordenar"
        title="Arrastra para mover la sección"
        style={{ touchAction: "none" }}
        className="inline-flex size-7 shrink-0 cursor-grab items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground active:cursor-grabbing"
      >
        <GripVertical className="size-3.5" aria-hidden />
      </button>

      <button
        type="button"
        onClick={onSelect}
        className={`min-w-0 flex-1 truncate text-left font-medium ${node.hidden ? "line-through" : ""}`}
      >
        {contract?.display_name ?? node.type}
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleHidden();
        }}
        aria-label={node.hidden ? "Mostrar en el sitio" : "Ocultar en el sitio"}
        title={node.hidden ? "Mostrar en el sitio" : "Ocultar en el sitio"}
        className="inline-flex size-5 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
      >
        {node.hidden ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
      </button>
    </div>
  );
}

function BlockOverlay({
  node,
  selected,
  onSelect,
  onDelete,
  onDuplicate,
  onToggleHidden,
  onMoveUp,
  onMoveDown,
  children,
  sortable = false,
  sectionManaged = false,
  commentCount = 0,
}: {
  node: CompositionNode;
  selected: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onToggleHidden: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  children: React.ReactNode;
  sortable?: boolean;
  sectionManaged?: boolean;
  commentCount?: number;
}) {
  const contract = getBlock(node.type);
  const ref = useRef<HTMLDivElement | null>(null);
  // Cuando el bloque es de nivel raíz, participa en el DnD del canvas.
  // Los bloques anidados sólo reciben overlay/acciones.
  const sortableApi = useSortable({ id: node.id, disabled: !sortable });
  const dndStyle: React.CSSProperties = sortable
    ? {
        transform: CSS.Transform.toString(sortableApi.transform),
        transition: sortableApi.transition,
        opacity: sortableApi.isDragging ? 0.4 : 1,
      }
    : {};
  useEffect(() => {
    if (selected && ref.current) {
      ref.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [selected]);
  const composedRef = (el: HTMLDivElement | null) => {
    ref.current = el;
    if (sortable) sortableApi.setNodeRef(el);
  };
  return (
    <div
      ref={composedRef}
      data-node-id={node.id}
      data-eb-block-overlay={sectionManaged ? undefined : ""}
      style={dndStyle}
      role={sectionManaged ? undefined : "button"}
      tabIndex={sectionManaged ? undefined : 0}
      onClick={
        sectionManaged
          ? undefined
          : (e) => {
              e.stopPropagation();
              onSelect();
            }
      }
      onDoubleClick={
        sectionManaged
          ? undefined
          : (e) => {
              e.stopPropagation();
              e.preventDefault();
              onSelect();
              // Notifica al Inspector para enfocar el primer campo de texto
              // (edición inline "estilo doble-clic" — US-10).
              if (typeof window !== "undefined") {
                window.dispatchEvent(
                  new CustomEvent("eb:inline-edit", { detail: { nodeId: node.id } }),
                );
              }
            }
      }
      onKeyDown={
        sectionManaged
          ? undefined
          : (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect();
              }
            }
      }
      className={`group relative outline-none ring-inset transition-shadow ${
        sectionManaged
          ? ""
          : selected
            ? "cursor-pointer ring-4 ring-primary"
            : "cursor-pointer hover:ring-2 hover:ring-primary/40"
      }`}
      aria-label={`Editar ${contract?.display_name ?? node.type}`}
    >
      {node.hidden ? (
        <span className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-center gap-1 bg-muted-foreground/90 py-1 text-[10px] font-semibold uppercase tracking-wider text-background">
          <EyeOff className="size-3" aria-hidden /> Oculto en el sitio publicado
        </span>
      ) : null}
      {!sectionManaged ? <span
        className={`pointer-events-none absolute left-3 top-3 z-30 rounded-full bg-primary px-2.5 py-1 text-[10px] font-semibold text-primary-foreground shadow-lg transition-opacity ${
          selected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        }`}
      >
        {contract?.display_name ?? node.type}
      </span> : null}
      {commentCount > 0 ? (
        <span
          className="pointer-events-none absolute left-3 top-10 z-30 inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-lg"
          title={`${commentCount} comentario(s) abierto(s)`}
        >
          💬 {commentCount}
        </span>
      ) : null}
      {selected && !sectionManaged ? (
        <div className="pointer-events-auto absolute right-3 top-3 z-30 flex gap-1 rounded-full bg-background/95 p-1 shadow-lg ring-1 ring-border">
          {sortable ? (
            <button
              type="button"
              {...sortableApi.attributes}
              {...sortableApi.listeners}
              onClick={(e) => e.stopPropagation()}
              aria-label="Arrastrar para reordenar"
              title="Arrastrar para reordenar"
              style={{ touchAction: "none" }}
              className="inline-flex size-7 cursor-grab items-center justify-center rounded-full text-foreground hover:bg-accent active:cursor-grabbing"
            >
              <GripVertical className="size-3" />
            </button>
          ) : null}
          <IconBtn
            onClick={(e) => {
              e.stopPropagation();
              onMoveUp();
            }}
            icon={<ChevronUp className="size-3" />}
            label="Subir"
          />
          <IconBtn
            onClick={(e) => {
              e.stopPropagation();
              onMoveDown();
            }}
            icon={<ChevronDown className="size-3" />}
            label="Bajar"
          />
          <IconBtn
            onClick={(e) => {
              e.stopPropagation();
              onDuplicate();
            }}
            icon={<Copy className="size-3" />}
            label="Duplicar"
          />
          <IconBtn
            onClick={(e) => {
              e.stopPropagation();
              onToggleHidden();
            }}
            icon={node.hidden ? <Eye className="size-3" /> : <EyeOff className="size-3" />}
            label={node.hidden ? "Mostrar en el sitio" : "Ocultar en el sitio"}
          />
          <IconBtn
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            icon={<Trash2 className="size-3" />}
            label="Eliminar"
            tone="danger"
          />
        </div>
      ) : null}
      {/* G9 · El contenido queda vivo (carruseles y desplazamiento lateral
          funcionan como en el sitio real). Sólo se neutraliza la navegación
          en fase de captura para que el clic seleccione el bloque. */}
      <CanvasLiveContent className={node.hidden ? "opacity-40 grayscale" : ""}>
        {children}
      </CanvasLiveContent>
    </div>
  );
}

function IconBtn({
  onClick,
  icon,
  label,
  tone,
}: {
  onClick: (e: React.MouseEvent) => void;
  icon: React.ReactNode;
  label: string;
  tone?: "danger";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-foreground hover:bg-accent ${tone === "danger" ? "hover:text-destructive" : ""}`}
    >
      {icon}
    </button>
  );
}

function ToolBtn({
  onClick,
  icon,
  label,
  tone,
}: {
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  tone?: "danger";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-[11px] font-medium hover:bg-accent ${tone === "danger" ? "hover:border-destructive hover:text-destructive" : ""}`}
    >
      {icon}
      {label}
    </button>
  );
}

/**
 * Zona de inserción entre secciones: abre la biblioteca de elementos
 * aprobados y coloca el elegido exactamente en esa posición.
 */
function InsertHere({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex h-5 w-full items-center gap-1 text-[10px] font-medium uppercase tracking-[0.12em] text-transparent transition hover:text-primary"
      aria-label="Insertar un elemento aquí"
      title="Insertar un elemento aquí"
    >
      <span className="h-px flex-1 bg-transparent transition group-hover:bg-primary/40" />
      <Plus className="size-3" aria-hidden />
      Insertar aquí
      <span className="h-px flex-1 bg-transparent transition group-hover:bg-primary/40" />
    </button>
  );
}

function BlockLibraryModal({
  onClose,
  onPick,
  advanced = false,
  onPickReusable,
  surface,
  actor,
  insertAt = null,
}: {
  onClose: () => void;
  onPick: (type: string) => void;
  /** Posición donde se colocará el elemento; `null` ⇒ al final. */
  insertAt?: number | null;
  advanced?: boolean;
  onPickReusable?: (entry: ReusableBlock) => void;
  surface: EditorialSurface | null;
  actor: EditorialActorClass | null;
}) {
  const blocks = useMemo(
    () =>
      surface && actor
        ? listAuthorableBlocks(surface, actor).sort((a, b) =>
            a.display_name.localeCompare(b.display_name),
          )
        : [],
    [surface, actor],
  );
  const [reusable, setReusable] = useState<ReusableBlock[]>(() => loadReusableBlocks());
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const categories = useMemo(() => {
    const set = new Set<string>();
    blocks.forEach((b) => set.add(b.category));
    return ["all", ...Array.from(set).sort()];
  }, [blocks]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return blocks.filter((b) => {
      if (activeCategory !== "all" && b.category !== activeCategory) return false;
      if (!q) return true;
      return (
        b.display_name.toLowerCase().includes(q) ||
        (b.description ?? "").toLowerCase().includes(q) ||
        b.type.toLowerCase().includes(q)
      );
    });
  }, [blocks, query, activeCategory]);

  const categoryLabel: Record<string, string> = {
    all: "Todas",
    smart: "Inteligentes",
    static: "Estáticas",
    layout: "Estructura",
    interactive: "Interactivas",
    media: "Multimedia",
  };
  const categoryEmoji: Record<string, string> = {
    smart: "✨",
    static: "📝",
    layout: "🧱",
    interactive: "🎛️",
    media: "🖼️",
  };

  const removeReusable = (id: string) => {
    const next = reusable.filter((r) => r.id !== id);
    saveReusableBlocks(next);
    setReusable(next);
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 p-4 backdrop-blur-sm">
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-xl border border-border bg-card p-4 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">Elementos que puedes añadir</h3>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {insertAt === null
                ? "Elige un elemento para colocarlo al final de la página."
                : `Elige un elemento para colocarlo en la posición ${insertAt + 1}.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Cerrar"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
        <div className="mb-3 flex flex-col gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar sección…"
              className="w-full rounded-md border border-border bg-background py-1.5 pl-7 pr-2 text-xs outline-none focus:border-primary"
              autoFocus
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setActiveCategory(c)}
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] transition ${
                  activeCategory === c
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                {categoryLabel[c] ?? c}
              </button>
            ))}
          </div>
        </div>
        {advanced && reusable.length > 0 ? (
          <div className="mb-3 rounded-md border border-primary/30 bg-primary/5 p-2">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">
              Bloques reutilizables
            </p>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {reusable.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center gap-1 rounded-md border border-border bg-background p-2"
                >
                  <button
                    type="button"
                    onClick={() => onPickReusable?.(r)}
                    className="min-w-0 flex-1 truncate text-left text-xs font-medium"
                    title={r.name}
                  >
                    {r.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeReusable(r.id)}
                    aria-label="Eliminar"
                    className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-destructive"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : null}
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <div className="grid place-items-center py-10 text-center text-xs text-muted-foreground">
              <p>No hay secciones que coincidan con “{query}”.</p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setActiveCategory("all");
                }}
                className="mt-2 rounded-md border border-border bg-background px-2 py-1 text-[11px] hover:bg-accent"
              >
                Limpiar filtros
              </button>
            </div>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((b) => (
                <button
                  key={b.type}
                  type="button"
                  onClick={() => onPick(b.type)}
                  className="group flex flex-col rounded-lg border border-border bg-background p-3 text-left transition hover:-translate-y-0.5 hover:border-primary hover:bg-accent hover:shadow-md"
                >
                  <div className="mb-2 flex h-16 items-center justify-center rounded-md bg-gradient-to-br from-primary/10 via-primary/5 to-transparent text-2xl">
                    <span aria-hidden>{categoryEmoji[b.category] ?? "🧩"}</span>
                  </div>
                  <p className="text-xs font-semibold group-hover:text-primary">{b.display_name}</p>
                  {b.description ? (
                    <p className="mt-1 line-clamp-2 text-[10px] text-muted-foreground">
                      {b.description}
                    </p>
                  ) : null}
                  <p className="mt-auto pt-2 text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                    {categoryLabel[b.category] ?? b.category}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Modo Profesional — panel avanzado + biblioteca de reutilizables
 * ------------------------------------------------------------------ */

interface ReusableBlock {
  id: string;
  name: string;
  type: string;
  version: string;
  config: Record<string, unknown>;
}

const REUSABLE_STORAGE_KEY = "vmx.eb.reusable_blocks";

function loadReusableBlocks(): ReusableBlock[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(REUSABLE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveReusableBlocks(list: ReusableBlock[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(REUSABLE_STORAGE_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

function AdvancedPanel({
  node,
  config,
  onChange,
}: {
  node: CompositionNode;
  config: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
}) {
  const [jsonText, setJsonText] = useState(() => JSON.stringify(config, null, 2));
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [savedNote, setSavedNote] = useState<string | null>(null);

  useEffect(() => {
    setJsonText(JSON.stringify(config, null, 2));
    setJsonError(null);
  }, [node.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const applyJson = () => {
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        setJsonError("La configuración debe ser un objeto JSON.");
        return;
      }
      onChange(parsed as Record<string, unknown>);
      setJsonError(null);
    } catch (e) {
      setJsonError((e as Error).message);
    }
  };

  const saveAsReusable = () => {
    const defaultName =
      (config.heading as string) || (config.title as string) || node.type.replace(/^vmx\./, "");
    const name =
      typeof window !== "undefined"
        ? window.prompt("Nombre del bloque reutilizable", defaultName)
        : defaultName;
    if (!name) return;
    const entry: ReusableBlock = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      type: node.type,
      version: node.version,
      config: JSON.parse(JSON.stringify(config)) as Record<string, unknown>,
    };
    const next = [...loadReusableBlocks(), entry];
    saveReusableBlocks(next);
    setSavedNote(`Guardado como "${name}". Disponible en "Añadir sección".`);
    window.setTimeout(() => setSavedNote(null), 3000);
  };

  return (
    <section className="space-y-2 rounded-md border border-dashed border-primary/40 bg-primary/5 p-3">
      <header className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">
          Modo Profesional
        </p>
        <button
          type="button"
          onClick={saveAsReusable}
          className="rounded-md border border-primary/40 bg-background px-2 py-1 text-[10px] font-medium text-primary hover:bg-primary/10"
        >
          Guardar como reutilizable
        </button>
      </header>
      {savedNote ? <p className="text-[10px] text-emerald-600">{savedNote}</p> : null}
      <div>
        <label className="mb-1 block text-[11px] font-semibold">
          Configuración JSON del bloque
        </label>
        <textarea
          value={jsonText}
          onChange={(e) => setJsonText(e.target.value)}
          className="min-h-[160px] w-full rounded-md border border-border bg-background px-2 py-1 font-mono text-[10px]"
          spellCheck={false}
        />
        {jsonError ? <p className="mt-1 text-[10px] text-destructive">{jsonError}</p> : null}
        <div className="mt-1 flex justify-end">
          <button
            type="button"
            onClick={applyJson}
            className="rounded-md bg-primary px-2.5 py-1 text-[10px] font-semibold text-primary-foreground hover:opacity-95"
          >
            Aplicar JSON
          </button>
        </div>
      </div>
      <p className="text-[10px] text-muted-foreground">
        Tipo <code className="rounded bg-background px-1">{node.type}</code> · v{node.version}
      </p>
    </section>
  );
}

function VersionsDrawer({
  versions,
  onClose,
  onRestore,
}: {
  versions: CompositionRevisionSummary[];
  onClose: () => void;
  onRestore: (rev: CompositionRevisionSummary) => void | Promise<void>;
}) {
  return _VersionsDrawerImpl({ versions, onClose, onRestore });
}

/**
 * Serialización determinista (keys ordenadas) para hashear el árbol de
 * composición de forma estable, con el mismo criterio que el servidor
 * en `studio.functions.ts#canonicalize`.
 */
function canonicalizeClient(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalizeClient).join(",")}]`;
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalizeClient(obj[k])}`).join(",")}}`;
}

async function hashTreeClient(tree: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(canonicalizeClient(tree));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function PublishStateBadge({
  state,
  publishedAt,
}: {
  state: "never" | "dirty" | "clean";
  publishedAt: string | null;
}) {
  const relative = publishedAt ? formatRelative(publishedAt) : null;
  if (state === "never") {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-md border border-muted-foreground/30 bg-muted/40 px-2 py-1 text-[11px] font-medium text-muted-foreground"
        title="Esta página aún no ha sido publicada"
      >
        <span className="size-1.5 rounded-full bg-muted-foreground" aria-hidden />
        Sin publicar
      </span>
    );
  }
  if (state === "dirty") {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-md border border-amber-400/60 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-900"
        title={relative ? `Última publicación: ${relative}` : "Hay cambios en el borrador"}
      >
        <span className="size-1.5 rounded-full bg-amber-500" aria-hidden />
        Cambios sin publicar
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md border border-emerald-400/60 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-900"
      title={relative ? `Publicada ${relative}` : "Publicada"}
    >
      <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden />
      Todo publicado
    </span>
  );
}

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60_000);
  if (mins < 1) return "hace unos segundos";
  if (mins < 60) return `hace ${mins} min`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `hace ${hrs} h`;
  const days = Math.round(hrs / 24);
  return `hace ${days} d`;
}

/**
 * US-C · Modal de confirmación con diff resumen antes de publicar.
 * Muestra en agrupaciones lo que se añadió, modificó, ocultó/mostró,
 * reordenó o eliminó respecto a la versión activa en producción.
 */
function PublishDiffModal({
  loading,
  changes,
  error,
  publishing,
  publicPath,
  onCancel,
  onConfirm,
}: {
  loading: boolean;
  changes: SectionChange[];
  error: string | null;
  publishing: boolean;
  publicPath: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const groups: Array<{ key: SectionChange["kind"]; label: string; tone: string }> = [
    { key: "added", label: "Añadidos", tone: "text-emerald-700 bg-emerald-50 border-emerald-200" },
    { key: "modified", label: "Modificados", tone: "text-amber-800 bg-amber-50 border-amber-200" },
    {
      key: "visibility",
      label: "Visibilidad cambiada",
      tone: "text-sky-800 bg-sky-50 border-sky-200",
    },
    { key: "reordered", label: "Reordenados", tone: "text-slate-700 bg-slate-50 border-slate-200" },
    { key: "removed", label: "Eliminados", tone: "text-rose-800 bg-rose-50 border-rose-200" },
  ];
  const grouped = groups
    .map((g) => ({ ...g, items: changes.filter((c) => c.kind === g.key) }))
    .filter((g) => g.items.length > 0);
  const total = changes.length;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="publish-diff-title"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-background/70 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-lg border border-border bg-card shadow-xl">
        <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Confirmar publicación
            </p>
            <h2 id="publish-diff-title" className="mt-0.5 text-base font-semibold">
              Cambios que se publicarán
            </h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Se aplicarán a <span className="font-mono">{publicPath}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Cerrar"
          >
            <X className="size-4" aria-hidden />
          </button>
        </header>
        <div className="max-h-[60vh] space-y-3 overflow-y-auto px-4 py-3">
          {loading ? (
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
              Calculando diferencias…
            </p>
          ) : error ? (
            <p className="text-xs text-rose-700">No se pudo calcular el diff: {error}</p>
          ) : total === 0 ? (
            <p className="text-xs text-muted-foreground">
              El borrador es idéntico a la versión publicada. Aún así puedes publicar para
              actualizar la marca de tiempo.
            </p>
          ) : (
            grouped.map((g) => (
              <section key={g.key} className="space-y-1.5">
                <h3 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  {g.label} · {g.items.length}
                </h3>
                <ul className="space-y-1">
                  {g.items.map((c) => (
                    <li
                      key={`${c.kind}:${c.id}`}
                      className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs ${g.tone}`}
                    >
                      <span className="truncate font-medium">{c.label}</span>
                      <span className="shrink-0 text-[10px] opacity-70">
                        {c.kind === "visibility"
                          ? c.hidden
                            ? "ocultado"
                            : "visible"
                          : c.kind === "reordered"
                            ? `pos ${(c.from ?? 0) + 1} → ${(c.to ?? 0) + 1}`
                            : c.type}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
        <footer className="flex items-center justify-end gap-2 border-t border-border bg-muted/30 px-4 py-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-accent"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={publishing || loading}
            className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-95 disabled:opacity-60"
          >
            {publishing ? (
              <>
                <Loader2 className="size-3.5 animate-spin" aria-hidden />
                Publicando…
              </>
            ) : (
              <>
                <Check className="size-3.5" aria-hidden />
                Confirmar y publicar
              </>
            )}
          </button>
        </footer>
      </div>
    </div>
  );
}

function _VersionsDrawerImpl({
  versions,
  onClose,
  onRestore,
}: {
  versions: CompositionRevisionSummary[];
  onClose: () => void;
  onRestore: (rev: CompositionRevisionSummary) => void | Promise<void>;
}) {
  return (
    <div
      className="fixed right-0 top-[52px] z-50 flex h-[calc(100vh-52px)] w-[380px] max-w-[92vw] flex-col gap-3 border-l border-border bg-card p-4 shadow-xl"
      aria-label="Historial de versiones"
    >
      <header className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Historial
          </p>
          <h2 className="text-base font-semibold">Versiones publicadas</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
          aria-label="Cerrar historial"
        >
          <X className="size-4" aria-hidden />
        </button>
      </header>
      <div className="flex-1 space-y-2 overflow-y-auto">
        {versions.length === 0 ? (
          <p className="text-xs text-muted-foreground">Aún no hay versiones publicadas.</p>
        ) : (
          versions.map((v) => (
            <div
              key={v.id}
              className={`rounded-md border p-3 ${
                v.is_active
                  ? "border-emerald-500/60 bg-emerald-500/5"
                  : "border-border bg-background"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <p className="text-xs font-semibold">Versión #{v.revision_number}</p>
                  {v.is_active ? (
                    <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-emerald-700">
                      Publicada
                    </span>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => void onRestore(v)}
                  disabled={v.is_active}
                  className="rounded-md border border-border bg-background px-2 py-1 text-[10px] font-medium hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
                  title={
                    v.is_active
                      ? "Esta es la versión publicada actualmente"
                      : "Restaurar esta versión como borrador"
                  }
                >
                  Restaurar
                </button>
              </div>
              <p className="mt-1 text-[10px] text-muted-foreground">
                {new Date(v.created_at).toLocaleString(undefined, {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
                {v.author_name ? ` · ${v.author_name}` : ""}
              </p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">
                {v.section_count} {v.section_count === 1 ? "sección" : "secciones"}
              </p>
              {v.notes ? <p className="mt-1 text-[11px] text-foreground">{v.notes}</p> : null}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function SaveIndicator({ status }: { status: SaveStatus }) {
  if (status === "saving") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
        <Loader2 className="size-3 animate-spin" aria-hidden /> Guardando…
      </span>
    );
  }
  if (status === "saved") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600">
        <Check className="size-3" aria-hidden /> Guardado
      </span>
    );
  }
  if (status === "error") {
    return <span className="text-[11px] text-destructive">No se pudo guardar.</span>;
  }
  return null;
}

function WorkflowChip({
  state,
  busy,
  canApprove,
  onChange,
}: {
  state: CompositionDetail["workflow_state"];
  busy: boolean;
  canApprove: boolean;
  onChange: (next: "draft" | "in_review" | "approved") => void | Promise<void>;
}) {
  const styles: Record<string, string> = {
    draft: "border-border bg-muted text-foreground",
    in_review: "border-amber-300 bg-amber-50 text-amber-900",
    approved: "border-emerald-300 bg-emerald-50 text-emerald-800",
    scheduled: "border-sky-300 bg-sky-50 text-sky-800",
    published: "border-blue-300 bg-blue-50 text-blue-800",
  };
  const labels: Record<string, string> = {
    draft: "Borrador",
    in_review: "En revisión",
    approved: "Aprobado",
    scheduled: "Programado",
    published: "Publicado",
  };
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={busy}
        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold ${styles[state]} disabled:opacity-60`}
        title="Flujo editorial de la página"
      >
        {busy ? <Loader2 className="size-3 animate-spin" aria-hidden /> : null}
        Flujo: {labels[state]}
      </button>
      {open ? (
        <div
          className="absolute right-0 top-full z-50 mt-1 w-52 rounded-md border border-border bg-popover p-1 shadow-md"
          onMouseLeave={() => setOpen(false)}
        >
          {state !== "draft" ? (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                void onChange("draft");
              }}
              className="block w-full rounded px-2 py-1.5 text-left text-xs hover:bg-accent"
            >
              Regresar a borrador
            </button>
          ) : null}
          {state !== "in_review" ? (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                void onChange("in_review");
              }}
              className="block w-full rounded px-2 py-1.5 text-left text-xs hover:bg-accent"
            >
              Enviar a revisión
            </button>
          ) : null}
          {state !== "approved" ? (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                void onChange("approved");
              }}
              disabled={!canApprove}
              title={canApprove ? "Marcar como aprobado" : "Sólo administradores pueden aprobar"}
              className="block w-full rounded px-2 py-1.5 text-left text-xs hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              Aprobar
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function AppearancePanel({
  config,
  onChange,
}: {
  config: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
}) {
  const [open, setOpen] = useState(false);
  const appearance = (config.__appearance as BlockAppearance | undefined) ?? {};
  const set = (key: keyof BlockAppearance, value: unknown) => {
    const next: BlockAppearance = { ...appearance, [key]: value };
    // Limpia claves vacías/cero para que no persistan overrides inertes.
    Object.keys(next).forEach((k) => {
      const v = (next as Record<string, unknown>)[k];
      if (
        v === "" ||
        v === undefined ||
        v === null ||
        (typeof v === "number" && !Number.isFinite(v))
      ) {
        delete (next as Record<string, unknown>)[k];
      }
    });
    onChange({ ...config, __appearance: next });
  };
  const reset = () => {
    const rest = { ...config };
    delete (rest as Record<string, unknown>).__appearance;
    onChange(rest);
  };
  const input = "w-full rounded-md border border-border bg-background px-2 py-1 text-xs";
  const num = (v: number | undefined) => (v === undefined ? "" : String(v));
  return (
    <section className="space-y-2 rounded-md border border-border bg-muted/30 p-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
      >
        <span>Apariencia · tipografía y tamaño</span>
        <span>{open ? "−" : "+"}</span>
      </button>
      {open ? (
        <div className="space-y-2 pt-1">
          <label className="block text-[11px] font-medium">
            Tipo de letra
            <select
              value={appearance.font_family ?? ""}
              onChange={(e) => set("font_family", e.target.value)}
              className={input}
            >
              {FONT_FAMILY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-[11px] font-medium">
            Escala del texto ({appearance.font_scale ?? 1}×)
            <input
              type="range"
              min={0.6}
              max={2.4}
              step={0.05}
              value={appearance.font_scale ?? 1}
              onChange={(e) => set("font_scale", Number(e.target.value))}
              className="w-full"
            />
          </label>
          <label className="block text-[11px] font-medium">
            Alineación
            <select
              value={appearance.text_align ?? ""}
              onChange={(e) => set("text_align", e.target.value)}
              className={input}
            >
              <option value="">Por defecto</option>
              <option value="left">Izquierda</option>
              <option value="center">Centro</option>
              <option value="right">Derecha</option>
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-[11px] font-medium">
              Color texto
              <input
                type="color"
                value={appearance.text_color ?? "#111111"}
                onChange={(e) => set("text_color", e.target.value)}
                className="h-7 w-full cursor-pointer rounded border border-border bg-background"
              />
            </label>
            <label className="block text-[11px] font-medium">
              Fondo
              <input
                type="color"
                value={appearance.bg_color ?? "#ffffff"}
                onChange={(e) => set("bg_color", e.target.value)}
                className="h-7 w-full cursor-pointer rounded border border-border bg-background"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-[11px] font-medium">
              Padding vertical (px)
              <NumberInput
                type="number"
                min={0}
                max={400}
                value={num(appearance.padding_y)}
                onChange={(e) =>
                  set("padding_y", e.target.value === "" ? undefined : Number(e.target.value))
                }
                className={input}
              />
            </label>
            <label className="block text-[11px] font-medium">
              Padding horizontal (px)
              <NumberInput
                type="number"
                min={0}
                max={400}
                value={num(appearance.padding_x)}
                onChange={(e) =>
                  set("padding_x", e.target.value === "" ? undefined : Number(e.target.value))
                }
                className={input}
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-[11px] font-medium">
              Alto mínimo (px)
              <NumberInput
                type="number"
                min={0}
                max={2000}
                value={num(appearance.min_height)}
                onChange={(e) =>
                  set("min_height", e.target.value === "" ? undefined : Number(e.target.value))
                }
                className={input}
              />
            </label>
            <label className="block text-[11px] font-medium">
              Ancho máximo (px)
              <NumberInput
                type="number"
                min={0}
                max={2400}
                value={num(appearance.max_width)}
                onChange={(e) =>
                  set("max_width", e.target.value === "" ? undefined : Number(e.target.value))
                }
                className={input}
              />
            </label>
          </div>
          <label className="block text-[11px] font-medium">
            Bordes redondeados (px)
            <NumberInput
              type="number"
              min={0}
              max={80}
              value={num(appearance.radius)}
              onChange={(e) =>
                set("radius", e.target.value === "" ? undefined : Number(e.target.value))
              }
              className={input}
            />
          </label>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={reset}
              className="rounded-md border border-border bg-background px-2 py-1 text-[10px] font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              Restablecer apariencia
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function FullScreenState({
  title,
  detail,
  spinner,
  onExit,
}: {
  title: string;
  detail?: string;
  spinner?: boolean;
  onExit: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
      {spinner ? (
        <Loader2 className="mb-3 size-6 animate-spin text-muted-foreground" aria-hidden />
      ) : null}
      <h1 className="text-lg font-semibold">{title}</h1>
      {detail ? <p className="mt-2 max-w-md text-sm text-muted-foreground">{detail}</p> : null}
      <button
        type="button"
        onClick={onExit}
        className="mt-6 inline-flex items-center gap-1 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-accent"
      >
        <ArrowLeft className="size-3.5" aria-hidden /> Volver al listado
      </button>
    </div>
  );
}
