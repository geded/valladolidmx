/**
 * Experiencias · Modelo de vista de la ficha canónica.
 *
 * Capa PURA: proyecta el detalle real del producto (`/producto/{slug}`,
 * familia canónica `experience` / `tour`) al VM render-only que consume
 * `ExperiencePremiumSurface`. Cero contenido inventado: toda sección sin
 * dato real se omite.
 */
import type { MarketplaceProductDetail } from "@/lib/catalog/marketplace-reads.functions";
import type {
  ProductReviewItem,
  ProductReviewStats,
} from "@/lib/catalog/marketplace-reads.functions";
import type { ProductRelatedDTO } from "@/lib/catalog/product-related.functions";
import {
  resolveExperienceCommerce,
  type ExperienceCommerceDecision,
} from "@/lib/experiences/experience-commerce";
import {
  EXPERIENCE_ACCESSIBILITY_ATTRIBUTE_KEY,
  EXPERIENCE_LANGUAGE_ATTRIBUTE_KEY,
  EXPERIENCE_TYPE_ATTRIBUTE_KEY,
} from "@/lib/experiences/experience-attributes";
import {
  EMPTY_EXPERIENCE_DETAILS,
  FITNESS_LABELS,
  PRICE_TIER_LABELS,
  cancellationBadge,
  confirmationLabel,
} from "@/lib/experiences/experience-details";
import { resolveCanonicalPath } from "@/lib/navigation/canonical-paths";

export interface ExperienceMediaVM {
  readonly asset?: import("@/lib/media/resolve-source").MediaAssetInput;
  readonly url: string;
  readonly alt: string;
}

export interface ExperienceFactVM {
  readonly label: string;
  readonly value: string;
}

export interface ExperienceRelatedVM {
  readonly id: string;
  readonly name: string;
  readonly href: string;
  readonly note: string;
  readonly media: ExperienceMediaVM | null;
}

export interface ExperienceLocationVM {
  readonly label: string;
  readonly address: string | null;
  readonly latitude: number | null;
  readonly longitude: number | null;
}

/** Bloque de lista condicionado a datos reales (se omite si viene vacío). */
export interface ExperienceListSectionVM {
  readonly title: string;
  readonly items: readonly string[];
}

export interface ExperiencePremiumVM {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly eyebrow: string;
  readonly tagline: string | null;
  readonly description: string;
  /** Identificador de la empresa operadora (medición de visibilidad). */
  readonly operatorId: string | null;
  readonly operatorName: string;
  readonly operatorHref: string | null;
  /** Logotipo firmado de la empresa operadora; `null` si no está cargado. */
  readonly operatorLogoUrl: string | null;
  readonly operatorLogoAsset?: import("@/lib/media/resolve-source").MediaAssetInput;
  readonly destinationSlug: string | null;
  readonly destinationLabel: string | null;
  readonly cover: ExperienceMediaVM | null;
  readonly gallery: readonly ExperienceMediaVM[];
  readonly facts: readonly ExperienceFactVM[];
  readonly faqs: readonly { readonly question: string; readonly answer: string }[];
  /** Puntos destacados («por qué vale la pena»). */
  readonly highlights: readonly string[];
  /** Qué llevar. */
  readonly whatToBring: readonly string[];
  /** Señales de confianza: cancelación gratuita, confirmación, empresa verificada. */
  readonly trustBadges: readonly string[];
  /** Qué incluye / no incluye — sólo si la empresa lo publicó. */
  readonly includes: readonly string[];
  readonly excludes: readonly string[];
  /** Itinerario publicado (paso a paso). */
  readonly itinerary: readonly { readonly title: string; readonly detail: string | null }[];
  /** Requisitos, idiomas y accesibilidad publicados. */
  readonly requirements: readonly string[];
  readonly languages: readonly string[];
  readonly accessibility: readonly string[];
  /** Políticas reales (cancelación, condiciones de venta directa). */
  readonly policies: readonly ExperienceListSectionVM[];
  readonly location: ExperienceLocationVM | null;
  /** Valoración sólo cuando existen reseñas reales publicadas. */
  readonly rating: { readonly value: number; readonly count: number } | null;
  readonly reviews: readonly ProductReviewItem[];
  readonly reviewStats: ProductReviewStats;
  readonly related: readonly ExperienceRelatedVM[];
  readonly commerce: ExperienceCommerceDecision;
  /** Aviso visible sólo en superficies de revisión interna. */
  readonly demoNotice: string | null;
}

