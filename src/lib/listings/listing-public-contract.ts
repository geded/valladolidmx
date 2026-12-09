/**
 * G8-R1 · R1-A · Contrato público tipado de los seis listados turísticos.
 *
 * VÍA CANÓNICA ÚNICA (tratamiento vinculante de H-R1-01):
 *  - Las consultas productivas vigentes de las rutas de listado son la
 *    ÚNICA fuente de verdad. Este módulo define su contrato tipado y el
 *    compositor puro que las proyecta al VM oficial de Tourism Card.
 *  - Prohibido introducir fixtures, contenido inventado o medios ajenos
 *    a la entidad. Este módulo NO conoce `listing-premium-content.ts`.
 *  - Studio, preview y ruta pública consumen este mismo DTO y la misma
 *    superficie reusable (`TourismListingSurface`).
 *
 * Módulo PURO: sin red, sin base de datos, sin React, sin flags (la fecha
 * de rotación se puede inyectar con `isoDay`).
 */
import type { MarketplaceBusinessCard } from "@/lib/catalog/marketplace-reads.functions";
import type { PublicEventCard } from "@/lib/events/public-reads.functions";
import type { PublicPlaceCard } from "@/lib/places/place-public-contract";
import type { Destination } from "@/types/territory";
import type { TourismCardVM } from "@/components/experience-builder/tourism-card/TourismCard";
import {
  businessToTourismCard,
  eventToTourismCard,
  placeToTourismCard,
  destinationToTourismCard,
} from "@/lib/experience-builder/adapters/tourism-listing-adapters";
import { ORIENTE_MAYA } from "@/config/regions";
import { arrangeListing, dailySeed, meridaIsoDay } from "@/lib/visibility/commercial-slots";
import { fairTurnKey } from "@/lib/visibility/profile-completeness";
import { REGION_SCOPE_LABEL, withDestinationContext } from "@/lib/navigation/category-context";

/* v1.1.0 · G4-PLACES — se incorpora la familia `lugares` (fuente real
   `points_of_interest`) como séptima familia del contrato. Cambio aditivo:
   las seis familias originales conservan copys, fuentes y semántica. */
export const LISTING_PUBLIC_CONTRACT_VERSION = "1.1.0" as const;
export const LISTING_PUBLIC_CONTRACT_EFFECTIVE_DATE = "2026-09-14" as const;

export const LISTING_FAMILY_IDS = [
  "hoteles",
  "restaurantes",
  "experiencias",
  "eventos",
  "lugares",
  "casas-de-vacaciones",
  "que-hacer",
  "empresas",
] as const;

export type ListingFamilyId = (typeof LISTING_FAMILY_IDS)[number];

/** Origen productivo real de cada familia. Nunca "fixture". */
export type ListingSource = "businesses" | "events" | "places" | "editorial";

export interface ListingFamilyContract {
  readonly id: ListingFamilyId;
  readonly label: string;
  /** Ruta pública canónica ya existente en el router. */
  readonly route: string;
  /** Origen productivo de los datos. */
  readonly source: ListingSource;
  /** Slugs de categoría aceptados por la lectura productiva vigente. */
  readonly categorySlugs: readonly string[];
  /** Categoría forzada para el eyebrow de la tarjeta. */
  readonly forcedCategorySlug: string | null;
  readonly hero: {
    readonly eyebrow: string;
    readonly title: string;
    readonly subtitle: string;
  };
  readonly emptyMessage: string;
  /** `false` cuando el copy vacío aprobado NO varía por destino. */
  readonly destinoAwareEmptyMessage?: boolean;
}

/**
 * Copys aprobados, idénticos a los que las rutas productivas ya emiten.
 * No son contenido de catálogo: son etiquetas de superficie.
 */
