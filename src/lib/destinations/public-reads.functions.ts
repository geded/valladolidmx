/**
 * Public reads for /oriente-maya/{slug} destination page.
 * Reads destinations enriched in DB (Fase 4.1b). Media is exposed only
 * after passing the G8-M1 public accreditation policy; otherwise the
 * caller receives no image and renders the neutral Editorial marker.
 */
import type { MapPinCategory } from "@/lib/maps/marker-clusters";
import { selectInChunks } from "@/lib/catalog/chunk-ids";
import { createServerFn } from "@tanstack/react-start";
import type {
  MarketplaceBusinessCard,
  MarketplaceProductCard,
} from "@/lib/catalog/marketplace-reads.functions";
import type { PublicEventCard } from "@/lib/events/public-reads.functions";
import {
  nextEventOccurrence,
  normalizeExceptionDates,
  normalizeScheduleTimes,
} from "@/lib/events/recurrence";
import type { PublicMediaAttribution } from "@/lib/media/public-attribution";
import { PUBLIC_BUSINESS_ELIGIBILITY_EQ } from "@/lib/omxds/public-eligibility";
import { signedUrlMemo } from "@/lib/media/signed-url-memo";

export interface PublicDestinationDTO {
  /** UUID canónico. Siempre presente en lecturas productivas; opcional en previews históricos. */
  id?: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  highlights: string[];
  hero_palette: "territorio" | "selva" | "cenote" | "atardecer" | null;
  hero_url: string | null;
  /**
   * G8-F1D · Atribución acreditada de la portada (ALT, caption,
   * crédito, naturaleza). Campo aditivo: `null` cuando no hay medio.
   */
  hero_media?: PublicMediaAttribution | null;
  latitude: number | null;
  longitude: number | null;
}

export const getPublicDestinationBySlug = createServerFn({ method: "GET" })
  .inputValidator((input: { slug: string }) => {
    if (!input || typeof input.slug !== "string" || !/^[a-z0-9-]{1,80}$/.test(input.slug)) {
      throw new Error("Invalid slug");
    }
    return input;
  })
  .handler(async ({ data }): Promise<PublicDestinationDTO | null> => {
    const { createClient } = await import("@supabase/supabase-js");
    const url = process.env.SUPABASE_URL!;
    const publishable = process.env.SUPABASE_PUBLISHABLE_KEY!;
    const sb = createClient(url, publishable, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: row, error } = await sb
      .from("destinations")
      .select(
        "id, slug, name, tagline, description, highlights, hero_palette, latitude, longitude, hero_media_id, media_assets:hero_media_id ( id, storage_bucket, storage_path, alt_text, alt_text_ai, alt_text_source, review_state, title, caption, credit, metadata, status, deleted_at, is_demo_seed, pipeline_status, width, height, original_checksum )",
      )
      .eq("slug", data.slug)
      .maybeSingle();
    if (error) {
      console.error("[getPublicDestinationBySlug] read error", error);
      return null;
    }
    if (!row) return null;

    let hero_url: string | null = null;
    let hero_media: PublicMediaAttribution | null = null;
    const media = (
      row as unknown as {
        media_assets?: {
          id?: string;
          storage_bucket: string;
          storage_path: string;
          alt_text?: string | null;
          alt_text_ai?: string | null;
          alt_text_source?: string | null;
          review_state?: string | null;
          status?: string | null;
          deleted_at?: string | null;
          is_demo_seed?: boolean | null;
          pipeline_status?: string | null;
          width?: number | null;
          height?: number | null;
          original_checksum?: string | null;
          title?: string | null;
          caption?: string | null;
          credit?: string | null;
          metadata?: Record<string, unknown> | null;
        } | null;
      }
    ).media_assets;
    const { isAccreditedDestinationMedia } = await import("./public-media-policy");
    if (media?.storage_bucket && media?.storage_path && isAccreditedDestinationMedia(media)) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: signed, error: signErr } = await signedUrlMemo(
        supabaseAdmin,
        media.storage_bucket,
        media.storage_path,
        60 * 60,
      );
      if (signErr) console.error("[getPublicDestinationBySlug] sign error", signErr);
      hero_url = signed?.signedUrl ?? null;
      if (hero_url) {
        const { resolveMediaAlt } = await import("@/lib/media/resolve-alt");
        const meta = (media.metadata ?? {}) as Record<string, unknown>;
        const alt = resolveMediaAlt(media, { fallback: "" });
        const vb = await import("@/lib/media/variant-bundles.server");
        const bundles =
          media.id && (await vb.shouldServePublicVariants())
            ? await vb.attachReadyVariants([
                {
                  id: media.id,
                  file_url: hero_url,
                  width: media.width ?? null,
                  height: media.height ?? null,
                  pipeline_status: media.pipeline_status ?? null,
                },
              ])
            : {};
        hero_media = {
          asset: media.id ? bundles[media.id] : undefined,
          mediaAssetId: media.id ?? null,
          url: hero_url,
          role: "cover",
          sortOrder: 0,
          alt: alt.length > 0 ? alt : null,
          caption: media.caption?.trim() || null,
          credit: media.credit?.trim() || null,
          aiGenerated: meta.ai_generated === true,
          conceptual: meta.conceptual === true,
          documentary: meta.documentary === true,
          temporary: meta.temporary === true,
          focal: readFocal(meta.focal),
        };
      }
    }

    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      tagline: row.tagline ?? null,
      description: row.description ?? null,
      highlights: Array.isArray(row.highlights) ? (row.highlights as string[]) : [],
      hero_palette: (row.hero_palette as PublicDestinationDTO["hero_palette"]) ?? null,
      hero_url,
      hero_media,
      latitude: row.latitude ?? null,
      longitude: row.longitude ?? null,
    };
  });

