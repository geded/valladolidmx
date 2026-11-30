import { readExperienceDetails } from "@/lib/experiences/experience-details";
/**
 * marketplace/marketplace-reads.functions.ts — Lecturas públicas SSR
 * para la Vitrina del Marketplace (Ola 4 · Etapa 1).
 *
 * Reglas (Plan 14.40):
 *  - Server publishable client (anon, RLS aplica como anon).
 *  - NO usa requireSupabaseAuth: rutas públicas SSR sin sesión.
 *  - NO usa supabaseAdmin: las políticas TO anon ya autorizan la lectura.
 *  - Sólo proyecta columnas seguras necesarias para el render público.
 *  - Sin escrituras, sin RPCs; sin cambios al modelo de dominio.
 */
import { businessAllowsOnlineSale } from "@/lib/commerce/online-sales-rules";
import { fetchPublicOnlineSales } from "@/lib/commerce/online-sales-public.server";
import { selectInChunks } from "@/lib/catalog/chunk-ids";
import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { resolveBusinessPlanTier } from "@/lib/plans/plans-catalog";
import { resolveMediaAlt, type MediaLocale } from "@/lib/media/resolve-alt";
import { PUBLIC_BUSINESS_ELIGIBILITY_EQ } from "@/lib/omxds/public-eligibility";
import {
  attributeValues,
  normalizeFilterAttributes,
  type TourismFilterAttributes,
} from "@/lib/business-attributes/types";
import { signedUrlMemo, signedUrlsMemo } from "@/lib/media/signed-url-memo";

function publicClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("missing_supabase_public_env");
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}

export interface MarketplaceBusinessCard {
  id: string;
  slug: string;
  display_name: string;
  tagline: string;
  destination_slug: string;
  category_slug: string;
  verified: boolean;
  /** URL firmada de la portada oficial (business_media role=cover). */
  cover_url?: string | null;
  cover_asset?: import("@/lib/media/resolve-source").MediaAssetInput;
  /** Coordenadas primarias — para el bloque `vmx.experience.map`. */
  latitude?: number | null;
  longitude?: number | null;
  address_line1?: string | null;
  /** Ola 7.4.a · Paquete de visibilidad efectivo (null si sólo tiene el básico por defecto). */
  visibility_plan_slug?: string | null;
  visibility_plan_name?: string | null;
  visibility_badge_variant?: string | null;
  visibility_boost?: number;
  /** Pin dorado en mapas (palanca `golden_pin` del paquete vigente). */
  golden_pin?: boolean;
  /** Ola 7.8 · Spotlight manual del Founder. */
  spotlight_headline?: string | null;
  spotlight_boost?: number;
  /** Atributos confirmados y administrables usados por filtros territoriales. */
  filter_attributes?: TourismFilterAttributes;
}

export interface MarketplaceProductCard {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  product_type: string;
  price_amount: number | null;
  price_currency: string;
  business_slug: string;
  business_name: string;
  conversion_mode: string;
  primary_action_label: string | null;
  secondary_action_mode: string | null;
  secondary_action_label: string | null;
  accepts_online_payment: boolean;
  requires_availability: boolean;
  visibility_level: string;
  /** URL firmada de la portada oficial (product_media role=cover). */
  cover_url?: string | null;
  cover_asset?: import("@/lib/media/resolve-source").MediaAssetInput;
}

export interface MarketplacePromotionCard {
  id: string;
  slug: string;
  title: string;
  description: string;
  discount_percent: number | null;
  starts_at: string | null;
  ends_at: string | null;
  business_slug: string;
  business_name: string;
}

export interface MarketplaceBusinessDetail extends MarketplaceBusinessCard {
  description: string;
  /**
   * Lote 3C — familia de listado declarada en CMS
   * (`business_categories.listing_family_key`). Autoridad única para elegir
   * la superficie vertical de la ficha; `null` = el CMS no la declara.
   */
  category_family_key?: string | null;
  /** Plan comercial contratado. Resuelto vía Catálogo Central de Planes. */
  plan_tier: "free" | "starter" | "pro" | "premium";
  products: MarketplaceProductCard[];
  promotions: MarketplacePromotionCard[];
  primary_contact?: {
    type: string;
    value: string;
    label: string | null;
  } | null;
  primary_location?: {
    label: string | null;
    address_line1: string | null;
    address_line2: string | null;
    latitude: number | null;
    longitude: number | null;
  } | null;
  /**
   * I4-A/B/C · Governed Source Reconciliation (18.51). Distingue el
   * dato publicado real del dato demo del Studio. Sólo `published`
   * puede alimentar el binding gobernado `geography.location`.
   */
  provenance?: "published" | "demo";
  /**
   * Reputación acreditada de la ficha (`reviews`, subject_kind = business,
   * status = published). `null` = la empresa aún no tiene reseñas publicadas;
   * la superficie omite la sección de reputación. Nunca se inventan datos.
   */
  reviews?: MarketplaceBusinessReviews | null;
  /**
   * Atributos turísticos administrables de la empresa
   * (`businesses.filter_attributes`) resueltos contra el catálogo activo de
   * su familia (`tourism_attribute_definitions/_options`). Sólo claves con
   * valor real y opción activa; nunca se inventan datos ni se muestran
   * claves crudas.
   */
  attributes?: BusinessAttributeItem[];
  /**
   * Fotografías administradas en CMS (`business_media` → `media_assets`),
   * ya firmadas. Sólo medios publicados y no eliminados; nunca placeholders.
   */
  media?: MarketplaceBusinessMediaItem[];
  /**
   * Carta publicada (`business_menu_items` disponibles de una empresa
   * publicada), en el orden del editor. Precio sólo de referencia.
   */
  menu?: MarketplaceMenuItem[];
  /** Fase 2 · la empresa tiene «Pedidos para recoger» activado en su página. */
  menu_ordering?: boolean;
}

/** Platillo o bebida de la carta pública. */
export interface MarketplaceMenuItem {
  /** Identidad del platillo (sólo se usa para pedir en línea). */
  id?: string;
  section: string;
  name: string;
  description: string | null;
  price_amount: number | null;
  price_currency: string;
  tags: string[];
}

/** Lectura de la carta publicada (RLS: empresa publicada + platillo disponible). */
export async function readPublishedMenu(
  supabase: { from: (t: string) => any },
  businessId: string,
): Promise<MarketplaceMenuItem[]> {
  try {
    const { data } = await supabase
      .from("business_menu_items")
      .select("id, section, name, description, price_amount, price_currency, tags")
      .eq("business_id", businessId)
      .eq("is_available", true)
      .order("section_order", { ascending: true })
      .order("sort_order", { ascending: true })
      .limit(400);
    return ((data ?? []) as Array<Record<string, unknown>>).map((r) => ({
      ...(typeof r["id"] === "string" ? { id: r["id"] } : {}),
      section: String(r["section"] ?? "Carta"),
      name: String(r["name"] ?? ""),
      description: typeof r["description"] === "string" ? r["description"] : null,
      price_amount:
        r["price_amount"] === null || r["price_amount"] === undefined
          ? null
          : Number(r["price_amount"]),
      price_currency: String(r["price_currency"] ?? "MXN"),
      tags: Array.isArray(r["tags"]) ? (r["tags"] as unknown[]).map(String) : [],
    }));
  } catch {
    return [];
  }
}

/** Medio CMS de una empresa (portada o galería) con URL firmada. */
export interface MarketplaceBusinessMediaItem {
  role: string;
  url: string;
  alt: string | null;
  /** H3·A4 (aditivo): identidad del asset. */
  assetId?: string;
  /** H3·A4 (aditivo): asset + variantes `ready` para `resolveMediaSource()`. */
  asset?: import("@/lib/media/resolve-source").MediaAssetInput;
}

/** Atributo administrable resuelto (misma forma que el de producto). */
export type BusinessAttributeItem = ProductAttributeItem;

export interface MarketplaceBusinessReviewItem {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  language: string;
  author_display_name: string | null;
  verified_source: string | null;
  published_at: string | null;
  helpful_count: number;
  business_response: string | null;
  business_response_at: string | null;
}

