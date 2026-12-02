/**
 * Contexto territorial de las categorías globales (Navigation Blueprint).
 *
 * Autoridad única del ancestro territorial en listados globales:
 *   · Entrada global  → Inicio › Oriente Maya › [Categoría]
 *   · Entrada con `?destino=` → Inicio › Oriente Maya › [Destino] › [Categoría]
 *
 * Prohibido componer estos ancestros manualmente en cada ruta.
 */
import { ORIENTE_MAYA } from "@/config/regions";

/** Ancestro regional canónico, compartido por toda categoría global. */
export const REGION_ANCESTOR = {
  kind: "region" as const,
  slug: ORIENTE_MAYA.slug,
  label: ORIENTE_MAYA.name,
  href: "/oriente-maya",
};

/** Etiqueta de alcance regional para títulos globales. */
export const REGION_SCOPE_LABEL = "Oriente Maya de Yucatán";

/** Compatibilidad de enlaces previos: un único filtro territorial explícito. */
export function destinationSearch(search: Record<string, unknown>): { destino?: string } {
  const value = search.destino ?? search.destination;
  return typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.trim())
    ? { destino: value.trim() }
    : {};
}

export function isExperienceCategory(slug: string): boolean {
  return ["experiencias", "experiencias-tours", "tours"].includes(slug.toLowerCase());
}

/** Contextual catalog links retain scope; explicitly global links remain global. */
export function withDestinationContext(href: string, destino?: string | null, global = false): string {
  if (!destino || global || !href.startsWith("/") || href.startsWith("//")) return href;
  const url = new URL(href, "https://navigation.invalid");
  const path = url.pathname.replace(/\/$/, "");
  if (!["/hoteles", "/restaurantes", "/experiencias", "/eventos", "/rutas", "/lugares", "/que-hacer", "/promociones", "/casas-de-vacaciones"].includes(path) && !path.startsWith("/oriente-maya/categoria/")) return href;
  if (url.searchParams.has("destino") || url.searchParams.has("destination")) return href;
  url.searchParams.set("destino", destino);
  return `${url.pathname}${url.search}${url.hash}`;
}

export function destinationFromLocation(pathname: string, search: Record<string, unknown>): string | null {
  const explicit = destinationSearch(search).destino;
  const slug = pathname.match(/^\/oriente-maya\/([^/?#]+)/)?.[1];
  return slug && !["categoria", "destinos"].includes(slug) ? slug : explicit ?? null;
}

/**
 * Ancestros territoriales de una categoría global. El destino sólo se
 * añade cuando la entrada real del usuario lo declara (`?destino=`).
 */
export function categoryAncestors(
  destino: string | undefined | null,
  destinationLabel: (slug: string) => string,
) {
  return [
    REGION_ANCESTOR,
    ...(destino
      ? [
          {
            kind: "destination" as const,
            slug: destino,
            label: destinationLabel(destino),
            href: `/oriente-maya/${destino}`,
          },
        ]
      : []),
  ];
}