function humanize(slug: string): string {
  return slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function buildExperienceVMFromProduct(
  product: MarketplaceProductDetail,
  curatedRelated?: ProductRelatedDTO | null,
): ExperiencePremiumVM {
  const cover = product.cover_url
    ? {
        url: product.cover_url,
        alt: `${product.name} — ${product.business.display_name}`,
        asset: product.cover_asset,
      }
    : null;
  const gallery = product.media
    .filter((item) => Boolean(item.url))
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((item) => ({ url: item.url as string, alt: item.alt ?? product.name, asset: item.asset }));

  const destinationSlug = product.business.destination_slug || null;
  const categorySlug = product.business.category_slug || null;
  const operatorHref =
    destinationSlug && categorySlug
      ? resolveCanonicalPath({
          kind: "business",
          slug: product.business.slug,
          category: categorySlug,
          destination: destinationSlug,
        })
      : null;

  // Lote 3E · atributos turísticos administrables (catálogo `experiencias`).
  // Cada eje sólo aparece si la empresa lo capturó; nada se completa.
  const attributes = product.attributes ?? [];
  const attributeLabels = (key: string): string[] =>
    attributes.find((item) => item.key === key)?.values.map((value) => value.label) ?? [];
  const typeLabel =
    attributeLabels(EXPERIENCE_TYPE_ATTRIBUTE_KEY)[0] ??
    product.category_label ??
    (product.product_type ? humanize(product.product_type) : "Experiencia");
  const details = product.experience_details ?? EMPTY_EXPERIENCE_DETAILS;
  const uniq = (values: string[]) => [...new Set(values)];
  const languages = uniq([...attributeLabels(EXPERIENCE_LANGUAGE_ATTRIBUTE_KEY), ...details.languages]);
  const accessibility = uniq([
    ...attributeLabels(EXPERIENCE_ACCESSIBILITY_ATTRIBUTE_KEY),
    ...details.accessibility,
  ]);
  const requirements = [
    ...(details.min_age != null && details.min_age > 0 ? [`Edad mínima: ${details.min_age} años`] : []),
    ...(details.fitness_level ? [`Condición física: ${FITNESS_LABELS[details.fitness_level]}`] : []),
    ...details.requirements,
  ];
  const cancelBadge = details.non_refundable ? null : cancellationBadge(details.free_cancellation_hours);
  const trustBadges = [
    cancelBadge,
    confirmationLabel(details.confirmation),
    product.business.verified ? "Empresa verificada" : null,
  ].filter((value): value is string => Boolean(value));
  const FACT_ATTRIBUTE_KEYS = new Set<string>([
    EXPERIENCE_TYPE_ATTRIBUTE_KEY,
    EXPERIENCE_LANGUAGE_ATTRIBUTE_KEY,
    EXPERIENCE_ACCESSIBILITY_ATTRIBUTE_KEY,
  ]);

  const facts: ExperienceFactVM[] = [];
  facts.push({ label: "Tipo", value: typeLabel });
  if (destinationSlug) facts.push({ label: "Destino", value: humanize(destinationSlug) });
  if (details.meeting_point) {
    facts.push({ label: "Punto de encuentro", value: details.meeting_point });
  } else if (product.business.primary_location?.label) {
    facts.push({ label: "Punto de encuentro", value: product.business.primary_location.label });
  }
  if (details.end_point) facts.push({ label: "Termina en", value: details.end_point });
  if (product.requires_availability) {
    facts.push({ label: "Disponibilidad", value: "Sujeta a confirmación del operador" });
  }
  if (product.duration_minutes && product.duration_minutes > 0) {
    const h = Math.floor(product.duration_minutes / 60);
    const m = product.duration_minutes % 60;
    facts.push({
      label: "Duración",
      value: h > 0 ? `${h} h${m > 0 ? ` ${m} min` : ""}` : `${m} min`,
    });
  }
  if (product.capacity && product.capacity > 0) {
    facts.push({ label: "Grupo", value: `Hasta ${product.capacity} personas` });
  }
  for (const attribute of attributes) {
    if (FACT_ATTRIBUTE_KEYS.has(attribute.key)) continue;
    // "Duración" real (minutos) tiene prioridad sobre el rango del catálogo.
    if (attribute.key === "duracion" && facts.some((fact) => fact.label === "Duración")) continue;
    facts.push({
      label: attribute.label,
      value: attribute.values.map((value) => value.label).join(" · "),
    });
  }

  const policies: ExperienceListSectionVM[] = [];
  if (cancelBadge) policies.push({ title: "Cancelación gratuita", items: [cancelBadge] });
  if (details.non_refundable) {
    policies.push({
      title: "Sin cancelaciones",
      items: ["Esta experiencia no acepta cancelaciones ni reembolsos una vez pagada."],
    });
  }
  if (details.meeting_instructions) {
    policies.push({ title: "Cómo llegar al punto de encuentro", items: [details.meeting_instructions] });
  }
  if (details.price_tiers.length) {
    const fmt = (cents: number | null) =>
      cents == null || cents === 0
        ? "Gratis"
        : new Intl.NumberFormat("es-MX", { style: "currency", currency: product.price_currency || "MXN" }).format(cents / 100);
    policies.push({
      title: "Precios por persona",
      items: details.price_tiers.map(
        (tier) =>
          `${PRICE_TIER_LABELS[tier.key]}${tier.age_range ? ` (${tier.age_range})` : ""}: ${fmt(tier.amount)}`,
      ),
    });
  }
  if (product.direct_sale.cancellation_policy) {
    policies.push({
      title: "Política de cancelación",
      items: [product.direct_sale.cancellation_policy],
    });
  }
  if (product.direct_sale.terms) {
    policies.push({ title: "Condiciones de venta", items: [product.direct_sale.terms] });
  }
  if (product.direct_sale.min_lead_hours && product.direct_sale.min_lead_hours > 0) {
    policies.push({
      title: "Anticipación mínima",
      items: [`${product.direct_sale.min_lead_hours} horas antes del inicio`],
    });
  }

  const commerce = resolveExperienceCommerce({
    conversionMode: product.conversion_mode,
    acceptsOnlinePayment: product.accepts_online_payment,
    requiresAvailability: product.requires_availability,
    priceAmount: product.price_amount,
    priceCurrency: product.price_currency,
    primaryActionLabel: product.primary_action_label,
    secondaryActionLabel: product.secondary_action_label,
    contact: product.business.primary_contact,
    directSale: {
      enabled: product.direct_sale.enabled,
      priceAmount: product.direct_sale.price_amount,
      maxQuantity: product.direct_sale.max_quantity,
    },
    hasProvider: Boolean(product.business.id),
  });

  const loc = product.effective_location ?? product.business.primary_location;
  const location: ExperienceLocationVM | null =
    loc && (loc.label || loc.address_line1)
      ? {
          label: loc.label || product.business.display_name,
          address: [loc.address_line1, loc.address_line2].filter(Boolean).join(", ") || null,
          latitude: loc.latitude,
          longitude: loc.longitude,
        }
      : null;

  const governedRelated: ExperienceRelatedVM[] = [
    ...(curatedRelated?.sameCategoryInDestination ?? []),
    ...(curatedRelated?.otherInDestination ?? []),
  ].map((item) => ({
    id: item.id,
    name: item.name,
    href: `/producto/${item.slug}`,
    note: item.tagline || item.business_name,
    media: null,
  }));
  const sameBusinessRelated: ExperienceRelatedVM[] = product.related.map((item) => ({
    id: item.id,
    name: item.name,
    href: `/producto/${item.slug}`,
    note: item.tagline || product.business.display_name,
    media: item.cover_url ? { url: item.cover_url, alt: item.name } : null,
  }));
  const seenRelated = new Set<string>();
  const related = [...governedRelated, ...sameBusinessRelated]
    .filter((item) => {
      if (seenRelated.has(item.id)) return false;
      seenRelated.add(item.id);
      return true;
    })
    .slice(0, 6);

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    eyebrow: typeLabel,
    tagline: product.tagline || null,
    description: product.description || "",
    operatorId: product.business.id ?? null,
    operatorName: product.business.display_name,
    operatorHref,
    operatorLogoUrl: product.business.logo_url ?? null,
    operatorLogoAsset: product.business.logo_asset,
    destinationSlug,
    destinationLabel: destinationSlug ? humanize(destinationSlug) : null,
    cover,
    gallery,
    facts,
    faqs: [
      ...details.faqs,
      ...product.faqs
        .filter((faq) => Boolean(faq.question && faq.answer))
        .map((faq) => ({ question: faq.question, answer: faq.answer })),
    ],
    highlights: details.highlights,
    whatToBring: details.what_to_bring,
    trustBadges,
    includes: details.includes,
    excludes: details.excludes,
    itinerary: details.itinerary.map((step) => ({
      title: [step.time, step.title].filter(Boolean).join(" · "),
      detail:
        [step.minutes ? `${step.minutes} min` : "", step.detail].filter(Boolean).join(" — ") || null,
    })),
    requirements,
    languages,
    accessibility,
    policies,
    location,
    rating:
      product.review_stats.count > 0
        ? { value: product.review_stats.average, count: product.review_stats.count }
        : null,
    reviews: product.reviews,
    reviewStats: product.review_stats,
    related,
    commerce,
    demoNotice: null,
  };
}