export interface MarketplaceBusinessReviews {
  count: number;
  average: number;
  verified_count: number;
  distribution: Record<"1" | "2" | "3" | "4" | "5", number>;
  items: MarketplaceBusinessReviewItem[];
}

export interface MarketplaceSearchHit {
  product_id: string;
  product_slug: string;
  product_name: string;
  product_tagline: string;
  product_type: string;
  price_amount: number | null;
  price_currency: string;
  business_id: string;
  business_slug: string;
  business_name: string;
  destination_slug: string;
  category_slug: string;
}

export interface MarketplaceSearchResult {
  items: MarketplaceSearchHit[];
  total: number;
  limit: number;
  offset: number;
}

/* ------------------------------------------------------------------ *
 * Product Detail (US-R3 · Sub-ola 2.3a — Product Surface v1)
 * ------------------------------------------------------------------ */

export interface ProductMediaItem {
  asset?: import("@/lib/media/resolve-source").MediaAssetInput;
  id: string;
  role: "cover" | "gallery" | string;
  url: string | null;
  alt: string | null;
  width: number | null;
  height: number | null;
  sort_order: number;
}

export interface ProductBusinessContext {
  id: string;
  slug: string;
  display_name: string;
  tagline: string;
  verified: boolean;
  destination_slug: string;
  category_slug: string;
  plan_tier: "free" | "starter" | "pro" | "premium";
  primary_contact: { type: string; value: string; label: string | null } | null;
  primary_location: {
    label: string | null;
    address_line1: string | null;
    address_line2: string | null;
    latitude: number | null;
    longitude: number | null;
  } | null;
  /**
   * Logotipo firmado de la empresa operadora (`business_media` role `logo`).
   * Opcional: `null` cuando la empresa aún no lo tiene cargado en CMS.
   */
  logo_url?: string | null;
  logo_asset?: import("@/lib/media/resolve-source").MediaAssetInput;
}

export interface ProductFaqItem {
  id: string;
  question: string;
  answer: string;
  position: number;
}

export interface ProductReviewItem {
  id: string;
  author_display_name: string;
  rating: number;
  title: string | null;
  body: string;
  published_at: string | null;
  language: string | null;
  visit_type: string | null;
  verified_source:
    | "verified_purchase"
    | "managed_visit"
    | "verified_visit"
    | "declared_visitor"
    | null;
  business_response: string | null;
  business_response_at: string | null;
}

export interface ProductReviewStats {
  count: number;
  average: number;
  verifiedCount: number;
  distribution: Record<"1" | "2" | "3" | "4" | "5", number>;
}

export interface MarketplaceProductDetail {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  product_type: string;
  price_amount: number | null;
  price_currency: string;
  conversion_mode: string;
  primary_action_label: string | null;
  secondary_action_mode: string | null;
  secondary_action_label: string | null;
  accepts_online_payment: boolean;
  requires_availability: boolean;
  visibility_level: string;
  /** Duración publicada por la empresa (minutos). */
  duration_minutes: number | null;
  /** Aforo máximo publicado. */
  capacity: number | null;
  /** Contrato operativo de venta directa (CV4.1). Sin él no hay "Reservar". */
  direct_sale: {
    enabled: boolean;
    price_amount: number | null;
    price_currency: string | null;
    min_lead_hours: number | null;
    max_quantity: number | null;
    cancellation_policy: string | null;
    terms: string | null;
  };
  cover_url: string | null;
  cover_asset?: import("@/lib/media/resolve-source").MediaAssetInput;
  media: ProductMediaItem[];
  business: ProductBusinessContext;
  related: MarketplaceProductCard[];
  promotions: MarketplacePromotionCard[];
  reviews: ProductReviewItem[];
  review_stats: ProductReviewStats;
  faqs: ProductFaqItem[];
  /**
   * Lote 3E · Atributos turísticos administrables del producto
   * (`products.filter_attributes`) resueltos contra el catálogo activo de la
   * familia correspondiente (`tourism_attribute_definitions/_options`).
   * Sólo se listan claves con valor real; los valores sin opción activa se
   * omiten. Vacío cuando el producto no tiene atributos capturados.
   */
  attributes: ProductAttributeItem[];
  /** Etiqueta editorial de tipo (`metadata.category_label`) si la empresa la capturó. */
  category_label: string | null;
  /** Detalles de confianza capturados en el CMS (`metadata.experience_details`). */
  experience_details?: import("@/lib/experiences/experience-details").ExperienceDetails;
  effective_location: ProductBusinessContext["primary_location"];
}

export interface ProductAttributeItem {
  key: string;
  label: string;
  /** Grupo de filtro del catálogo (`zone|primary|secondary|profile|policy|commercial`). */
  filter_group: string;
  values: Array<{ value: string; label: string }>;
}

/** Familia del catálogo de atributos turísticos que gobierna cada tipo de producto. */
const PRODUCT_TYPE_ATTRIBUTE_FAMILY: Record<string, string> = {
  experiencia: "experiencias",
  tour: "experiencias",
  evento: "eventos",
  hotel: "hoteles",
  restaurante: "restaurantes",
};

/**
 * Resuelve `products.filter_attributes` contra el catálogo activo. Sólo
 * conserva claves definidas y valores con opción activa; nunca completa.
 */
function resolveProductAttributes(
  raw: unknown,
  definitions: Array<Record<string, unknown>>,
): ProductAttributeItem[] {
  const values = normalizeFilterAttributes(raw);
  const out: ProductAttributeItem[] = [];
  for (const definition of definitions) {
    const key = String(definition.attribute_key ?? "");
    if (!key) continue;
    const selected = attributeValues(values[key]);
    if (!selected.length) continue;
    const options = ((definition.tourism_attribute_options ?? []) as Array<Record<string, unknown>>)
      .filter((option) => option.active !== false)
      .map((option) => ({
        value: String(option.value),
        label: String(option.label),
        sort_order: Number(option.sort_order ?? 0),
      }))
      .sort((a, b) => a.sort_order - b.sort_order);
    const resolved = options
      .filter((option) => selected.includes(option.value))
      .map((option) => ({ value: option.value, label: option.label }));
    if (!resolved.length) continue;
    out.push({
      key,
      label: String(definition.label ?? key),
      filter_group: String(definition.filter_group ?? "secondary"),
      values: resolved,
    });
  }
  return out;
}

/**
 * getMarketplaceProductBySlug — Detalle público de un producto publicado.
 * Join a empresa padre (contexto mínimo: contacto + ubicación pública),
 * portada + galería (via product_media/media_assets con signed URLs),
 * promociones vigentes de la empresa, reviews aprobadas, FAQs
 * publicadas y hasta 6 productos relacionados de la misma empresa.
 *
 * - Publishable client + RLS TO anon (products/product_media/promotions
 *   /reviews/faqs ya tienen policies TO anon SELECT filtradas por
 *   status='published').
 * - Signed URLs de media se firman server-side con supabaseAdmin
 *   (import dentro del handler) porque el bucket `products` es privado.
 * - Sólo columnas seguras. Sin escrituras. Sin PII.
 */