export const LISTING_FAMILY_CONTRACTS: Record<ListingFamilyId, ListingFamilyContract> = {
  hoteles: {
    id: "hoteles",
    label: "Hoteles",
    route: "/hoteles",
    source: "businesses",
    categorySlugs: ["hoteles", "hospedaje"],
    forcedCategorySlug: "hoteles",
    hero: {
      eyebrow: "Descansa en el Oriente Maya",
      title: "Hoteles",
      subtitle:
        "Haciendas restauradas, posadas familiares y refugios en el corazón del Oriente Maya.",
    },
    emptyMessage:
      "Aún no hay hoteles publicados. Vuelve pronto para descubrir hospedajes verificados.",
  },
  restaurantes: {
    id: "restaurantes",
    label: "Restaurantes",
    route: "/restaurantes",
    source: "businesses",
    categorySlugs: ["restaurantes", "gastronomia"],
    forcedCategorySlug: "restaurantes",
    hero: {
      eyebrow: "Sabores del Oriente Maya",
      title: "Restaurantes",
      subtitle: "Cocina yucateca, panuchos, recados y mesas de autor.",
    },
    emptyMessage:
      "Aún no hay restaurantes publicados. Vuelve pronto para descubrir cocinas verificadas.",
  },
  experiencias: {
    id: "experiencias",
    label: "Experiencias",
    route: "/experiencias",
    source: "businesses",
    categorySlugs: ["experiencias", "experiencias-tours", "tours"],
    forcedCategorySlug: "experiencias",
    hero: {
      eyebrow: "Vive el Oriente Maya",
      title: "Experiencias",
      subtitle: "Vivencias auténticas con comunidades, cocineros y guías locales del Oriente Maya.",
    },
    emptyMessage:
      "Aún no hay experiencias publicadas. Vuelve pronto para descubrir vivencias con guías locales.",
  },
  eventos: {
    id: "eventos",
    label: "Eventos",
    route: "/eventos",
    source: "events",
    categorySlugs: [],
    forcedCategorySlug: null,
    hero: {
      eyebrow: "Agenda cultural",
      title: "Eventos",
      subtitle: "Fiestas, festivales y celebraciones del calendario maya.",
    },
    emptyMessage:
      "Aún no hay eventos publicados. Estamos armando el calendario de fiestas, festivales y celebraciones.",
  },
  lugares: {
    id: "lugares",
    label: "Lugares y sitios de interés",
    route: "/lugares",
    source: "places",
    categorySlugs: [],
    forcedCategorySlug: null,
    hero: {
      eyebrow: "Qué visitar",
      title: "Lugares y sitios de interés",
      subtitle:
        "Cenotes, conventos, zonas arqueológicas, calles y rincones que cuentan el Oriente Maya.",
    },
    emptyMessage:
      "Aún no hay lugares publicados. Estamos documentando cenotes, conventos y sitios emblemáticos del Oriente Maya.",
  },
  "casas-de-vacaciones": {
    id: "casas-de-vacaciones",
    label: "Casas de vacaciones",
    route: "/casas-de-vacaciones",
    source: "businesses",
    categorySlugs: [
      "casas-de-vacaciones",
      "casas-vacacionales",
      "villas",
      "rentas-vacacionales",
      "airbnb",
      "casas",
    ],
    forcedCategorySlug: "casas-de-vacaciones",
    hero: {
      eyebrow: "Tu casa en el Oriente Maya",
      title: "Casas de vacaciones",
      subtitle: "Casas, villas y rentas vacacionales para explorar el Oriente Maya a tu ritmo.",
    },
    destinoAwareEmptyMessage: false,
    emptyMessage:
      "Aún estamos verificando casas de vacaciones. Mientras tanto, explora hoteles y haciendas del Oriente Maya.",
  },
  "que-hacer": {
    id: "que-hacer",
    label: "Qué hacer",
    route: "/que-hacer",
    source: "editorial",
    categorySlugs: [],
    forcedCategorySlug: null,
    hero: {
      eyebrow: "Editorial",
      title: "¿Qué hacer en el Oriente Maya de Yucatán?",
      subtitle: "Cultura, naturaleza, aventura, gastronomía y eventos para inspirar tu viaje.",
    },
    emptyMessage:
      "Aún estamos armando ideas editoriales. Explora destinos y eventos del Oriente Maya.",
  },
  /* Familia genérica de empresas por categoría del CMS. Permite que
     cualquier categoría publicada (cenotes, artesanías, transporte…)
     use la MISMA autoridad Premium de los listados aprobados, sin
     crear superficies paralelas ni degradar a un render anterior.
     La ruta siempre entrega `categorySlugs` explícitos. */
  empresas: {
    id: "empresas",
    label: "Empresas",
    route: "/oriente-maya",
    source: "businesses",
    categorySlugs: [],
    forcedCategorySlug: null,
    hero: {
      eyebrow: "Descubre el Oriente Maya",
      title: "Empresas",
      subtitle: "Negocios verificados del Oriente Maya de Yucatán.",
    },
    emptyMessage: "Aún no hay empresas publicadas en esta categoría.",
  },
};