export interface DestinationRelatedDTO {
  /** Published categories before the destination's visual sample is selected. */
  availableCategorySlugs?: string[];
  hoteles: MarketplaceBusinessCard[];
  restaurantes: MarketplaceBusinessCard[];
  experiencias: MarketplaceBusinessCard[];
  otras: MarketplaceBusinessCard[];
  productos: MarketplaceProductCard[];
  eventos: PublicEventCard[];
}

/* ------------------------------------------------------------------ *
 * U-VISUAL · V4.2 — Datos para el bloque `vmx.experience.map` en la
 * superficie de destino. Se lee `business_locations` de todos los
 * negocios publicados asociados al destino y se proyectan como puntos
 * territoriales. Compatibilidad Evolutiva: función nueva, no modifica
 * `getDestinationRelated`.
 * ------------------------------------------------------------------ */
/**
 * Tope de empresas leídas por destino (página, mapa). Valladolid arranca con
 * ~200; 1,000 es el máximo de una consulta del backend.
 */
export const DESTINATION_BUSINESS_SCAN_LIMIT = 1000;

export interface DestinationMapPointDTO {
  id: string;
  kind: "business" | "place";
  lat: number;
  lng: number;
  title: string;
  subtitle: string | null;
  href: string | null;
  thumbUrl: string | null;
  badge: string | null;
  priceLabel: string | null;
  /** Familia visible del pin (ícono y filtro encima del mapa). */
  category: MapPinCategory;
  /** Pin dorado (palanca `golden_pin` del paquete vigente). */
  featured: boolean;
}

/** Familia visible del pin según la categoría principal de la empresa. */
export function mapPinCategoryForBusiness(categorySlug: string): MapPinCategory {
  if (HOTEL_CATS.has(categorySlug)) return "hotel";
  if (RESTO_CATS.has(categorySlug)) return "restaurante";
  if (CASA_CATS.has(categorySlug)) return "casa";
  if (EXP_CATS.has(categorySlug)) return "experiencia";
  return "otro";
}

export const getDestinationMapPoints = createServerFn({ method: "GET" })
  .inputValidator((input: { slug: string }) => {
    if (!input || typeof input.slug !== "string" || !/^[a-z0-9-]{1,80}$/.test(input.slug)) {
      throw new Error("Invalid slug");
    }
    return input;
  })
  .handler(async ({ data }): Promise<DestinationMapPointDTO[]> => {
    const { createClient } = await import("@supabase/supabase-js");
    const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    // H2·P1 — Un solo roundtrip: filtramos por `destinations.slug` vía
    // inner join en lugar de resolver `destination_id` en dos pasos.
    const { data: rows, error } = await sb
      .from("businesses")
      .select(
        "id, slug, display_name, tagline, status, deleted_at, business_locations!inner(latitude, longitude, address_line1, is_primary), destinations!inner(id, slug), business_categories!businesses_primary_category_id_fkey ( slug )",
      )
      .eq("destinations.slug", data.slug)
      .eq("status", "published")
      .is("deleted_at", null)
      // G8-R1-F1I-R1 · DEF-F1I-001 — elegibilidad pública (autoridad única).
      .eq(...PUBLIC_BUSINESS_ELIGIBILITY_EQ)
      .limit(DESTINATION_BUSINESS_SCAN_LIMIT);
    if (error || !rows) return [];
    /* Pin dorado: sólo paquetes vigentes con la palanca `golden_pin`. */
    const goldenIds = new Set<string>();
    const vizRows = await selectInChunks<Record<string, unknown>>(
      rows.map((r) => r.id as string),
      (chunk) =>
        sb
          .from("business_effective_visibility")
          .select("business_id, levers, is_default")
          .in("business_id", chunk),
    );
    for (const v of vizRows) {
      const levers = (v.levers as Record<string, unknown> | null) ?? {};
      if (v.is_default !== true && levers.golden_pin === true) goldenIds.add(String(v.business_id));
    }
    const points: DestinationMapPointDTO[] = [];
    for (const row of rows) {
      const locs = (row.business_locations ?? []) as Array<{
        latitude: number | null;
        longitude: number | null;
        address_line1: string | null;
        is_primary: boolean | null;
      }>;
      const primary = locs.find((l) => l.is_primary) ?? locs[0];
      if (!primary || primary.latitude == null || primary.longitude == null) continue;
      points.push({
        id: row.id as string,
        kind: "business",
        lat: Number(primary.latitude),
        lng: Number(primary.longitude),
        title: (row.display_name as string) ?? "",
        subtitle: primary.address_line1 ?? (row.tagline as string | null) ?? null,
        href: `/negocio/${row.slug}`,
        thumbUrl: null,
        badge: null,
        priceLabel: null,
        category: mapPinCategoryForBusiness(
          ((row as { business_categories?: { slug?: unknown } | null }).business_categories
            ?.slug as string | undefined) ?? "",
        ),
        featured: goldenIds.has(row.id as string),
      });
    }
    /* Lugares y sitios de interés publicados del mismo destino. */
    const destId = (rows[0] as { destinations?: { id?: unknown } | null } | undefined)?.destinations
      ?.id;
    const destinationId =
      typeof destId === "string"
        ? destId
        : ((await sb.from("destinations").select("id").eq("slug", data.slug).maybeSingle()).data
            ?.id ?? null);
    if (destinationId) {
      const { data: places } = await sb
        .from("points_of_interest")
        .select("id, slug, name, short_description, latitude, longitude")
        .eq("destination_id", destinationId)
        .eq("status", "published")
        .is("deleted_at", null)
        .not("latitude", "is", null)
        .not("longitude", "is", null)
        .order("name", { ascending: true })
        .limit(DESTINATION_BUSINESS_SCAN_LIMIT);
      for (const p of places ?? []) {
        points.push({
          id: p.id as string,
          kind: "place",
          lat: Number(p.latitude),
          lng: Number(p.longitude),
          title: (p.name as string) ?? "",
          subtitle: (p.short_description as string | null) ?? null,
          href: `/oriente-maya/${data.slug}/lugares/${p.slug as string}`,
          thumbUrl: null,
          badge: null,
          priceLabel: null,
          category: "lugar",
          featured: false,
        });
      }
    }
    return points;
  });