export const getMarketplaceProductBySlug = createServerFn({ method: "GET" })
  .inputValidator((input: { slug: string; locale?: string }) => {
    if (
      !input ||
      typeof input.slug !== "string" ||
      input.slug.length === 0 ||
      input.slug.length > 200
    ) {
      throw new Error("invalid_slug");
    }
    return {
      slug: input.slug,
      locale: typeof input.locale === "string" ? input.locale.toLowerCase().slice(0, 2) : "es",
    };
  })
  .handler(async ({ data }): Promise<MarketplaceProductDetail | null> => {
    const supabase = publicClient();
    const locale = (data.locale as MediaLocale) ?? "es";
    const { data: prod, error } = await supabase
      .from("products")
      .select(
        "id, slug, name, tagline, description, product_type, price_amount, price_currency, status, deleted_at, conversion_mode, primary_action_label, secondary_action_mode, secondary_action_label, accepts_online_payment, requires_availability, visibility_level, business_id, location_id, duration_minutes, capacity, direct_sale_enabled, direct_sale_price_amount, direct_sale_currency, direct_sale_min_lead_hours, direct_sale_max_quantity, direct_sale_cancellation_policy, direct_sale_terms, filter_attributes, metadata",
      )
      .eq("slug", data.slug)
      .eq("status", "published")
      .is("deleted_at", null)
      .maybeSingle();
    if (error) throw new Error(`marketplace_product_failed: ${error.message}`);
    if (!prod) return null;

    const businessId = prod.business_id as string;
    const pageSaleAllowed = businessAllowsOnlineSale(
      (
        await fetchPublicOnlineSales(
          supabase,
          prod.product_type === "experiencia" ? [] : [businessId],
        )
      ).get(businessId) ?? null,
      String(prod.product_type),
      "pagina",
    );
    const attributeFamily = PRODUCT_TYPE_ATTRIBUTE_FAMILY[String(prod.product_type)] ?? null;

    const [
      { data: biz, error: bErr },
      { data: mediaRows, error: mErr },
      { data: contacts },
      { data: locations },
      { data: promos },
      { data: reviews },
      { data: faqs },
      { data: relatedRows },
      { data: attributeDefs },
    ] = await Promise.all([
      supabase
        .from("businesses")
        .select(
          "id, slug, display_name, tagline, verified, status, deleted_at, metadata, destinations!businesses_destination_id_fkey ( slug ), business_categories!businesses_primary_category_id_fkey ( slug )",
        )
        .eq("id", businessId)
        .eq("status", "published")
        .is("deleted_at", null)
        // G8-R1-F1I-R1 · lectura de FICHA DIRECTA: no se aplica elegibilidad
        // pública (la ruta sigue respondiendo 200 con `noindex, nofollow`).
        // La elegibilidad sólo gobierna superficies de descubrimiento.
        .maybeSingle(),
      supabase
        .from("product_media")
        .select(
          "id, role, sort_order, media_assets:media_assets ( id, storage_bucket, storage_path, width, height, pipeline_status, alt_text, alt_text_ai, alt_text_source, review_state, title, media_asset_translations ( locale, alt_text, alt_text_ai, source, review_state ) )",
        )
        .eq("product_id", prod.id)
        .order("sort_order", { ascending: true })
        .limit(24),
      supabase
        .from("business_contacts")
        .select("contact_type, value, label, is_public, sort_order, deleted_at")
        .eq("business_id", businessId)
        .eq("is_public", true)
        .is("deleted_at", null)
        .order("sort_order", { ascending: true })
        .limit(4),
      supabase
        .from("business_locations")
        .select("label, address_line1, address_line2, latitude, longitude, is_primary, deleted_at")
        .eq("business_id", businessId)
        .is("deleted_at", null)
        .order("is_primary", { ascending: false }),
      supabase
        .from("promotions")
        .select(
          "id, slug, title, description, discount_percent, starts_at, ends_at, status, deleted_at",
        )
        .eq("business_id", businessId)
        .eq("status", "published")
        .is("deleted_at", null)
        .order("ends_at", { ascending: true, nullsFirst: false })
        .limit(6),
      supabase
        .from("reviews")
        .select(
          "id, author_display_name, rating, title, body, published_at, language, visit_type, verified_source, business_response, business_response_at, status, deleted_at, subject_kind, subject_id",
        )
        .eq("subject_kind", "product")
        .eq("subject_id", prod.id)
        .eq("status", "published")
        .is("deleted_at", null)
        .order("published_at", { ascending: false })
        .limit(20),
      supabase
        .from("faqs")
        .select(
          "id, question, answer, position, status, deleted_at, entity_kind, entity_id, locale",
        )
        .eq("entity_kind", "product")
        .eq("entity_id", prod.id)
        .eq("status", "published")
        .is("deleted_at", null)
        .order("position", { ascending: true })
        .limit(12),
      supabase
        .from("products")
        .select(
          "id, slug, name, tagline, product_type, price_amount, price_currency, status, deleted_at, conversion_mode, primary_action_label, secondary_action_mode, secondary_action_label, accepts_online_payment, requires_availability, visibility_level",
        )
        .eq("business_id", businessId)
        .eq("status", "published")
        .is("deleted_at", null)
        .neq("id", prod.id)
        .order("name", { ascending: true })
        .limit(6),
      // Lote 3E · catálogo activo de la familia del producto (RLS TO anon:
      // `active = true`). Sin familia mapeada no se consulta.
      attributeFamily
        ? supabase
            .from("tourism_attribute_definitions")
            .select(
              "attribute_key, label, filter_group, sort_order, tourism_attribute_options(value,label,sort_order,active)",
            )
            .eq("family_key", attributeFamily)
            .eq("active", true)
            .order("sort_order", { ascending: true })
        : Promise.resolve({ data: null, error: null }),
    ]);

    if (bErr) throw new Error(`marketplace_product_biz_failed: ${bErr.message}`);
    if (mErr) throw new Error(`marketplace_product_media_failed: ${mErr.message}`);

    const attributes = resolveProductAttributes(
      (prod as { filter_attributes?: unknown }).filter_attributes,
      (attributeDefs ?? []) as Array<Record<string, unknown>>,
    );
    const rawMetadata = (prod as { metadata?: unknown }).metadata;
    const categoryLabelRaw =
      rawMetadata && typeof rawMetadata === "object" && !Array.isArray(rawMetadata)
        ? (rawMetadata as Record<string, unknown>).category_label
        : null;
    const categoryLabel =
      typeof categoryLabelRaw === "string" && categoryLabelRaw.trim()
        ? categoryLabelRaw.trim()
        : null;
    if (!biz) return null;

    // Firma de URLs de media (bucket privado). Best-effort: si algún
    // asset no puede firmarse, cae a null y el bloque muestra placeholder.
    let media: ProductMediaItem[] = [];
    const rows = (mediaRows ?? []) as Array<{
      id: string;
      role: string;
      sort_order: number | null;
      media_assets: {
        id: string;
        storage_bucket: string;
        storage_path: string;
        alt_text: string | null;
        alt_text_ai: string | null;
        alt_text_source: string | null;
        review_state: string | null;
        title: string | null;
        width: number | null;
        height: number | null;
        pipeline_status: string | null;
        media_asset_translations?: Array<{
          locale: string;
          alt_text: string | null;
          alt_text_ai: string | null;
          source: string | null;
          review_state: string | null;
        }> | null;
      } | null;
    }>;
    const productFallback = prod.name ?? "";
    if (rows.length > 0) {
      try {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const signed = await Promise.all(
          rows.map(async (r) => {
            const a = r.media_assets;
            if (!a) return { row: r, url: null as string | null };
            const { data: s } = await signedUrlMemo(
              supabaseAdmin,
              a.storage_bucket,
              a.storage_path,
              3600,
            );
            return { row: r, url: s?.signedUrl ?? null };
          }),
        );
        media = signed.map(({ row, url }) => ({
          id: row.id,
          role: row.role,
          url,
          alt: resolveMediaAlt(
            row.media_assets
              ? {
                  ...row.media_assets,
                  translations: row.media_assets.media_asset_translations ?? [],
                }
              : null,
            { locale, fallback: productFallback },
          ),
          width: row.media_assets?.width ?? null,
          height: row.media_assets?.height ?? null,
          sort_order: Number(row.sort_order ?? 0),
        }));
      } catch {
        // Si el admin client no está disponible o storage falla,
        // exponemos la lista sin URLs — la UI muestra placeholder.
        media = rows.map((r) => ({
          id: r.id,
          role: r.role,
          url: null,
          alt: resolveMediaAlt(
            r.media_assets
              ? {
                  ...r.media_assets,
                  translations: r.media_assets.media_asset_translations ?? [],
                }
              : null,
            { locale, fallback: productFallback },
          ),
          width: r.media_assets?.width ?? null,
          height: r.media_assets?.height ?? null,
          sort_order: Number(r.sort_order ?? 0),
        }));
      }
    }

    const vb = await import("@/lib/media/variant-bundles.server");
    if (await vb.shouldServePublicVariants()) {
      const bases = media.flatMap((item) => {
        const a = rows.find((row) => row.id === item.id)?.media_assets;
        return a && item.url
          ? [
              {
                id: a.id,
                file_url: item.url,
                width: a.width,
                height: a.height,
                pipeline_status: a.pipeline_status,
              },
            ]
          : [];
      });
      const bundles = await vb.attachReadyVariants(bases);
      for (const item of media) {
        const id = rows.find((row) => row.id === item.id)?.media_assets?.id;
        if (id && bundles[id]) item.asset = bundles[id];
      }
    }
    const cover = media.find((m) => m.role === "cover") ?? media[0] ?? null;

    /* Logotipo de la empresa operadora (`business_media` role `logo`).
       Es opcional: sin logotipo acreditado la ficha conserva su composición
       actual y jamás se inventa una imagen de marca. */
    let businessLogoUrl: string | null = null;
    let businessLogoAsset: import("@/lib/media/resolve-source").MediaAssetInput | undefined;
    try {
      const { data: logoRow } = await supabase
        .from("business_media")
        .select(
          "media_assets:media_assets ( id, width, height, pipeline_status, storage_bucket, storage_path, status, deleted_at )",
        )
        .eq("business_id", String(biz.id))
        .eq("role", "logo")
        .order("sort_order", { ascending: true })
        .limit(1)
        .maybeSingle();
      const logoAsset = (
        logoRow as {
          media_assets?: {
            id: string;
            width: number | null;
            height: number | null;
            pipeline_status: string | null;
            storage_bucket?: string;
            storage_path?: string;
            status?: string | null;
            deleted_at?: string | null;
          } | null;
        } | null
      )?.media_assets;
      if (logoAsset?.storage_bucket && logoAsset.storage_path && !logoAsset.deleted_at) {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: signedLogo } = await signedUrlMemo(
          supabaseAdmin,
          logoAsset.storage_bucket,
          logoAsset.storage_path,
          3600,
        );
        businessLogoUrl = signedLogo?.signedUrl ?? null;
        if (businessLogoUrl) {
          const vb = await import("@/lib/media/variant-bundles.server");
          if (await vb.shouldServePublicVariants()) {
            const bundles = await vb.attachReadyVariants([
              {
                id: logoAsset.id,
                file_url: businessLogoUrl,
                width: logoAsset.width,
                height: logoAsset.height,
                pipeline_status: logoAsset.pipeline_status,
              },
            ]);
            businessLogoAsset = bundles[logoAsset.id];
          }
        }
      }
    } catch {
      businessLogoUrl = null;
    }

    const destSlug = (biz.destinations as { slug?: unknown } | null)?.slug;
    const catSlug = (biz.business_categories as { slug?: unknown } | null)?.slug;
    const planTier = resolveBusinessPlanTier(
      (biz as { metadata?: Record<string, unknown> | null }).metadata ?? null,
    );

    const contactRows = (contacts ?? []) as Array<{
      contact_type: string;
      value: string;
      label: string | null;
    }>;
    const primaryContact = contactRows[0]
      ? {
          type: contactRows[0].contact_type,
          value: contactRows[0].value,
          label: contactRows[0].label,
        }
      : null;

    const locationRows = (locations ?? []) as Array<{
      id?: string;
      label: string | null;
      address_line1: string | null;
      address_line2: string | null;
      latitude: number | string | null;
      longitude: number | string | null;
    }>;
    const locRow =
      locationRows.find(
        (row) => row.id === (prod as { location_id?: string | null }).location_id,
      ) ??
      locationRows.find((row) => (row as { is_primary?: boolean }).is_primary) ??
      locationRows[0];
    const primaryLocation = locRow
      ? {
          label: locRow.label,
          address_line1: locRow.address_line1,
          address_line2: locRow.address_line2,
          latitude: locRow.latitude !== null ? Number(locRow.latitude) : null,
          longitude: locRow.longitude !== null ? Number(locRow.longitude) : null,
        }
      : null;

    const related: MarketplaceProductCard[] = (
      (relatedRows ?? []) as Array<Record<string, unknown>>
    ).map((p) => ({
      id: String(p.id),
      slug: String(p.slug),
      name: String(p.name),
      tagline: (p.tagline as string) ?? "",
      product_type: String(p.product_type),
      price_amount:
        p.price_amount !== null && p.price_amount !== undefined ? Number(p.price_amount) : null,
      price_currency: String(p.price_currency ?? "MXN"),
      business_slug: biz.slug,
      business_name: biz.display_name,
      conversion_mode: String(p.conversion_mode ?? "informacion"),
      primary_action_label: (p.primary_action_label as string | null) ?? null,
      secondary_action_mode: (p.secondary_action_mode as string | null) ?? null,
      secondary_action_label: (p.secondary_action_label as string | null) ?? null,
      accepts_online_payment: Boolean(p.accepts_online_payment),
      requires_availability: Boolean(p.requires_availability),
      visibility_level: String(p.visibility_level ?? "standard"),
    }));

    return {
      id: prod.id,
      slug: prod.slug,
      name: prod.name,
      tagline: prod.tagline ?? "",
      description: prod.description ?? "",
      product_type: String(prod.product_type),
      price_amount: prod.price_amount !== null ? Number(prod.price_amount) : null,
      price_currency: String(prod.price_currency ?? "MXN"),
      conversion_mode: String((prod as Record<string, unknown>).conversion_mode ?? "informacion"),
      primary_action_label:
        ((prod as Record<string, unknown>).primary_action_label as string | null) ?? null,
      secondary_action_mode:
        ((prod as Record<string, unknown>).secondary_action_mode as string | null) ?? null,
      secondary_action_label:
        ((prod as Record<string, unknown>).secondary_action_label as string | null) ?? null,
      accepts_online_payment: Boolean((prod as Record<string, unknown>).accepts_online_payment),
      requires_availability: Boolean((prod as Record<string, unknown>).requires_availability),
      visibility_level: String((prod as Record<string, unknown>).visibility_level ?? "standard"),
      duration_minutes:
        (prod as Record<string, unknown>).duration_minutes != null
          ? Number((prod as Record<string, unknown>).duration_minutes)
          : null,
      capacity:
        (prod as Record<string, unknown>).capacity != null
          ? Number((prod as Record<string, unknown>).capacity)
          : null,
      direct_sale: {
        // Botón de compra sólo si la empresa tiene ese tipo de venta activado en su página.
        enabled: Boolean((prod as Record<string, unknown>).direct_sale_enabled) && pageSaleAllowed,
        price_amount:
          (prod as Record<string, unknown>).direct_sale_price_amount != null
            ? Number((prod as Record<string, unknown>).direct_sale_price_amount)
            : null,
        price_currency:
          ((prod as Record<string, unknown>).direct_sale_currency as string | null) ?? null,
        min_lead_hours:
          (prod as Record<string, unknown>).direct_sale_min_lead_hours != null
            ? Number((prod as Record<string, unknown>).direct_sale_min_lead_hours)
            : null,
        max_quantity:
          (prod as Record<string, unknown>).direct_sale_max_quantity != null
            ? Number((prod as Record<string, unknown>).direct_sale_max_quantity)
            : null,
        cancellation_policy:
          ((prod as Record<string, unknown>).direct_sale_cancellation_policy as string | null) ??
          null,
        terms: ((prod as Record<string, unknown>).direct_sale_terms as string | null) ?? null,
      },
      cover_url: cover?.url ?? null,
      cover_asset: cover?.asset,
      media,
      business: {
        id: biz.id,
        slug: biz.slug,
        display_name: biz.display_name,
        tagline: biz.tagline ?? "",
        verified: Boolean(biz.verified),
        destination_slug: typeof destSlug === "string" ? destSlug : "",
        category_slug: typeof catSlug === "string" ? catSlug : "",
        plan_tier: planTier,
        primary_contact: primaryContact,
        primary_location: primaryLocation,
        logo_url: businessLogoUrl,
        logo_asset: businessLogoAsset,
      },
      effective_location: primaryLocation,
      related,
      promotions: (promos ?? []).map((p) => ({
        id: p.id as string,
        slug: p.slug as string,
        title: p.title as string,
        description: (p.description as string) ?? "",
        discount_percent: p.discount_percent !== null ? Number(p.discount_percent) : null,
        starts_at: p.starts_at as string | null,
        ends_at: p.ends_at as string | null,
        business_slug: biz.slug,
        business_name: biz.display_name,
      })),
      reviews: (reviews ?? []).map((r) => {
        const row = r as unknown as Record<string, unknown>;
        return {
          id: row.id as string,
          author_display_name: (row.author_display_name as string) ?? "Viajero",
          rating: Number(row.rating ?? 0),
          title: (row.title as string | null) ?? null,
          body: (row.body as string) ?? "",
          published_at: (row.published_at as string | null) ?? null,
          language: (row.language as string | null) ?? null,
          visit_type: (row.visit_type as string | null) ?? null,
          verified_source: (row.verified_source as ProductReviewItem["verified_source"]) ?? null,
          business_response: (row.business_response as string | null) ?? null,
          business_response_at: (row.business_response_at as string | null) ?? null,
        } satisfies ProductReviewItem;
      }),
      review_stats: await (async (): Promise<ProductReviewStats> => {
        const { data: statsRaw } = await supabase.rpc("get_review_stats", {
          _subject_kind: "product",
          _subject_id: prod.id,
        });
        const src = (statsRaw ?? {}) as Record<string, unknown>;
        const dist = (src.distribution ?? {}) as Record<string, unknown>;
        return {
          count: Number(src.count ?? 0),
          average: Number(src.average ?? 0),
          verifiedCount: Number(src.verifiedCount ?? 0),
          distribution: {
            "1": Number(dist["1"] ?? 0),
            "2": Number(dist["2"] ?? 0),
            "3": Number(dist["3"] ?? 0),
            "4": Number(dist["4"] ?? 0),
            "5": Number(dist["5"] ?? 0),
          },
        };
      })(),
      faqs: (faqs ?? []).map((f) => ({
        id: f.id as string,
        question: (f.question as string) ?? "",
        answer: (f.answer as string) ?? "",
        position: Number(f.position ?? 0),
      })),
      attributes,
      category_label: categoryLabel,
      experience_details: readExperienceDetails(rawMetadata),
    };
  });

