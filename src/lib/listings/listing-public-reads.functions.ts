/**
 * G8-R1 · R1-A · Lectura canónica única de los listados turísticos
 * (siete familias desde v1.1.0 · G4-PLACES).
 *
 * Reutiliza EXCLUSIVAMENTE las consultas productivas vigentes
 * (`listMarketplaceBusinesses`, `listPublishedEvents`,
 * `listPublishedPlaces`, `listPublishedDestinations`) y las proyecta al
 * DTO público único. No crea backend nuevo, no escribe, no modifica
 * estado editorial y no introduce fixtures.
 */
import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { listMarketplaceBusinesses } from "@/lib/catalog/marketplace-reads.functions";
import { listPublishedEvents } from "@/lib/events/public-reads.functions";
import { listPublishedPlaces } from "@/lib/places/place-public-reads.functions";
import { listPublishedDestinations } from "@/lib/cms/public-reads.functions";
import {
  buildPublicListing,
  isListingFamilyId,
  listingFamilyContract,
  mergeListingCards,
  isCenotePlace,
  type ListingFamilyId,
  type PublicDestinationZone,
  type PublicListingDTO,
} from "./listing-public-contract";
import {
  getListingFamilyTaxonomy,
  type ListingFamilyTaxonomyResult,
} from "./listing-family-taxonomy.functions";
import { placeToTourismCard } from "@/lib/experience-builder/adapters/tourism-listing-adapters";

export interface GetPublicListingInput {
  family: ListingFamilyId;
  destino?: string | null;
  /**
   * Sólo superficies internas de revisión (`/lovable/*`, noindex): permite
   * mostrar portadas conceptuales temporales aún no aprobadas. Las lecturas
   * públicas jamás lo activan.
   */
  previewMedia?: boolean;
}

async function listPublishedZones(
  destinationSlug: string | null,
): Promise<PublicDestinationZone[]> {
  if (!destinationSlug) return [];
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return [];
  const client = createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client
    .from("destination_zones")
    .select("id, slug, name, description, destinations!inner(slug)")
    .eq("status", "published")
    .is("deleted_at", null)
    .eq("destinations.slug", destinationSlug)
    .order("name", { ascending: true });
  if (error) throw new Error(`destination_zones_read_failed: ${error.message}`);
  return (data ?? []).map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description ?? null,
    destinationSlug,
  }));
}

export const getPublicListing = createServerFn({ method: "GET" })
  .inputValidator(
    (data: { family?: unknown; destino?: unknown; previewMedia?: unknown } | undefined) => ({
      family: (isListingFamilyId(data?.family) ? data?.family : "hoteles") as ListingFamilyId,
      destino: typeof data?.destino === "string" && data.destino.trim() ? data.destino : null,
      // Lectura pública: las fotos sin aprobar nunca se firman.
      previewMedia: false as boolean,
    }),
  )
  .handler(async ({ data }): Promise<PublicListingDTO> => {
    if (data.previewMedia) return readPublicListing(data);
    return deferListingCardMedia(await readMemoizedListing(data));
  });

function readMemoizedListing(data: {
  family: ListingFamilyId;
  destino: string | null;
  previewMedia: boolean;
}): Promise<PublicListingDTO> {
  return import("@/lib/cache/public-read-memo").then(({ publicReadMemo }) =>
    publicReadMemo(`public-listing:territorial-v2:${data.family}:${data.destino ?? "*"}`, () =>
      readPublicListing(data),
    ),
  );
}

/** Tarjetas que viajan completas en la primera carga (igual al primer bloque visible). */
export const LISTING_FIRST_PAINT_CARDS = 12;
const DEFERRABLE_FAMILIES = new Set<ListingFamilyId>([
  "hoteles",
  "restaurantes",
  "casas-de-vacaciones",
  "experiencias",
]);

/**
 * Estilo Airbnb: sólo el primer bloque lleva todas las versiones de su foto;
 * el resto conserva nombre, filtros, mapa y foto original, y el listado pide
 * sus versiones optimizadas por id justo antes de mostrarlas. El orden, la
 * visibilidad y los filtros no cambian.
 */