/* ------------------------------------------------------------------ *
 * U-VISUAL · V4.2 — Galería del destino (Airbnb-style). Lee
 * `destination_media` firmando URLs desde el bucket privado.
 * ------------------------------------------------------------------ */
export const getDestinationGalleryUrls = createServerFn({ method: "GET" })
  .inputValidator((input: { slug: string }) => {
    if (!input || typeof input.slug !== "string" || !/^[a-z0-9-]{1,80}$/.test(input.slug)) {
      throw new Error("Invalid slug");
    }
    return input;
  })
  .handler(async ({ data }): Promise<string[]> => {
    const { createClient } = await import("@supabase/supabase-js");
    const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    // H2·P1 — Un solo roundtrip vía inner-join sobre `destinations.slug`.
    const { data: rows, error } = await sb
      .from("destination_media")
      .select(
        "sort_order, media_assets:media_asset_id ( id, storage_bucket, storage_path, alt_text, alt_text_ai, alt_text_source, review_state, title, caption, credit, metadata, status, deleted_at, is_demo_seed, pipeline_status, width, height, original_checksum ), destinations!inner(slug)",
      )
      .eq("destinations.slug", data.slug)
      .order("sort_order", { ascending: true })
      .limit(12);
    if (error || !rows) return [];
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // H2·P1 — Firma en paralelo. Antes: N storage.createSignedUrl
    // secuenciales; hoy: una sola oleada Promise.all.
    const signed = await Promise.all(
      rows.map(async (r) => {
        const m = (
          r as unknown as {
            media_assets?: {
              id: string;
              storage_bucket: string;
              storage_path: string;
              width: number | null;
              height: number | null;
              pipeline_status: string | null;
            } | null;
          }
        ).media_assets;
        if (!m?.storage_bucket || !m?.storage_path) return null;
        // Misma política que la galería atribuida: sólo medios acreditados se firman.
        const { isAccreditedDestinationMedia } = await import("./public-media-policy");
        if (!isAccreditedDestinationMedia(m as never)) return null;
        const { data: s } = await signedUrlMemo(
          supabaseAdmin,
          m.storage_bucket,
          m.storage_path,
          60 * 60,
        );
        return s?.signedUrl ?? null;
      }),
    );
    return signed.filter((u): u is string => Boolean(u));
  });

/* ------------------------------------------------------------------ *
 * G8-F1D · DEF-G8F-02 — Lectura pública ACREDITADA de los medios del
 * destino. Devuelve, además de la URL, la identidad del activo y su
 * metadata de atribución (ALT, caption, crédito, naturaleza) para que
 * la superficie pública deje de generar ALT genéricos.
 *
 * Compatibilidad: función nueva y aditiva. `getDestinationGalleryUrls`
 * permanece intacta para los consumidores existentes. No sustituye
 * URLs, no cambia relaciones y no escribe datos.
 * ------------------------------------------------------------------ */