export function isListingFamilyId(value: unknown): value is ListingFamilyId {
  return (
    typeof value === "string" && (LISTING_FAMILY_IDS as readonly string[]).includes(value as string)
  );
}

/** Fail-closed: familia desconocida cae a `hoteles`, nunca a un fixture. */
export function listingFamilyContract(id: unknown): ListingFamilyContract {
  return LISTING_FAMILY_CONTRACTS[isListingFamilyId(id) ? id : "hoteles"];
}

/** Catálogo comercial de productos-experiencia, acotado al destino de origen. */
export function experiencesCatalogHref(destinationSlug?: string | null): string {
  const slug = destinationSlug?.trim();
  return slug ? `/experiencias?destino=${encodeURIComponent(slug)}` : "/experiencias";
}

/** Qué hacer y Eventos conservan el destino en su catálogo público vigente. */
export function scopedListingCatalogHref(
  family: "eventos" | "que-hacer",
  destinationSlug?: string | null,
): string {
  return withDestinationContext(listingFamilyContract(family).route, destinationSlug);
}

/** DTO público único que consumen ruta pública, Studio y preview. */
export interface PublicListingDTO {
  readonly contractVersion: string;
  readonly family: ListingFamilyId;
  readonly label: string;
  readonly route: string;
  readonly source: ListingSource;
  /** Trazabilidad probatoria: siempre lecturas reales. */
  /** `demo_preview` sólo en superficies internas `/lovable/*` (noindex). */
  readonly provenance: "real_reads" | "demo_preview";
  readonly hero: {
    readonly eyebrow: string;
    readonly title: string;
    readonly subtitle: string;
    readonly metaLabel: string | null;
  };
  readonly items: readonly TourismCardVM[];
  /**
   * Tarjetas que llegan sin versiones optimizadas de su foto para aligerar la
   * primera carga; el listado las pide al servidor antes de mostrarlas.
   */
  readonly deferredMediaIds?: readonly string[];
  /** Carriles editoriales de descubrimiento. Sólo `que-hacer` los publica. */
  readonly discoveryRails?: readonly PublicListingDiscoveryRail[];
  readonly destinationSlug: string | null;
  readonly destinationLabel: string | null;
  readonly emptyMessage: string;
}

export type PublicListingDiscoveryRailId = "destinations" | "events" | "experiences" | "places";

export interface PublicListingDiscoveryRail {
  readonly id: PublicListingDiscoveryRailId;
  readonly title: string;
  readonly subtitle: string;
  readonly seeAllHref: string;
  readonly items: readonly TourismCardVM[];
}

interface PublicDiscoveryRailConfig {
  readonly id?: unknown;
  readonly enabled?: unknown;
  readonly title?: unknown;
  readonly subtitle?: unknown;
  readonly max_items?: unknown;
}

/** Aplica únicamente configuración editorial publicada; nunca crea contenido. */
export function configurePublicDiscoveryRails(
  dto: PublicListingDTO,
  value: unknown,
): PublicListingDTO {
  if (dto.family !== "que-hacer" || !Array.isArray(value) || !dto.discoveryRails) return dto;
  const available = new Map(dto.discoveryRails.map((rail) => [rail.id, rail]));
  const rails = value.flatMap((raw) => {
    if (!raw || typeof raw !== "object") return [];
    const config = raw as PublicDiscoveryRailConfig;
    if (typeof config.id !== "string") return [];
    const rail = available.get(config.id as PublicListingDiscoveryRailId);
    if (!rail || config.enabled === false) return [];
    const maxItems =
      typeof config.max_items === "number"
        ? Math.max(1, Math.min(24, Math.round(config.max_items)))
        : 12;
    return [
      {
        ...rail,
        title:
          typeof config.title === "string" && config.title.trim()
            ? config.title.trim()
            : rail.title,
        subtitle:
          typeof config.subtitle === "string" && config.subtitle.trim()
            ? config.subtitle.trim()
            : rail.subtitle,
        items: rail.items.slice(0, maxItems),
      },
    ];
  });
  return { ...dto, discoveryRails: rails };
}