export function deferListingCardMedia(dto: PublicListingDTO): PublicListingDTO {
  if (!DEFERRABLE_FAMILIES.has(dto.family as ListingFamilyId)) return dto;
  const deferred: string[] = [];
  const items = dto.items.map((item, index) => {
    if (index < LISTING_FIRST_PAINT_CARDS || !item.mediaAsset?.variants?.length) return item;
    deferred.push(item.id);
    return { ...item, mediaAsset: { ...item.mediaAsset, variants: [] } };
  });
  return deferred.length ? { ...dto, items, deferredMediaIds: deferred } : dto;
}

/** Versiones de foto de las tarjetas diferidas, leídas de la misma copia guardada. */
export const getPublicListingCardMedia = createServerFn({ method: "GET" })
  .inputValidator(
    (data: { family?: unknown; destino?: unknown; ids?: unknown } | undefined) => ({
      family: (isListingFamilyId(data?.family) ? data?.family : "hoteles") as ListingFamilyId,
      destino: typeof data?.destino === "string" && data.destino.trim() ? data.destino : null,
      ids: Array.isArray(data?.ids)
        ? data.ids.filter((id): id is string => typeof id === "string").slice(0, 48)
        : [],
    }),
  )
  .handler(async ({ data }) => {
    const wanted = new Set(data.ids);
    const out: Record<string, NonNullable<PublicListingDTO["items"][number]["mediaAsset"]>> = {};
    if (!wanted.size) return out;
    const dto = await readMemoizedListing({ ...data, previewMedia: false });
    for (const item of dto.items) {
      if (wanted.has(item.id) && item.mediaAsset) out[item.id] = item.mediaAsset;
    }
    return out;
  });

async function readPublicListing(data: {
  family: ListingFamilyId;
  destino: string | null;
  previewMedia: boolean;
}): Promise<PublicListingDTO> {
  {
    const contract = listingFamilyContract(data.family);

    if (data.family === "experiencias") {
      const { listExperiencesListing } = await import("@/lib/experiences/experience-public-reads.server");
      return (await listExperiencesListing({ destino: data.destino })).dto;
    }

    if (contract.source === "businesses") {
      // Lote 3C — la pertenencia categoría→familia se administra en CMS.
      // Si el CMS respondió, su declaración es autoritativa (aunque esté
      // vacía). El contrato sólo actúa como fallback si la lectura falló.
      const [businesses, taxonomy] = await Promise.all([
        listMarketplaceBusinesses().catch(() => []),
        getListingFamilyTaxonomy().catch(
          (): ListingFamilyTaxonomyResult => ({
            available: false,
            taxonomy: {},
          }),
        ),
      ]);
      return buildPublicListing({
        family: contract.id,
        destino: data.destino,
        businesses,
        categorySlugs: taxonomy.available ? (taxonomy.taxonomy[contract.id] ?? []) : undefined,
      });
    }

    if (contract.source === "events") {
      const events = await listPublishedEvents({
        data: { upcomingOnly: true, limit: 60 },
      }).catch(() => []);
      return buildPublicListing({ family: contract.id, destino: data.destino, events });
    }

    if (contract.source === "places") {
      const [places, businesses] = await Promise.all([listPublishedPlaces({
        data: { destinationSlug: data.destino, previewMedia: data.previewMedia },
      }).catch(() => []), listMarketplaceBusinesses().catch(() => [])]);
      return buildPublicListing({ family: contract.id, destino: data.destino, places, businesses });
    }

    const [destinations, events, businesses, places, taxonomy, zones, experiences] = await Promise.all([
      listPublishedDestinations().catch(() => []),
      listPublishedEvents({ data: { upcomingOnly: true, limit: 24 } }).catch(() => []),
      listMarketplaceBusinesses().catch(() => []),
      listPublishedPlaces({ data: { destinationSlug: data.destino, previewMedia: false } }).catch(
        () => [],
      ),
      getListingFamilyTaxonomy().catch(
        (): ListingFamilyTaxonomyResult => ({ available: false, taxonomy: {} }),
      ),
      listPublishedZones(data.destino).catch(() => []),
      import("@/lib/experiences/experience-public-reads.server").then(({ listExperiencesListing }) => listExperiencesListing({ destino: data.destino })),
    ]);
    const experienceSlugs = new Set(
      taxonomy.available
        ? (taxonomy.taxonomy.experiencias ?? [])
        : listingFamilyContract("experiencias").categorySlugs,
    );
    return buildPublicListing({
      family: contract.id,
      destino: data.destino,
      destinations,
      events,
      businesses: businesses.filter((business) => experienceSlugs.has(business.category_slug) || business.category_slug === "cenotes"),
      places,
      zones,
      experienceCards: experiences.dto.items,
    });
  }
}