/**
 * Tope de lectura del listado público de empresas (todos los destinos).
 * Valladolid arranca con ~200 empresas y el Oriente Maya crece; 1,000 es el
 * máximo que devuelve una sola consulta del backend.
 */
export const MARKETPLACE_BUSINESS_SCAN_LIMIT = 1000;

export interface MarketplaceSearchInput {
  q?: string | null;
  destination_slug?: string | null;
  category_slug?: string | null;
  price_min?: number | null;
  price_max?: number | null;
  limit?: number;
  offset?: number;
}

/**
 * listMarketplaceBusinesses — Devuelve empresas publicadas para el
 * listado público del Marketplace. Whitelist estricta de columnas.
 */
/** La zona real (destination_zones) del negocio sustituye la etiqueta de la lista fija. */
function withRealZone(
  attrs: TourismFilterAttributes,
  loc: Record<string, unknown> | null,
): TourismFilterAttributes {
  const z = loc?.destination_zones as { name?: unknown; status?: unknown } | null | undefined;
  if (!z || typeof z.name !== "string" || z.status === "archived") return attrs;
  return { ...attrs, zone: [z.name] } as TourismFilterAttributes;
}

export const listMarketplaceBusinesses = createServerFn({ method: "GET" }).handler(
  async (): Promise<MarketplaceBusinessCard[]> => {
    const supabase = publicClient();
    const selectWithAttributes =
      "id, slug, display_name, tagline, verified, status, deleted_at, filter_attributes, destinations!businesses_destination_id_fkey ( slug ), business_categories!businesses_primary_category_id_fkey ( slug ), business_locations!business_locations_business_id_fkey ( latitude, longitude, address_line1, is_primary, deleted_at, destination_zones ( name, status ) )";
    const legacySelect =
      "id, slug, display_name, tagline, verified, status, deleted_at, destinations!businesses_destination_id_fkey ( slug ), business_categories!businesses_primary_category_id_fkey ( slug ), business_locations!business_locations_business_id_fkey ( latitude, longitude, address_line1, is_primary, deleted_at )";
    const primaryResult = await supabase
      .from("businesses")
      .select(selectWithAttributes)
      .eq("status", "published")
      .is("deleted_at", null)
      // G8-R1-F1I-R1 · DEF-F1I-001 — elegibilidad pública (autoridad única).
      .eq(...PUBLIC_BUSINESS_ELIGIBILITY_EQ)
      .order("display_name", { ascending: true })
      .limit(MARKETPLACE_BUSINESS_SCAN_LIMIT);
    let data: unknown[] | null = primaryResult.data;
    let error = primaryResult.error;
    if (error && /filter_attributes|column .* does not exist/i.test(error.message)) {
      const legacyResult = await supabase
        .from("businesses")
        .select(legacySelect)
        .eq("status", "published")
        .is("deleted_at", null)
        .eq(...PUBLIC_BUSINESS_ELIGIBILITY_EQ)
        .order("display_name", { ascending: true })
        .limit(MARKETPLACE_BUSINESS_SCAN_LIMIT);
      data = legacyResult.data;
      error = legacyResult.error;
    }
    if (error) throw new Error(`marketplace_businesses_failed: ${error.message}`);
    const rows: MarketplaceBusinessCard[] = (data ?? []).map((rawRow) => {
      const row = rawRow as Record<string, unknown>;
      const dest = (row.destinations as { slug?: unknown } | null)?.slug;
      const cat = (row.business_categories as { slug?: unknown } | null)?.slug;
      const locs = (
        (row as { business_locations?: Array<Record<string, unknown>> | null })
          .business_locations ?? []
      ).filter((l) => (l as { deleted_at?: unknown }).deleted_at == null);
      const primary =
        locs.find((l) => (l as { is_primary?: unknown }).is_primary === true) ?? locs[0] ?? null;
      const rawLat = primary ? (primary as { latitude?: unknown }).latitude : null;
      const rawLng = primary ? (primary as { longitude?: unknown }).longitude : null;
      const rawAddr = primary ? (primary as { address_line1?: unknown }).address_line1 : null;
      return {
        id: String(row.id),
        slug: String(row.slug),
        display_name: String(row.display_name),
        tagline: typeof row.tagline === "string" ? row.tagline : "",
        verified: Boolean(row.verified),
        destination_slug: typeof dest === "string" ? dest : "",
        category_slug: typeof cat === "string" ? cat : "",
        latitude: rawLat == null ? null : Number(rawLat),
        longitude: rawLng == null ? null : Number(rawLng),
        address_line1: typeof rawAddr === "string" ? rawAddr : null,
        filter_attributes: withRealZone(
          normalizeFilterAttributes((row as { filter_attributes?: unknown }).filter_attributes),
          primary,
        ),
      };
    });

    // Ola 7.4.a · Enriquecer con plan de visibilidad efectivo
    if (rows.length > 0) {
      const ids = rows.map((r) => r.id);
      const viz = await selectInChunks<Record<string, unknown>>(ids, (chunk) =>
        supabase
          .from("business_effective_visibility")
          .select(
            "business_id, plan_slug, plan_name, badge_variant, levers, base_price_mxn, is_default",
          )
          .in("business_id", chunk),
      );
      const byId = new Map<string, Record<string, unknown>>();
      for (const r of viz) {
        byId.set(String((r as { business_id: string }).business_id), r);
      }
      for (const row of rows) {
        const v = byId.get(row.id);
        if (!v || v.is_default === true) {
          row.visibility_boost = 0;
          continue;
        }
        const levers = (v.levers as Record<string, unknown> | null) ?? {};
        const boost = Number(
          (levers.discovery_boost as number | undefined) ??
            (levers.search_weight as number | undefined) ??
            0,
        );
        row.visibility_plan_slug = (v.plan_slug as string | null) ?? null;
        row.visibility_plan_name = (v.plan_name as string | null) ?? null;
        row.visibility_badge_variant = (v.badge_variant as string | null) ?? null;
        row.visibility_boost = Number.isFinite(boost) ? boost : 0;
        row.golden_pin = levers.golden_pin === true;
      }
      // Ordenar: boost DESC primero, luego alfabético
    }

    // Ola 7.8 · Enriquecer con Founder Spotlight activo
    if (rows.length > 0) {
      const ids = rows.map((r) => r.id);
      const spots = await selectInChunks<Record<string, unknown>>(ids, (chunk) =>
        supabase
          .from("active_founder_spotlights")
          .select("business_id, headline, boost")
          .in("business_id", chunk),
      );
      const spotById = new Map<string, { headline: string | null; boost: number }>();
      for (const s of spots) {
        const r = s as unknown as { business_id: string; headline: string | null; boost: number };
        spotById.set(String(r.business_id), {
          headline: r.headline,
          boost: Number(r.boost ?? 0),
        });
      }
      for (const row of rows) {
        const s = spotById.get(row.id);
        if (!s) continue;
        row.spotlight_headline = s.headline;
        row.spotlight_boost = s.boost;
      }
    }

    /* Portada oficial del CMS (business_media role=cover → media_assets).
       Misma vía canónica que `getDestinationRelated`: el bucket es privado,
       por lo que la URL se firma server-side con el cliente administrativo.
       Best-effort: si no hay portada acreditada, `cover_url` queda en null y
       la tarjeta usa su fallback editorial aprobado. */
    if (rows.length > 0) {
      try {
        const bmedia = await selectInChunks<Record<string, unknown>>(
          rows.map((r) => r.id),
          (chunk) =>
            supabase
              .from("business_media")
              .select(
                "business_id, role, sort_order, media_assets:media_assets ( id, storage_bucket, storage_path, width, height, pipeline_status, alt_text )",
              )
              .in("business_id", chunk)
              .eq("role", "cover")
              .order("sort_order", { ascending: true }),
        );
        if (bmedia && bmedia.length > 0) {
          // Cada empresa cae completa en un solo lote, así que su orden de portada se conserva.
          const seen = new Set<string>();
          const firstPerBusiness = bmedia.filter((r) => {
            const bid = String(r.business_id);
            if (seen.has(bid)) return false;
            seen.add(bid);
            return true;
          });
          const variantBases: import("@/lib/media/variant-bundles.server").AssetBaseForVariants[] =
            [];
          const assetByBusiness = new Map<string, string>();
          type CoverAsset = {
            id: string;
            width: number | null;
            height: number | null;
            pipeline_status: string | null;
            storage_bucket?: string;
            storage_path?: string;
          } | null;
          const signer = await import("@/lib/media/batch-sign.server");
          const signedByKey = await signer.signStorageObjects(
            firstPerBusiness.flatMap((r) => {
              const a = r.media_assets as CoverAsset;
              return a?.storage_bucket && a?.storage_path
                ? [{ bucket: a.storage_bucket, path: a.storage_path }]
                : [];
            }),
          );
          const signed = firstPerBusiness.map((r) => {
            const asset = r.media_assets as CoverAsset;
            if (!asset?.storage_bucket || !asset?.storage_path)
              return [String(r.business_id), null] as const;
            const url =
              signedByKey.get(
                signer.storageObjectKey({ bucket: asset.storage_bucket, path: asset.storage_path }),
              ) ?? null;
            if (url && asset.id) {
              assetByBusiness.set(String(r.business_id), asset.id);
              variantBases.push({
                id: asset.id,
                file_url: url,
                width: asset.width,
                height: asset.height,
                pipeline_status: asset.pipeline_status,
              });
            }
            return [String(r.business_id), url] as const;
          });
          const byBiz = new Map(signed);
          const vb = await import("@/lib/media/variant-bundles.server");
          const bundles = (await vb.shouldServePublicVariants())
            ? await vb.attachReadyVariants(variantBases)
            : {};
          for (const row of rows) {
            row.cover_url = byBiz.get(row.id) ?? null;
            const id = assetByBusiness.get(row.id);
            if (id && bundles[id]) row.cover_asset = bundles[id];
          }
        }
      } catch (e) {
        console.warn("[listMarketplaceBusinesses] cover sign failed", e);
      }
    }

    // Orden orgánico alfabético. La presencia contratada (`visibility_boost`)
    // y los destacados (`spotlight_boost`) NO se suman aquí: cada listado ya
    // filtrado los reparte con `arrangeListing` (1 espacio de cada 4,
    // plan aprobado 2026-09-18), en `buildPublicListing`.
    rows.sort((a, b) => a.display_name.localeCompare(b.display_name, "es"));

    return rows;
  },
);