export interface ListingFeedInput {
  readonly businesses?: readonly MarketplaceBusinessCard[];
  readonly events?: readonly PublicEventCard[];
  readonly places?: readonly PublicPlaceCard[];
  readonly destinations?: readonly Destination[];
  readonly zones?: readonly PublicDestinationZone[];
  readonly experienceCards?: readonly (TourismCardVM & { destinationSlug?: string | null })[];
}

export interface PublicDestinationZone {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly description: string | null;
  readonly destinationSlug: string;
}

export interface BuildPublicListingInput extends ListingFeedInput {
  readonly family: unknown;
  readonly destino?: string | null;
  readonly destinationLabelOf?: (slug: string) => string;
  /**
   * Lote 3C — Autoridad CMS-first: slugs de categoría administrados desde
   * `business_categories.listing_family_key`. Cuando llega, sustituye a la
   * lista declarada en el contrato (que queda como fallback fail-safe).
   */
  readonly categorySlugs?: readonly string[];
  /** Día en el destino (`YYYY-MM-DD`) para la rotación diaria; por omisión, hoy. */
  readonly isoDay?: string;
}

/**
 * Reparte un listado de empresas ya filtrado con la fórmula oficial de
 * visibilidad (`arrangeListing`): primer lugar de cada bloque de 4 para
 * paquetes vigentes o destacados fijados; el resto alfabético. Sólo el
 * espacio contratado conserva la etiqueta del paquete y se marca
 * `contratado` (indicación «Recomendado»).
 */
export function arrangeBusinessListing(
  businesses: readonly MarketplaceBusinessCard[],
  seed: string,
  toCard: (business: MarketplaceBusinessCard) => TourismCardVM,
): TourismCardVM[] {
  // Turno justo entre gratuitas: con foto primero y, entre ellas, un orden
  // que cambia cada día (nunca por la letra con la que empieza el nombre).
  const organic = [...businesses].sort(
    (a, b) =>
      Number(Boolean(b.cover_url)) - Number(Boolean(a.cover_url)) ||
      fairTurnKey(seed, a.id) - fairTurnKey(seed, b.id),
  );
  const arranged = arrangeListing(
    organic.map((business) => ({
      item: business,
      businessId: business.id,
      weight: business.visibility_boost ?? 0,
      pinned: (business.spotlight_boost ?? 0) > 0 || Boolean(business.spotlight_headline),
    })),
    seed,
  );
  return arranged.map(({ item, origin }) => {
    const base = toCard(item);
    const vm = item.golden_pin ? { ...base, goldenPin: true } : base;
    if (origin === "sponsored") return { ...vm, commercialPlacement: "contratado" };
    if (origin === "pinned") return { ...vm, commercialPlacement: "fijado" };
    const planLabel = item.visibility_plan_name;
    return planLabel
      ? { ...vm, badges: vm.badges.filter((badge) => badge.label !== planLabel) }
      : vm;
  });
}

const PRIMARY_DESTINATION_LABEL = "valladolid";

/** Agrupa tarjetas por destino de forma estable; sin destino quedan al final. */
export function groupCardsByDestination(items: readonly TourismCardVM[]): TourismCardVM[] {
  const keyOf = (vm: TourismCardVM) => vm.location?.label?.trim() || "";
  return items
    .map((vm, index) => ({ vm, index, key: keyOf(vm) }))
    .sort((a, b) => {
      if (a.key !== b.key) {
        if (!a.key) return 1;
        if (!b.key) return -1;
        const ap = a.key.toLowerCase() === PRIMARY_DESTINATION_LABEL;
        const bp = b.key.toLowerCase() === PRIMARY_DESTINATION_LABEL;
        if (ap !== bp) return ap ? -1 : 1;
        return a.key.localeCompare(b.key, "es");
      }
      return a.index - b.index;
    })
    .map(({ vm }) => vm);
}