/**
 * Listado Premium de empresas para CUALQUIER categoría publicada en CMS
 * (cenotes, artesanías, transporte, cultura…). Usa la misma autoridad
 * visual que hoteles/restaurantes: no existe render alternativo.
 *
 * - `destino` nulo ⇒ alcance regional (Oriente Maya) con filtro por destino.
 * - `destino` presente ⇒ alcance del destino, con filtro por zonas.
 */
export const getPublicBusinessCategoryListing = createServerFn({ method: "GET" })
  .inputValidator(
    (data: { categorySlug?: unknown; categoryLabel?: unknown; destino?: unknown } | undefined) => ({
      categorySlug:
        typeof data?.categorySlug === "string" && data.categorySlug.trim()
          ? data.categorySlug.trim().toLowerCase()
          : "",
      categoryLabel:
        typeof data?.categoryLabel === "string" && data.categoryLabel.trim()
          ? data.categoryLabel.trim()
          : "",
      destino: typeof data?.destino === "string" && data.destino.trim() ? data.destino : null,
    }),
  )
  .handler(async ({ data }): Promise<PublicListingDTO> => {
    if (!data.categorySlug) {
      return buildPublicListing({ family: "empresas", destino: data.destino, categorySlugs: [] });
    }

    const [businesses, places, destinations] = await Promise.all([
      listMarketplaceBusinesses().catch(() => []),
      data.categorySlug === "cenotes"
        ? listPublishedPlaces({ data: { destinationSlug: data.destino, previewMedia: false } }).catch(() => [])
        : Promise.resolve([]),
      listPublishedDestinations().catch(() => []),
    ]);
    const destinationNames = new Map(destinations.map((d) => [d.slug, d.name]));
    const dto = buildPublicListing({
      family: "empresas",
      destino: data.destino,
      businesses,
      categorySlugs: [data.categorySlug],
      destinationLabelOf: (slug) => destinationNames.get(slug) ?? slug,
    });

    const label = data.categoryLabel || dto.label;
    const scope = dto.destinationLabel ?? "el Oriente Maya de Yucatán";

    return {
      ...dto,
      items: mergeListingCards(dto.items, places.filter(isCenotePlace).map(placeToTourismCard)),
      label,
      route: data.destino
        ? `/oriente-maya/${data.destino}/${data.categorySlug}`
        : `/oriente-maya/categoria/${data.categorySlug}`,
      hero: {
        ...dto.hero,
        title: dto.destinationLabel
          ? `${label} en ${dto.destinationLabel}`
          : `${label} del Oriente Maya`,
        subtitle: `Selección editorial de ${label.toLowerCase()} en ${scope}.`,
      },
      emptyMessage: `Aún no hay ${label.toLowerCase()} publicados en ${scope}.`,
    };
  });

/**
 * Resolución pública de una categoría empresarial del CMS para el listado
 * regional `/oriente-maya/categoria/:categoria`. No inventa categorías:
 * devuelve `null` cuando el slug no existe en `business_categories`.
 */
export const resolvePublicBusinessCategory = createServerFn({ method: "GET" })
  .inputValidator((data: { categorySlug?: unknown } | undefined) => ({
    categorySlug:
      typeof data?.categorySlug === "string" && /^[a-z0-9][a-z0-9-]{0,199}$/.test(data.categorySlug)
        ? data.categorySlug
        : "",
  }))
  .handler(async ({ data }): Promise<{ slug: string; label: string } | null> => {
    if (!data.categorySlug) return null;
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) return null;
    const sb = createClient<Database>(url, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    });
    const { data: cat } = await sb
      .from("business_categories")
      .select("slug, name")
      .ilike("slug", data.categorySlug)
      .maybeSingle();
    if (!cat) return null;
    return { slug: String(cat.slug).toLowerCase(), label: cat.name as string };
  });