/**
 * getMarketplaceBusinessBySlug — Detalle público de una empresa con sus
 * productos y promociones publicadas. Lookups acotados (sin N+1).
 */
export const getMarketplaceBusinessBySlug = createServerFn({ method: "GET" })
  .inputValidator((input: { slug: string }) => {
    if (
      !input ||
      typeof input.slug !== "string" ||
      input.slug.length === 0 ||
      input.slug.length > 200
    ) {
      throw new Error("invalid_slug");
    }
    return { slug: input.slug };
  })
  .handler(async ({ data }): Promise<MarketplaceBusinessDetail | null> => {
    const supabase = publicClient();
    const detailSelect =
      "id, slug, display_name, tagline, description, verified, status, deleted_at, metadata, filter_attributes, destinations!businesses_destination_id_fkey ( slug ), business_categories!businesses_primary_category_id_fkey ( slug, listing_family_key )";
    const legacyDetailSelect =
      "id, slug, display_name, tagline, description, verified, status, deleted_at, metadata, destinations!businesses_destination_id_fkey ( slug ), business_categories!businesses_primary_category_id_fkey ( slug )";
    const primaryBusinessResult = await supabase
      .from("businesses")
      .select(detailSelect)
      .eq("slug", data.slug)
      .eq("status", "published")
      .is("deleted_at", null)
      // G8-R1-F1I-R1 · lectura de FICHA DIRECTA: no se aplica elegibilidad
      // pública (la ruta sigue respondiendo 200 con `noindex, nofollow`).
      // La elegibilidad sólo gobierna superficies de descubrimiento.
      .maybeSingle();
    let biz: Record<string, unknown> | null = primaryBusinessResult.data;
    let error = primaryBusinessResult.error;
    if (error && /filter_attributes|column .* does not exist/i.test(error.message)) {
      const legacyResult = await supabase
        .from("businesses")
        .select(legacyDetailSelect)
        .eq("slug", data.slug)
        .eq("status", "published")
        .is("deleted_at", null)
        .maybeSingle();
      biz = legacyResult.data;
      error = legacyResult.error;
    }
    if (error) throw new Error(`marketplace_business_failed: ${error.message}`);
    if (!biz) return null;

    const [
      { data: products, error: pErr },
      { data: promos, error: prErr },
      { data: locations },
      { data: reviewRows },
      { data: businessMedia },
    ] = await Promise.all([
      supabase
        .from("products")
        .select(
          "id, slug, name, tagline, product_type, price_amount, price_currency, status, deleted_at, conversion_mode, primary_action_label, secondary_action_mode, secondary_action_label, accepts_online_payment, requires_availability, visibility_level",
        )
        .eq("business_id", String(biz.id))
        .eq("status", "published")
        .is("deleted_at", null)
        .order("name", { ascending: true })
        .limit(48),
      supabase
        .from("promotions")
        .select(
          "id, slug, title, description, discount_percent, starts_at, ends_at, status, deleted_at",
        )
        .eq("business_id", String(biz.id))
        .eq("status", "published")
        .is("deleted_at", null)
        .order("ends_at", { ascending: true, nullsFirst: false })
        .limit(24),
      supabase
        .from("business_locations")
        .select("label, address_line1, address_line2, latitude, longitude, is_primary, deleted_at")
        .eq("business_id", String(biz.id))
        .is("deleted_at", null)
        .order("is_primary", { ascending: false })
        .limit(1),
      supabase
        .from("reviews")
        .select(
          "id, rating, title, body, language, author_display_name, verified_source, published_at, helpful_count, business_response, business_response_at",
        )
        .eq("subject_kind", "business")
        .eq("subject_id", String(biz.id))
        .eq("status", "published")
        .is("deleted_at", null)
        .order("published_at", { ascending: false, nullsFirst: false })
        .limit(24),
      /* Portada + galería administradas en CMS. La ficha necesita todas las
         fotografías asociadas para su mosaico; sin filas simplemente no se
         renderiza galería (nunca se inventan medios). */
      supabase
        .from("business_media")
        .select(
          "role, sort_order, media_assets:media_assets ( id, storage_bucket, storage_path, alt_text, status, deleted_at, width, height, pipeline_status )",
        )
        .eq("business_id", String(biz.id))
        .order("role", { ascending: true })
        .order("sort_order", { ascending: true })
        .limit(12),
    ]);
    if (pErr) throw new Error(`marketplace_products_failed: ${pErr.message}`);
    if (prErr) throw new Error(`marketplace_promos_failed: ${prErr.message}`);

    /* Reputación acreditada: sólo reseñas publicadas y no eliminadas.
       Sin filas → `null` (la superficie omite la sección). */
    const reviewItems: MarketplaceBusinessReviewItem[] = (
      (reviewRows ?? []) as Array<Record<string, unknown>>
    ).map((r) => ({
      id: String(r.id),
      rating: Number(r.rating ?? 0),
      title: (r.title as string | null) ?? null,
      body: (r.body as string | null) ?? null,
      language: typeof r.language === "string" ? r.language : "es",
      author_display_name: (r.author_display_name as string | null) ?? null,
      verified_source: (r.verified_source as string | null) ?? null,
      published_at: (r.published_at as string | null) ?? null,
      helpful_count: Number(r.helpful_count ?? 0),
      business_response: (r.business_response as string | null) ?? null,
      business_response_at: (r.business_response_at as string | null) ?? null,
    }));
    const reviewsSummary: MarketplaceBusinessReviews | null =
      reviewItems.length > 0
        ? {
            count: reviewItems.length,
            average:
              Math.round(
                (reviewItems.reduce((acc, it) => acc + it.rating, 0) / reviewItems.length) * 10,
              ) / 10,
            verified_count: reviewItems.filter(
              (it) => it.verified_source && it.verified_source !== "declared_visitor",
            ).length,
            distribution: reviewItems.reduce(
              (acc, it) => {
                const key = String(Math.min(5, Math.max(1, Math.round(it.rating)))) as
                  | "1"
                  | "2"
                  | "3"
                  | "4"
                  | "5";
                acc[key] += 1;
                return acc;
              },
              { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 } as Record<
                "1" | "2" | "3" | "4" | "5",
                number
              >,
            ),
            items: reviewItems,
          }
        : null;

    const destSlug = (biz.destinations as { slug?: unknown } | null)?.slug;
    const catSlug = (biz.business_categories as { slug?: unknown } | null)?.slug;
    // Lote 3C — familia de listado declarada en CMS (autoridad única).
    const catFamily = (biz.business_categories as { listing_family_key?: unknown } | null)
      ?.listing_family_key;
    const planTier = resolveBusinessPlanTier(
      (biz as { metadata?: Record<string, unknown> | null }).metadata ?? null,
    );

    /* Atributos administrables resueltos contra el catálogo activo de la
       familia declarada en CMS. Sin familia o sin catálogo, la ficha
       simplemente no muestra la sección: nunca claves crudas. */
    const attributeFamilyKey = typeof catFamily === "string" && catFamily.trim() ? catFamily : null;
    let businessAttributes: BusinessAttributeItem[] = [];
    if (attributeFamilyKey) {
      const { data: attrDefs } = await supabase
        .from("tourism_attribute_definitions")
        .select(
          "attribute_key, label, filter_group, sort_order, tourism_attribute_options(value,label,sort_order,active)",
        )
        .eq("family_key", attributeFamilyKey)
        .eq("active", true)
        .order("sort_order", { ascending: true });
      businessAttributes = resolveProductAttributes(
        biz.filter_attributes,
        (attrDefs ?? []) as Array<Record<string, unknown>>,
      );
    }

    const detailLocationRow = (
      (locations ?? []) as Array<{
        label: string | null;
        address_line1: string | null;
        address_line2: string | null;
        latitude: number | string | null;
        longitude: number | string | null;
      }>
    )[0];
    const detailPrimaryLocation = detailLocationRow
      ? {
          label: detailLocationRow.label,
          address_line1: detailLocationRow.address_line1,
          address_line2: detailLocationRow.address_line2,
          latitude: detailLocationRow.latitude !== null ? Number(detailLocationRow.latitude) : null,
          longitude:
            detailLocationRow.longitude !== null ? Number(detailLocationRow.longitude) : null,
        }
      : null;

    /* La ficha usa la misma portada CMS que los listados. Antes, la lectura
       de detalle nunca consultaba `business_media`, por lo que una portada
       correctamente asociada desaparecía al abrir la empresa. */
    let detailCoverUrl: string | null = null;
    const detailMedia: MarketplaceBusinessMediaItem[] = [];
    const detailMediaRows = (
      (businessMedia ?? []) as Array<{
        role?: string | null;
        sort_order?: number | null;
        media_assets?: {
          id?: string | null;
          width?: number | null;
          height?: number | null;
          pipeline_status?: string | null;
          storage_bucket?: string | null;
          storage_path?: string | null;
          alt_text?: string | null;
          status?: string | null;
          deleted_at?: string | null;
        } | null;
      }>
    ).filter((r) => {
      const a = r.media_assets;
      return Boolean(
        a?.storage_bucket && a.storage_path && a.status === "published" && a.deleted_at === null,
      );
    });
    if (detailMediaRows.length > 0) {
      const variantBases: import("@/lib/media/variant-bundles.server").AssetBaseForVariants[] = [];
      try {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        // Todas las fotos de la ficha se firman juntas, no una por una.
        const signedList = await signedUrlsMemo(
          supabaseAdmin,
          detailMediaRows.map((row) => ({
            bucket: String(row.media_assets?.storage_bucket ?? ""),
            path: String(row.media_assets?.storage_path ?? ""),
          })),
          3600,
        );
        for (const [idx, row] of detailMediaRows.entries()) {
          const a = row.media_assets;
          if (!a?.storage_bucket || !a.storage_path) continue;
          const signedUrl = signedList[idx];
          if (!signedUrl) continue;
          const signed = { signedUrl };
          detailMedia.push({
            role: typeof row.role === "string" ? row.role : "gallery",
            url: signed.signedUrl,
            alt: typeof a.alt_text === "string" ? a.alt_text : null,
            ...(a.id ? { assetId: a.id } : {}),
          });
          if (a.id) {
            variantBases.push({
              id: a.id,
              file_url: signed.signedUrl,
              width: a.width ?? null,
              height: a.height ?? null,
              pipeline_status: a.pipeline_status ?? null,
            });
          }
        }
        /* H3·A4 · Versiones ligeras (fail-closed): sólo cuando el pipeline
           está encendido o la ficha es piloto en preview. */
        try {
          const vb = await import("@/lib/media/variant-bundles.server");
          if (await vb.shouldServeVariantsForBusiness(String(biz.slug ?? ""))) {
            const bundles = await vb.attachReadyVariants(variantBases);
            for (const m of detailMedia) {
              const bundle = m.assetId ? bundles[m.assetId] : undefined;
              if (bundle) m.asset = bundle;
            }
          }
        } catch {
          /* Sin variantes la ficha conserva las originales. */
        }
      } catch {
        /* Sin credencial de firma la ficha simplemente no muestra medios. */
      }
      detailCoverUrl = detailMedia.find((m) => m.role === "cover")?.url ?? null;
    }

    /* Portada CMS de cada producto (`product_media` role=cover → media_assets).
       Sin fila acreditada la tarjeta conserva su fallback editorial: nunca se
       inventan medios ni se construyen URLs fuera del pipeline. */
    const productCovers = new Map<string, string>();
    const productCoverAssets: Record<string, import("@/lib/media/resolve-source").MediaAssetInput> =
      {};
    const productAssetIds = new Map<string, string>();
    const productVariantBases: import("@/lib/media/variant-bundles.server").AssetBaseForVariants[] =
      [];
    const productIds = (products ?? []).map((p) => String(p.id));
    if (productIds.length > 0) {
      try {
        const { data: pmedia } = await supabase
          .from("product_media")
          .select(
            "product_id, role, sort_order, media_assets:media_assets ( id, width, height, pipeline_status, storage_bucket, storage_path, status, deleted_at )",
          )
          .in("product_id", productIds)
          .eq("role", "cover")
          .order("sort_order", { ascending: true });
        const validRows = ((pmedia ?? []) as Array<Record<string, unknown>>).filter((r) => {
          const a = r.media_assets as {
            storage_bucket?: string | null;
            storage_path?: string | null;
            status?: string | null;
            deleted_at?: string | null;
          } | null;
          return Boolean(
            a?.storage_bucket &&
            a.storage_path &&
            a.status === "published" &&
            a.deleted_at === null,
          );
        });
        if (validRows.length > 0) {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          for (const row of validRows) {
            const pid = String(row.product_id);
            if (productCovers.has(pid)) continue;
            const a = row.media_assets as {
              id: string;
              width: number | null;
              height: number | null;
              pipeline_status: string | null;
              storage_bucket: string;
              storage_path: string;
            };
            const { data: signed } = await signedUrlMemo(
              supabaseAdmin,
              a.storage_bucket,
              a.storage_path,
              3600,
            );
            if (signed?.signedUrl) {
              productCovers.set(pid, signed.signedUrl);
              productAssetIds.set(pid, a.id);
              productVariantBases.push({
                id: a.id,
                file_url: signed.signedUrl,
                width: a.width,
                height: a.height,
                pipeline_status: a.pipeline_status,
              });
            }
          }
        }
      } catch {
        /* Sin credencial de firma las tarjetas usan su fallback aprobado. */
      }
    }

    const vb = await import("@/lib/media/variant-bundles.server");
    if (await vb.shouldServePublicVariants())
      Object.assign(productCoverAssets, await vb.attachReadyVariants(productVariantBases));
    const menu = await readPublishedMenu(supabase as never, String(biz.id));
    const menuOrdering =
      menu.length > 0 &&
      businessAllowsOnlineSale(
        (await fetchPublicOnlineSales(supabase, [String(biz.id)])).get(String(biz.id)) ?? null,
        "restaurante",
        "pagina",
      );
    return {
      id: String(biz.id),
      media: detailMedia,
      menu,
      menu_ordering: menuOrdering,
      slug: String(biz.slug),
      display_name: String(biz.display_name),
      tagline: typeof biz.tagline === "string" ? biz.tagline : "",
      description: typeof biz.description === "string" ? biz.description : "",
      primary_location: detailPrimaryLocation,
      provenance: "published",
      reviews: reviewsSummary,
      verified: Boolean(biz.verified),
      cover_url: detailCoverUrl,
      destination_slug: typeof destSlug === "string" ? destSlug : "",
      category_slug: typeof catSlug === "string" ? catSlug : "",
      category_family_key: typeof catFamily === "string" && catFamily.trim() ? catFamily : null,
      filter_attributes: normalizeFilterAttributes(biz.filter_attributes),
      attributes: businessAttributes,
      plan_tier: planTier,
      products: (products ?? []).map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        tagline: p.tagline ?? "",
        product_type: String(p.product_type),
        price_amount: p.price_amount,
        price_currency: p.price_currency,
        business_slug: String(biz.slug),
        business_name: String(biz.display_name),
        conversion_mode: String((p as Record<string, unknown>).conversion_mode ?? "informacion"),
        primary_action_label:
          ((p as Record<string, unknown>).primary_action_label as string | null) ?? null,
        secondary_action_mode:
          ((p as Record<string, unknown>).secondary_action_mode as string | null) ?? null,
        secondary_action_label:
          ((p as Record<string, unknown>).secondary_action_label as string | null) ?? null,
        accepts_online_payment: Boolean((p as Record<string, unknown>).accepts_online_payment),
        requires_availability: Boolean((p as Record<string, unknown>).requires_availability),
        visibility_level: String((p as Record<string, unknown>).visibility_level ?? "standard"),
        cover_url: productCovers.get(String(p.id)) ?? null,
        cover_asset: productCoverAssets[productAssetIds.get(String(p.id)) ?? ""],
      })),
      promotions: (promos ?? []).map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        description: p.description ?? "",
        discount_percent: p.discount_percent !== null ? Number(p.discount_percent) : null,
        starts_at: p.starts_at,
        ends_at: p.ends_at,
        business_slug: String(biz.slug),
        business_name: String(biz.display_name),
      })),
    };
  });