function humanize(slug: string): string {
  return slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Identity only: never deduplicate by display name or geographic proximity. */
export function mergeListingCards(
  preferred: readonly TourismCardVM[],
  additional: readonly TourismCardVM[],
): TourismCardVM[] {
  const seen = new Set<string>();
  return [...preferred, ...additional].filter((item) => {
    const key = item.href?.split("?")[0] ?? `${item.entityKind}:${item.id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function isCenotePlace(place: PublicPlaceCard): boolean {
  return place.type_slug === "cenote" || place.categories.some((c) => c.slug === "cenotes" || c.slug === "cenote");
}

/**
 * Compositor puro: proyecta los feeds productivos al DTO único.
 * No inventa elementos: si el feed viene vacío, `items` es `[]`.
 */
export function buildPublicListing(input: BuildPublicListingInput): PublicListingDTO {
  const contract = listingFamilyContract(input.family);
  const destino = input.destino?.trim() || null;
  const labelOf = input.destinationLabelOf ?? humanize;
  const destinationLabel = destino ? labelOf(destino) : null;
  const experienceCards = input.experienceCards?.filter((item) => !destino || item.destinationSlug === destino);

  const allowed = new Set(
    (input.categorySlugs ?? contract.categorySlugs).map((slug) => slug.trim().toLowerCase()),
  );

  let items: TourismCardVM[] = [];

  if (contract.source === "businesses") {
    const visible = (input.businesses ?? [])
      .filter((b) => allowed.has(b.category_slug.trim().toLowerCase()))
      .filter((b) => !destino || b.destination_slug === destino);
    items = arrangeBusinessListing(
      visible,
      dailySeed(
        `listado:${contract.id}:${destino ?? "region"}:${[...allowed].sort().join(",")}`,
        input.isoDay ?? meridaIsoDay(),
      ),
      (b) =>
        businessToTourismCard(b, {
          destinationLabel: labelOf(b.destination_slug),
          regionLabel: ORIENTE_MAYA.name,
        }),
    );
  } else if (contract.source === "events") {
    items = (input.events ?? [])
      .filter((e) => !destino || e.destination_slug === destino)
      .map(eventToTourismCard);
  } else if (contract.source === "places") {
    items = mergeListingCards((input.places ?? [])
      .filter((p) => !destino || p.destination_slug === destino)
      .map(placeToTourismCard), arrangeBusinessListing(
        (input.businesses ?? []).filter((b) => b.category_slug === "cenotes" && (!destino || b.destination_slug === destino)),
        dailySeed(`cenotes:${destino ?? "region"}`, input.isoDay ?? meridaIsoDay()),
        (b) => businessToTourismCard(b, { destinationLabel: labelOf(b.destination_slug), regionLabel: ORIENTE_MAYA.name }),
      ));
  } else {
    items = [
      ...(input.destinations ?? []).filter((d) => !destino || d.slug === destino).map(destinationToTourismCard),
      ...(input.events ?? []).filter((e) => !destino || e.destination_slug === destino).map(eventToTourismCard),
      ...(experienceCards ?? []),
      ...(input.businesses ?? [])
        .filter((business) => !destino || business.destination_slug === destino)
        .map((business) =>
          businessToTourismCard(business, {
            destinationLabel: labelOf(business.destination_slug),
            regionLabel: ORIENTE_MAYA.name,
          }),
        ),
      ...(input.places ?? [])
        .filter((place) => !destino || place.destination_slug === destino)
        .map(placeToTourismCard),
    ];
  }

  // Alcance regional: las tarjetas se agrupan por destino (Valladolid primero,
  // luego alfabético) conservando dentro de cada destino el turno justo diario.
  if (!destino && (contract.source === "businesses" || contract.source === "places")) {
    items = groupCardsByDestination(items);
  }

  const discoveryRails: PublicListingDiscoveryRail[] | undefined =
    contract.id === "que-hacer"
      ? [
          {
            id: "destinations",
            title: destino ? "Zonas por descubrir" : "Destinos a descubrir",
            subtitle: destino
              ? `Explora los distintos rincones de ${destinationLabel}.`
              : "Elige un punto de partida para recorrer el Oriente Maya.",
            seeAllHref: destino ? `/oriente-maya/${destino}` : "/oriente-maya",
            items: destino
              ? (input.zones ?? [])
                  .filter((zone) => zone.destinationSlug === destino)
                  .map((zone) => ({
                    id: zone.id,
                    entityKind: "region" as const,
                    eyebrow: "Zona",
                    name: zone.name,
                    href: `/oriente-maya/${destino}?zona=${encodeURIComponent(zone.slug)}`,
                    tagline: zone.description,
                    businessName: null,
                    mediaUrl: null,
                    mediaAlt: null,
                    rating: null,
                    location: { label: destinationLabel ?? labelOf(destino), distanceKm: null },
                    territorialContext: destinationLabel ?? labelOf(destino),
                    highlights: [],
                    badges: [],
                    institutionalBadges: [],
                    dateLabel: null,
                    availabilityLabel: null,
                    priceAmount: null,
                    priceCurrency: null,
                    priceHint: null,
                    primaryAction: null,
                    secondaryAction: null,
                    filterAttributes: { zone: [zone.slug] },
                  }))
              : (input.destinations ?? []).map(destinationToTourismCard),
          },
          {
            id: "events",
            title: "Eventos que no te puedes perder",
            subtitle: "Fechas, celebraciones y encuentros para sumar a tu viaje.",
            seeAllHref: scopedListingCatalogHref("eventos", destino),
            items: (input.events ?? [])
              .filter((event) => !destino || event.destination_slug === destino)
              .map(eventToTourismCard),
          },
          {
            id: "experiences",
            title: "Experiencias para vivir el territorio",
            subtitle: "Actividades auténticas operadas por anfitriones locales.",
            seeAllHref: experiencesCatalogHref(destino),
            items: experienceCards ? [...experienceCards] : (input.businesses ?? [])
              .filter((business) => !destino || business.destination_slug === destino)
              .map((business) =>
                businessToTourismCard(business, {
                  destinationLabel: labelOf(business.destination_slug),
                  regionLabel: ORIENTE_MAYA.name,
                }),
              ),
          },
          {
            id: "places",
            title: "Lugares y sitios de interés preferidos",
            subtitle: "Cenotes, patrimonio y rincones que cuentan la historia de la región.",
            seeAllHref: destino ? `/oriente-maya/${destino}/lugares` : "/lugares",
            items: mergeListingCards((input.places ?? [])
              .filter((place) => !destino || place.destination_slug === destino)
              .map(placeToTourismCard), (input.businesses ?? [])
                .filter((business) => business.category_slug === "cenotes" && (!destino || business.destination_slug === destino))
                .map((business) => businessToTourismCard(business, { destinationLabel: labelOf(business.destination_slug), regionLabel: ORIENTE_MAYA.name }))),
          },
        ]
      : undefined;

  // Alcance territorial del título: entrada global ⇒ toda la región;
  // entrada desde micrositio ⇒ destino activo. Nunca un destino por defecto.
  const heroTitle =
    contract.source === "editorial"
      ? contract.hero.title
      : destino
        ? `${contract.hero.title} en ${destinationLabel}`
        : `${contract.hero.title} del ${REGION_SCOPE_LABEL}`;

  const emptyMessage =
    destino &&
    (contract.source === "businesses" || contract.source === "places") &&
    contract.destinoAwareEmptyMessage !== false
      ? `Aún no hay ${contract.label.toLowerCase()} publicados en ${destinationLabel}.`
      : contract.emptyMessage;

  return {
    contractVersion: LISTING_PUBLIC_CONTRACT_VERSION,
    family: contract.id,
    label: contract.label,
    route: contract.route,
    source: contract.source,
    provenance: "real_reads",
    hero: {
      eyebrow: contract.hero.eyebrow,
      title: heroTitle,
      subtitle: contract.hero.subtitle,
      metaLabel: destinationLabel ?? ORIENTE_MAYA.name,
    },
    items,
    ...(discoveryRails ? { discoveryRails } : {}),
    destinationSlug: destino,
    destinationLabel,
    emptyMessage,
  };
}

/** Listado vacío válido: usado por Studio sin red. Nunca contiene fixtures. */
export function emptyPublicListing(family: unknown, destino?: string | null): PublicListingDTO {
  return buildPublicListing({ family, destino: destino ?? null });
}