export const getDestinationGalleryMedia = createServerFn({ method: "GET" })
  .inputValidator((input: { slug: string }) => {
    if (!input || typeof input.slug !== "string" || !/^[a-z0-9-]{1,80}$/.test(input.slug)) {
      throw new Error("Invalid slug");
    }
    return input;
  })
  .handler(async ({ data }): Promise<PublicMediaAttribution[]> => {
    const { createClient } = await import("@supabase/supabase-js");
    const { resolveMediaAlt } = await import("@/lib/media/resolve-alt");
    const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: rows, error } = await sb
      .from("destination_media")
      .select(
        "role, sort_order, media_asset_id, media_assets:media_asset_id ( id, storage_bucket, storage_path, alt_text, alt_text_ai, alt_text_source, review_state, title, caption, credit, metadata, status, deleted_at, is_demo_seed, pipeline_status, width, height, original_checksum ), destinations!inner(slug)",
      )
      .eq("destinations.slug", data.slug)
      .order("sort_order", { ascending: true })
      .limit(12);
    if (error || !rows) return [];
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const bases: import("@/lib/media/variant-bundles.server").AssetBaseForVariants[] = [];
    const resolved = await Promise.all(
      rows.map(async (r) => {
        const row = r as unknown as {
          role: string | null;
          sort_order: number | null;
          media_asset_id: string | null;
          media_assets?: {
            id: string;
            storage_bucket: string;
            storage_path: string;
            alt_text: string | null;
            alt_text_ai: string | null;
            alt_text_source: string | null;
            review_state: string | null;
            status: string | null;
            deleted_at: string | null;
            is_demo_seed: boolean | null;
            pipeline_status: string | null;
            width: number | null;
            height: number | null;
            original_checksum: string | null;
            title: string | null;
            caption: string | null;
            credit: string | null;
            metadata: Record<string, unknown> | null;
          } | null;
        };
        const m = row.media_assets;
        if (!m?.storage_bucket || !m?.storage_path) return null;
        const { isAccreditedDestinationMedia } = await import("./public-media-policy");
        if (!isAccreditedDestinationMedia(m)) return null;
        const { data: s } = await signedUrlMemo(
          supabaseAdmin,
          m.storage_bucket,
          m.storage_path,
          60 * 60,
        );
        if (!s?.signedUrl) return null;
        const meta = (m.metadata ?? {}) as Record<string, unknown>;
        const alt = resolveMediaAlt(m, { fallback: "" });
        bases.push({
          id: m.id,
          file_url: s.signedUrl,
          width: m.width ?? null,
          height: m.height ?? null,
          pipeline_status: m.pipeline_status,
        });
        const item: PublicMediaAttribution = {
          mediaAssetId: m.id ?? row.media_asset_id ?? null,
          url: s.signedUrl,
          role: row.role ?? null,
          sortOrder: row.sort_order ?? null,
          alt: alt.length > 0 ? alt : null,
          caption: typeof m.caption === "string" && m.caption.trim() ? m.caption.trim() : null,
          credit: typeof m.credit === "string" && m.credit.trim() ? m.credit.trim() : null,
          aiGenerated: meta.ai_generated === true,
          conceptual: meta.conceptual === true,
          documentary: meta.documentary === true,
          temporary: meta.temporary === true,
        };
        return item;
      }),
    );
    const items = resolved.filter((x): x is PublicMediaAttribution => x !== null);
    const vb = await import("@/lib/media/variant-bundles.server");
    if (await vb.shouldServePublicVariants()) {
      const bundles = await vb.attachReadyVariants(bases);
      for (const item of items)
        if (item.mediaAssetId && bundles[item.mediaAssetId])
          item.asset = bundles[item.mediaAssetId];
    }
    return items;
  });

const HOTEL_CATS = new Set(["hoteles", "hospedaje"]);
const CASA_CATS = new Set([
  "casas-de-vacaciones",
  "casas-vacacionales",
  "villas",
  "rentas-vacacionales",
  "airbnb",
  "casas",
]);
const RESTO_CATS = new Set(["restaurantes", "gastronomia"]);
const EXP_CATS = new Set(["experiencias", "experiencias-tours", "tours"]);

/**
 * getDestinationRelated — Devuelve empresas y productos publicados
 * asociados a un destino, agrupados por categoría. Reutiliza el mismo
 * publishable client (anon + RLS) y proyecta sólo columnas seguras.
 * No introduce backend nuevo: consulta directa a `businesses`/`products`
 * con los mismos filtros públicos que `listMarketplaceBusinesses`.
 */