/**
 * searchMarketplace — Ola 4 · Etapa 2. Invoca el RPC público
 * `search_marketplace` (SECURITY DEFINER · solo SELECT) sobre el
 * cliente publishable. Sin auth, sin acceso a tablas crudas.
 * Whitelist estricta de parámetros y límites server-side.
 */
export const searchMarketplace = createServerFn({ method: "GET" })
  .inputValidator((input: MarketplaceSearchInput | undefined) => {
    const v = input ?? {};
    const clampStr = (s: unknown, max = 120) =>
      typeof s === "string" && s.length > 0 && s.length <= max ? s : null;
    const clampNum = (n: unknown) =>
      typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 1_000_000_000 ? n : null;
    const limit =
      typeof v.limit === "number" && v.limit > 0 ? Math.min(100, Math.floor(v.limit)) : 24;
    const offset = typeof v.offset === "number" && v.offset >= 0 ? Math.floor(v.offset) : 0;
    return {
      q: clampStr(v.q, 200),
      destination_slug: clampStr(v.destination_slug),
      category_slug: clampStr(v.category_slug),
      price_min: clampNum(v.price_min),
      price_max: clampNum(v.price_max),
      limit,
      offset,
    };
  })
  .handler(async ({ data }): Promise<MarketplaceSearchResult> => {
    const supabase = publicClient();
    const startedAt = Date.now();
    // El tipo generado puede no haberse regenerado tras la migración;
    // se llama vía cast acotado y se valida la forma del resultado.
    const { data: rows, error } = await (
      supabase.rpc as unknown as (
        fn: string,
        args: Record<string, unknown>,
      ) => Promise<{ data: unknown; error: { message: string } | null }>
    )("search_marketplace", {
      p_q: data.q,
      p_destination_slug: data.destination_slug,
      p_category_slug: data.category_slug,
      p_price_min: data.price_min,
      p_price_max: data.price_max,
      p_limit: data.limit,
      p_offset: data.offset,
    });
    if (error) {
      // 14.40.7 — alerta funcional: error crítico en API pública.
      try {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        await (
          supabaseAdmin.rpc as unknown as (
            fn: string,
            args: Record<string, unknown>,
          ) => Promise<unknown>
        )("raise_system_alert", {
          p_kind: "api.search_marketplace.error",
          p_severity: "critical",
          p_message: `search_marketplace falló: ${error.message}`,
          p_payload: { q: data.q ?? null },
        });
      } catch {
        /* la observabilidad nunca rompe el flujo */
      }
      throw new Error(`marketplace_search_failed: ${error.message}`);
    }
    const list = (Array.isArray(rows) ? rows : []) as Array<Record<string, unknown>>;
    const total = list.length > 0 ? Number(list[0].total_count ?? 0) : 0;
    const items: MarketplaceSearchHit[] = list.map((r) => ({
      product_id: String(r.product_id),
      product_slug: String(r.product_slug),
      product_name: String(r.product_name ?? ""),
      product_tagline: r.product_tagline ? String(r.product_tagline) : "",
      product_type: String(r.product_type ?? ""),
      price_amount:
        r.price_amount !== null && r.price_amount !== undefined ? Number(r.price_amount) : null,
      price_currency: String(r.price_currency ?? "MXN"),
      business_id: String(r.business_id),
      business_slug: String(r.business_slug),
      business_name: String(r.business_name ?? ""),
      destination_slug: r.destination_slug ? String(r.destination_slug) : "",
      category_slug: r.category_slug ? String(r.category_slug) : "",
    }));
    // 14.40.7 — telemetría de búsqueda (no bloqueante).
    try {
      const duration = Date.now() - startedAt;
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await (
        supabaseAdmin.rpc as unknown as (
          fn: string,
          args: Record<string, unknown>,
        ) => Promise<unknown>
      )("record_search_metric", {
        p_q: data.q,
        p_destination_slug: data.destination_slug,
        p_category_slug: data.category_slug,
        p_result_count: total,
        p_duration_ms: duration,
        p_user_id: null,
      });
    } catch {
      /* la observabilidad nunca rompe el flujo */
    }
    return { items, total, limit: data.limit, offset: data.offset };
  });