export const getDestinationRelated = createServerFn({ method: "GET" })
  .inputValidator((input: { slug: string }) => {
    if (!input || typeof input.slug !== "string" || !/^[a-z0-9-]{1,80}$/.test(input.slug)) {
      throw new Error("Invalid slug");
    }
    return input;
  })
  .handler(async ({ data }): Promise<DestinationRelatedDTO> => {
    const { createClient } = await import("@supabase/supabase-js");
    const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const empty: DestinationRelatedDTO = {
      hoteles: [],
      restaurantes: [],
      experiencias: [],
      otras: [],
      productos: [],
      eventos: [],
    };
    const { data: dest, error: dErr } = await sb
      .from("destinations")
      .select("id, slug")
      .eq("slug", data.slug)
      .maybeSingle();
    if (dErr || !dest) return empty;

    // H2·P1 — Overrides, businesses y events son independientes entre
    // sí: sólo dependen de `dest.id`. Se lanzan en paralelo.
    const [overridesRes, bizRes, evsRes] = await Promise.all([
      sb
        .from("related_overrides")
        .select("related_entity_type, related_entity_id, mode")
        .eq("entity_type", "destination")
        .eq("entity_id", dest.id)
        .eq("surface", "destination-detail"),
      sb
        .from("businesses")
        .select(
          "id, slug, display_name, tagline, verified, status, deleted_at, business_categories!businesses_primary_category_id_fkey ( slug )",
        )
        .eq("destination_id", dest.id)
        .eq("status", "published")
        .is("deleted_at", null)
        // G8-R1-F1I-R1 · DEF-F1I-001 — elegibilidad pública (autoridad única).
        .eq(...PUBLIC_BUSINESS_ELIGIBILITY_EQ)
        .order("display_name", { ascending: true })
        .limit(DESTINATION_BUSINESS_SCAN_LIMIT),
      sb
        .from("events")
        .select(
          "id, slug, title, summary, starts_at, ends_at, venue_name, is_free, destination_id, recurrence_frequency, recurrence_interval, recurrence_weekdays, recurrence_until, schedule_times, exception_dates, event_timezone",
        )
        .eq("status", "published")
        .is("deleted_at", null)
        .eq("destination_id", dest.id)

        .order("starts_at", { ascending: true })
        .limit(100),
    ]);
    const overridesRows = overridesRes.data;
    const biz = bizRes.data;
    const bErr = bizRes.error;
    const evs = evsRes.data;
    const eErr = evsRes.error;
    const hidden = {
      business: new Set<string>(),
      product: new Set<string>(),
      event: new Set<string>(),
    };
    const pinnedIds = {
      business: [] as string[],
      product: [] as string[],
      event: [] as string[],
    };
    for (const o of overridesRows ?? []) {
      const t = o.related_entity_type as "business" | "product" | "event" | "destination";
      if (t === "destination") continue;
      if (o.mode === "hide") hidden[t].add(o.related_entity_id as string);
      else if (o.mode === "pin") pinnedIds[t].push(o.related_entity_id as string);
    }
    if (bErr) {
      console.error("[getDestinationRelated] biz", bErr);
      return empty;
    }

    const cards: MarketplaceBusinessCard[] = (biz ?? [])
      .map((row) => {
        const cat = (row.business_categories as { slug?: unknown } | null)?.slug;
        return {
          id: row.id,
          slug: row.slug,
          display_name: row.display_name,
          tagline: row.tagline ?? "",
          verified: Boolean(row.verified),
          destination_slug: dest.slug,
          category_slug: typeof cat === "string" ? cat : "",
        };
      })
      .filter((c) => !hidden.business.has(c.id));
    const grouped: DestinationRelatedDTO = {
      hoteles: [],
      restaurantes: [],
      experiencias: [],
      otras: [],
      productos: [],
      eventos: [],
    };
    const bizById = new Map(cards.map((c) => [c.id, c] as const));
    grouped.availableCategorySlugs = [...new Set(cards.map((card) => card.category_slug))];
    for (const c of cards) {
      if (HOTEL_CATS.has(c.category_slug)) grouped.hoteles.push(c);
      else if (RESTO_CATS.has(c.category_slug)) grouped.restaurantes.push(c);
      else if (EXP_CATS.has(c.category_slug)) grouped.experiencias.push(c);
      else grouped.otras.push(c);
    }
    // Pins de empresa → prepend a `otras` (categoría agnóstica en superficie destino).
    if (pinnedIds.business.length > 0) {
      const pinnedBiz: MarketplaceBusinessCard[] = [];
      const pinnedSet = new Set<string>();
      for (const id of pinnedIds.business) {
        const c = bizById.get(id);
        if (c && !pinnedSet.has(id)) {
          pinnedBiz.push(c);
          pinnedSet.add(id);
        }
      }
      if (pinnedBiz.length > 0) {
        grouped.otras = [...pinnedBiz, ...grouped.otras.filter((c) => !pinnedSet.has(c.id))];
      }
    }

    const bizIds = cards.map((c) => c.id);
    // H2·P1 — business_media, products (y en cascada product_media)
    // son independientes. Se lanzan business_media y products en
    // paralelo; product_media entra en su propia oleada al conocer
    // prodIds.
    // Row types locales como `any`: preserva el shape con embeddings
    // que devuelve PostgREST sin re-tipar cada campo. El DTO final se
    // construye/tipifica más abajo (MarketplaceProductCard).
    /* eslint-disable @typescript-eslint/no-explicit-any */
    let bmedia: any[] | null = null;
    let prods: any[] | null = null;
    let pErr: unknown = null;
    /* eslint-enable @typescript-eslint/no-explicit-any */
    if (bizIds.length > 0) {
      /* Lotes de ids: con cientos de empresas por destino un solo `.in()`
         alarga demasiado la consulta. Cada empresa cae completa en un lote,
         así que el orden de sus portadas se conserva. */
      let prodsFailed = false;
      const [bmediaRows, prodRows] = await Promise.all([
        selectInChunks<Record<string, unknown>>(bizIds, (chunk) =>
          sb
            .from("business_media")
            .select(
              "business_id, role, sort_order, media_assets:media_assets ( id, storage_bucket, storage_path, width, height, pipeline_status )",
            )
            .in("business_id", chunk)
            .eq("role", "cover")
            .order("sort_order", { ascending: true }),
        ),
        selectInChunks<Record<string, unknown>>(bizIds, async (chunk) => {
          const res = await sb
            .from("products")
            .select(
              "id, slug, name, tagline, product_type, price_amount, price_currency, business_id, conversion_mode, primary_action_label, secondary_action_mode, secondary_action_label, accepts_online_payment, requires_availability, visibility_level, status, deleted_at",
            )
            .in("business_id", chunk)
            .eq("status", "published")
            .is("deleted_at", null)
            .order("name", { ascending: true })
            .limit(24);
          if (res.error) prodsFailed = true;
          return res;
        }),
      ]);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      bmedia = bmediaRows as any[];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      prods = (prodRows as any[])
        .sort((a, b) => String(a.name).localeCompare(String(b.name), "es"))
        .slice(0, 24);
      pErr = prodsFailed && prodRows.length === 0 ? new Error("products_failed") : null;
    }

    /* La página del destino muestra pocas tarjetas por sección: se eligen
       con los paquetes de visibilidad y destacados vigentes, y sólo esas
       viajan a la página (la lista completa vive en «Ver hoteles», etc.). */
    if (bizIds.length > 0) {
      const [vizRows, spotRows] = await Promise.all([
        selectInChunks<Record<string, unknown>>(bizIds, (chunk) =>
          sb
            .from("business_effective_visibility")
            .select("business_id, levers, is_default")
            .in("business_id", chunk),
        ).catch(() => [] as Record<string, unknown>[]),
        selectInChunks<Record<string, unknown>>(bizIds, (chunk) =>
          sb.from("active_founder_spotlights").select("business_id, boost").in("business_id", chunk),
        ).catch(() => [] as Record<string, unknown>[]),
      ]);
      const boostById = new Map<string, number>();
      for (const v of vizRows) {
        if (v.is_default === true) continue;
        const levers = (v.levers as Record<string, unknown> | null) ?? {};
        const boost = Number(levers.discovery_boost ?? levers.search_weight ?? 0);
        if (Number.isFinite(boost) && boost > 0) boostById.set(String(v.business_id), boost);
      }
      const spotlighted = new Set(spotRows.map((r) => String(r.business_id)));
      const withCover = new Set((bmedia ?? []).map((r) => String(r.business_id)));
      const { pickDestinationSection, destinationSectionSeed } = await import(
        "@/lib/destinations/destination-rail-order"
      );
      const seed = destinationSectionSeed(dest.slug);
      const describe = (c: MarketplaceBusinessCard) => ({
        id: c.id,
        hasCover: withCover.has(c.id),
        visibilityBoost: boostById.get(c.id) ?? 0,
        pinned: spotlighted.has(c.id),
      });
      grouped.hoteles = pickDestinationSection(grouped.hoteles, describe, seed);
      grouped.restaurantes = pickDestinationSection(grouped.restaurantes, describe, seed);
      grouped.experiencias = pickDestinationSection(grouped.experiencias, describe, seed);
      // Los fijados por el editor en este destino conservan su lugar al frente.
      const editorPinned = new Set(pinnedIds.business);
      const pinnedHead = grouped.otras.filter((c) => editorPinned.has(c.id));
      grouped.otras = [
        ...pinnedHead,
        ...pickDestinationSection(
          grouped.otras.filter((c) => !editorPinned.has(c.id)),
          describe,
          seed,
        ),
      ];
      const kept = new Set(
        [...grouped.hoteles, ...grouped.restaurantes, ...grouped.experiencias, ...grouped.otras].map(
          (c) => c.id,
        ),
      );
      bmedia = (bmedia ?? []).filter((r) => kept.has(String(r.business_id)));
    }

    if (bizIds.length > 0 && bmedia && bmedia.length > 0) {
      {
        try {
          const seen = new Set<string>();
          const first = bmedia.filter((r) => {
            const bid = r.business_id as string;
            if (seen.has(bid)) return false;
            seen.add(bid);
            return true;
          });
          const bases: import("@/lib/media/variant-bundles.server").AssetBaseForVariants[] = [];
          const idByBusiness = new Map<string, string>();
          type CoverAsset = {
            id: string;
            storage_bucket: string;
            storage_path: string;
            width: number | null;
            height: number | null;
            pipeline_status: string | null;
          } | null;
          const assetOf = (r: unknown) => (r as { media_assets?: CoverAsset }).media_assets ?? null;
          // Una sola firma por bucket en lugar de una petición por foto.
          const signer = await import("@/lib/media/batch-sign.server");
          const signedByKey = await signer.signStorageObjects(
            first.flatMap((r) => {
              const a = assetOf(r);
              return a ? [{ bucket: a.storage_bucket, path: a.storage_path }] : [];
            }),
          );
          const signed = first.map((r) => {
            const a = assetOf(r);
            if (!a) return { id: r.business_id as string, url: null as string | null };
            const url =
              signedByKey.get(
                signer.storageObjectKey({ bucket: a.storage_bucket, path: a.storage_path }),
              ) ?? null;
            if (url) {
              idByBusiness.set(String(r.business_id), a.id);
              bases.push({
                id: a.id,
                file_url: url,
                width: a.width,
                height: a.height,
                pipeline_status: a.pipeline_status,
              });
            }
            return { id: r.business_id as string, url };
          });
          const byBiz = new Map(signed.map((x) => [x.id, x.url] as const));
          const vb = await import("@/lib/media/variant-bundles.server");
          const bundles = (await vb.shouldServePublicVariants())
            ? await vb.attachReadyVariants(bases)
            : {};
          const patchCover = (c: MarketplaceBusinessCard) => ({
            ...c,
            cover_url: byBiz.get(c.id) ?? null,
            cover_asset: bundles[idByBusiness.get(c.id) ?? ""],
          });
          grouped.hoteles = grouped.hoteles.map(patchCover);
          grouped.restaurantes = grouped.restaurantes.map(patchCover);
          grouped.experiencias = grouped.experiencias.map(patchCover);
          grouped.otras = grouped.otras.map(patchCover);
          for (const [bid, url] of byBiz)
            bizById.set(bid, { ...(bizById.get(bid) as MarketplaceBusinessCard), cover_url: url });
        } catch (e) {
          console.warn("[getDestinationRelated] biz cover sign failed", e);
        }
      }
    }

    if (bizIds.length > 0 && !pErr && prods) {
      {
        grouped.productos = prods
          .filter((p) => !hidden.product.has(p.id as string))
          .map((p) => {
            const parent = bizById.get(p.business_id as string);
            return {
              id: p.id,
              slug: p.slug,
              name: p.name,
              tagline: p.tagline ?? "",
              product_type: String(p.product_type),
              price_amount: p.price_amount,
              price_currency: p.price_currency,
              business_slug: parent?.slug ?? "",
              business_name: parent?.display_name ?? "",
              conversion_mode: String(
                (p as Record<string, unknown>).conversion_mode ?? "informacion",
              ),
              primary_action_label:
                ((p as Record<string, unknown>).primary_action_label as string | null) ?? null,
              secondary_action_mode:
                ((p as Record<string, unknown>).secondary_action_mode as string | null) ?? null,
              secondary_action_label:
                ((p as Record<string, unknown>).secondary_action_label as string | null) ?? null,
              accepts_online_payment: Boolean(
                (p as Record<string, unknown>).accepts_online_payment,
              ),
              requires_availability: Boolean((p as Record<string, unknown>).requires_availability),
              visibility_level: String(
                (p as Record<string, unknown>).visibility_level ?? "standard",
              ),
              cover_url: null,
            };
          });
        // Covers de productos (product_media role=cover) + fallback a la portada del negocio.
        const prodIds = grouped.productos.map((p) => p.id);
        if (prodIds.length > 0) {
          const { data: pmedia } = await sb
            .from("product_media")
            .select(
              "product_id, role, sort_order, media_assets:media_assets ( id, storage_bucket, storage_path, width, height, pipeline_status )",
            )
            .in("product_id", prodIds)
            .eq("role", "cover")
            .order("sort_order", { ascending: true });
          const byProd = new Map<string, string | null>();
          const idByProduct = new Map<string, string>();
          const productBases: import("@/lib/media/variant-bundles.server").AssetBaseForVariants[] =
            [];
          if (pmedia && pmedia.length > 0) {
            try {
              const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
              const seen = new Set<string>();
              const first = pmedia.filter((r) => {
                const pid = r.product_id as string;
                if (seen.has(pid)) return false;
                seen.add(pid);
                return true;
              });
              const signed = await Promise.all(
                first.map(async (r) => {
                  const a = (
                    r as unknown as {
                      media_assets?: {
                        id: string;
                        storage_bucket: string;
                        storage_path: string;
                        width: number | null;
                        height: number | null;
                        pipeline_status: string | null;
                      } | null;
                    }
                  ).media_assets;
                  if (!a) return { id: r.product_id as string, url: null as string | null };
                  const { data: s } = await signedUrlMemo(
                    supabaseAdmin,
                    a.storage_bucket,
                    a.storage_path,
                    3600,
                  );
                  if (s?.signedUrl) {
                    idByProduct.set(String(r.product_id), a.id);
                    productBases.push({
                      id: a.id,
                      file_url: s.signedUrl,
                      width: a.width,
                      height: a.height,
                      pipeline_status: a.pipeline_status,
                    });
                  }
                  return { id: r.product_id as string, url: s?.signedUrl ?? null };
                }),
              );
              for (const { id, url } of signed) byProd.set(id, url);
            } catch (e) {
              console.warn("[getDestinationRelated] product cover sign failed", e);
            }
          }
          const vb = await import("@/lib/media/variant-bundles.server");
          const bundles = (await vb.shouldServePublicVariants())
            ? await vb.attachReadyVariants(productBases)
            : {};
          grouped.productos = grouped.productos.map((p) => {
            const own = byProd.get(p.id) ?? null;
            if (own)
              return { ...p, cover_url: own, cover_asset: bundles[idByProduct.get(p.id) ?? ""] };
            // Fallback: usar la portada del negocio dueño.
            const parent = grouped.hoteles
              .concat(grouped.restaurantes, grouped.experiencias, grouped.otras)
              .find((b) => b.slug === p.business_slug);
            return { ...p, cover_url: parent?.cover_url ?? null, cover_asset: parent?.cover_asset };
          });
        }
        if (pinnedIds.product.length > 0) {
          const byId = new Map(grouped.productos.map((c) => [c.id, c] as const));
          const pinnedCards = pinnedIds.product
            .map((id) => byId.get(id))
            .filter(Boolean) as typeof grouped.productos;
          const pinnedSet = new Set(pinnedCards.map((c) => c.id));
          grouped.productos = [
            ...pinnedCards,
            ...grouped.productos.filter((c) => !pinnedSet.has(c.id)),
          ];
        }
      }
    }

    if (!eErr && evs) {
      grouped.eventos = evs
        .filter((e) => !hidden.event.has(e.id as string))
        .map<PublicEventCard | null>((e) => {
          const scheduleTimes = normalizeScheduleTimes(e.schedule_times);
          const exceptionDates = normalizeExceptionDates(e.exception_dates);
          const next = nextEventOccurrence({
            starts_at: e.starts_at as string,
            ends_at: e.ends_at as string | null,
            recurrence_frequency: e.recurrence_frequency as
              | "daily"
              | "weekly"
              | "monthly"
              | "yearly"
              | null,
            recurrence_interval: e.recurrence_interval as number,
            recurrence_weekdays: e.recurrence_weekdays as number[],
            recurrence_until: e.recurrence_until as string | null,
            schedule_times: scheduleTimes,
            exception_dates: exceptionDates,
            event_timezone: e.event_timezone as string,
          });
          if (!next) return null;
          return {
            id: e.id as string,
            slug: e.slug as string,
            title: e.title as string,
            summary: (e.summary as string | null) ?? null,
            starts_at: next.startsAt,
            ends_at: e.recurrence_frequency ? null : ((e.ends_at as string | null) ?? null),
            venue_name: (e.venue_name as string | null) ?? null,
            is_free: Boolean(e.is_free),
            destination_slug: dest.slug,
            destination_name: null,
            filter_attributes: {},
            latitude: null,
            longitude: null,
            cover_url: null,
            recurrence_frequency:
              (e.recurrence_frequency as "daily" | "weekly" | "monthly" | "yearly" | null) ?? null,
            recurrence_interval: Number(e.recurrence_interval ?? 1),
            recurrence_weekdays: (e.recurrence_weekdays as number[]) ?? [],
            recurrence_until: (e.recurrence_until as string | null) ?? null,
            schedule_times: scheduleTimes,
            exception_dates: exceptionDates,
            event_timezone: (e.event_timezone as string | null) ?? "America/Merida",
          } satisfies PublicEventCard;
        })
        .filter((event): event is PublicEventCard => event !== null)
        .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime())
        .slice(0, 6);
      if (pinnedIds.event.length > 0) {
        const byId = new Map(grouped.eventos.map((c) => [c.id, c] as const));
        const pinnedCards = pinnedIds.event
          .map((id) => byId.get(id))
          .filter(Boolean) as typeof grouped.eventos;
        const pinnedSet = new Set(pinnedCards.map((c) => c.id));
        grouped.eventos = [...pinnedCards, ...grouped.eventos.filter((c) => !pinnedSet.has(c.id))];
      }
    }
    return grouped;
  });

function readFocal(v: unknown): { x: number; y: number } | null {
  if (!v || typeof v !== "object") return null;
  const { x, y } = v as { x?: unknown; y?: unknown };
  return typeof x === "number" && typeof y === "number" ? { x, y } : null;
}
