import {
  BedDouble,
  CalendarDays,
  ChevronRight,
  Heart,
  Home,
  Landmark,
  Map,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { ExpandableText } from "@/components/ui/expandable-text";
import {
  TourismCard,
  type TourismCardVM,
} from "@/components/experience-builder/tourism-card/TourismCard";
import type { FacetDef } from "@/components/surfaces/TourismListingSurface";
import type { PublicListingDTO } from "@/lib/listings/listing-public-contract";
import { getPublicListingCardMedia } from "@/lib/listings/listing-public-reads.functions";
import { CardMediaGallery } from "@/components/experience-builder/tourism-card/CardMediaGallery";
import { attributeValues, humanizeAttributeValue } from "@/lib/business-attributes/types";
import { FavoriteButton } from "@/components/commerce/FavoriteButton";
import { cn } from "@/lib/utils";
import type { MapPinCategory } from "@/lib/maps/marker-clusters";
import { resolveMediaSource, type MediaAssetInput } from "@/lib/media/resolve-source";
import { openAluxFloating } from "@/lib/alux/floating-bus";
import {
  askAluxWithPreferenceMemory,
  normalizeTravelPreference,
} from "@/lib/alux/travel-preferences";
import { useTravelPreferences } from "@/lib/alux/use-travel-preferences";
import { AddToTravelPlanButton } from "@/components/traveler/AddToTravelPlanButton";
import {
  BusinessImpressionTracker,
  TrackClick,
} from "@/components/visibility/BusinessEventTrackers";
import type { FavoriteEntityKind } from "@/lib/traveler/traveler-favorites.functions";
import type { TravelItemKind } from "@/lib/traveler/travel-plans.functions";
import { placeFamilyFilterOptions } from "@/lib/places/place-taxonomy";

const MEDIA = "/api/public/studio-media/governed/v1p1c";

const InteractiveMap = lazy(() =>
  import("@/components/maps/InteractiveMap").then((module) => ({ default: module.InteractiveMap })),
);

type TerritorialListingFamily =
  | "hoteles"
  | "restaurantes"
  | "experiencias"
  | "casas-de-vacaciones"
  | "eventos"
  | "lugares"
  | "que-hacer"
  /** Familia genérica de empresas por categoría del CMS (cenotes, artesanías…). */
  | "empresas";

interface ListingItem {
  imageAsset?: MediaAssetInput;
  name: string;
  zone: string;
  copy: string;
  image: string;
  tags: string[];
  type: string;
  href?: string;
  startsAt?: string | null;
  source?: TourismCardVM;
  /** Filtros separados: para quién es y nivel de precio (no son servicios). */
  audienceTags?: string[];
  priceTags?: string[];
}

interface NearbyItem {
  name: string;
  zone: string;
  image: string;
}

interface ListingProfile {
  family: TerritorialListingFamily;
  breadcrumb: string;
  eyebrow: string;
  title: string;
  description: string;
  resultsTitle: string;
  itemLabel: string;
  searchLabel: string;
  searchPlaceholder: string;
  aluxQuestion: string;
  aluxOptions: string[];
  filters: string[];
  nearbyTitle: string;
  mapTitle: string;
  aluxMapTitle: string;
  aluxMapDescription: string;
  items: ListingItem[];
  nearby: NearbyItem[];
}

const HOTEL_ITEMS: ListingItem[] = [
  {
    name: "Hacienda San Servacio Boutique",
    zone: "Centro Histórico · Valladolid",
    copy: "Una casona serena para caminar la ciudad y comenzar desde aquí cada ruta.",
    image: `${MEDIA}/hotel-cover.jpg`,
    tags: ["Hotel boutique", "Alberca", "Desayuno yucateco"],
    type: "Hotel boutique",
  },
  {
    name: "Posada Calzada de los Frailes",
    zone: "Barrio de Sisal · Valladolid",
    copy: "Habitaciones alrededor de un patio de piedra, cerca del convento y la Calzada.",
    image: `${MEDIA}/hotel-gallery-1.jpg`,
    tags: ["Patio colonial", "Céntrico", "Viaje en pareja"],
    type: "Posada",
  },
  {
    name: "Casa de los Arcos",
    zone: "Centro · Valladolid",
    copy: "Una estancia íntima para explorar mercados, barrios y sabores caminando.",
    image: `${MEDIA}/hotel-gallery-2.jpg`,
    tags: ["Casa histórica", "Terraza", "Cerca del centro"],
    type: "Hotel urbano",
  },
];

const HOTEL_NEARBY: NearbyItem[] = [
  {
    name: "Hacienda de campo",
    zone: "A 28 km de Valladolid",
    image: `${MEDIA}/destination-gallery-1.jpg`,
  },
  {
    name: "Estancia junto al cenote",
    zone: "A 36 km de Valladolid",
    image: `${MEDIA}/experience-gallery-1.jpg`,
  },
];

const RESTAURANT_ITEMS: ListingItem[] = [
  {
    name: "Casa del Maíz · Cocina de Oriente",
    zone: "Centro Histórico · Valladolid",
    copy: "Recados, maíz y productos de temporada narran el Oriente Maya desde una mesa contemporánea.",
    image: `${MEDIA}/restaurant-cover.jpg`,
    tags: ["Cocina yucateca", "Producto local", "Ideal en pareja"],
    type: "Cocina de autor",
  },
  {
    name: "El Atrio del Mayab",
    zone: "Plaza principal · Valladolid",
    copy: "Sabores regionales frente al corazón de la ciudad, pensados para una comida sin prisa.",
    image: `${MEDIA}/restaurant-gallery-1.jpg`,
    tags: ["Regional", "Terraza", "En familia"],
    type: "Cocina regional",
  },
  {
    name: "Patio de los Frailes",
    zone: "Barrio de Sisal · Valladolid",
    copy: "Una cocina íntima junto a la Calzada, con ingredientes locales y ambiente de patio colonial.",
    image: `${MEDIA}/restaurant-gallery-2.jpg`,
    tags: ["Cena", "Patio colonial", "Opciones vegetarianas"],
    type: "Bistró yucateco",
  },
];

const RESTAURANT_NEARBY: NearbyItem[] = [
  {
    name: "Cocina de comunidad",
    zone: "A 18 km de Valladolid",
    image: `${MEDIA}/destination-gallery-1.jpg`,
  },
  {
    name: "Mesa junto al cenote",
    zone: "A 27 km de Valladolid",
    image: `${MEDIA}/experience-gallery-1.jpg`,
  },
];

const VACATION_RENTAL_ITEMS: ListingItem[] = [
  {
    name: "Casa de patio colonial",
    zone: "Centro Histórico · Valladolid",
    copy: "Una casa completa con patio de piedra y alberca privada para vivir la ciudad y explorar desde aquí.",
    image: `${MEDIA}/hotel-cover.jpg`,
    tags: ["Hasta 8 huéspedes", "3 recámaras", "Alberca privada"],
    type: "Casa completa",
  },
  {
    name: "Villa Sisal",
    zone: "Barrio de Sisal · Valladolid",
    copy: "Jardín, hamacas y cocina equipada cerca de la Calzada de los Frailes.",
    image: `${MEDIA}/hotel-gallery-1.jpg`,
    tags: ["Hasta 6 huéspedes", "Jardín", "Estancia larga"],
    type: "Villa",
  },
  {
    name: "Casa del camino a los cenotes",
    zone: "Zona de cenotes · Valladolid",
    copy: "Una estancia independiente para combinar descanso, naturaleza y recorridos cercanos.",
    image: `${MEDIA}/hotel-gallery-2.jpg`,
    tags: ["Hasta 10 huéspedes", "4 recámaras", "Estacionamiento"],
    type: "Casa rural",
  },
];

const VACATION_RENTAL_NEARBY: NearbyItem[] = [
  {
    name: "Villa cerca de Ek’ Balam",
    zone: "A 28 km de Valladolid",
    image: `${MEDIA}/destination-gallery-1.jpg`,
  },
  {
    name: "Estancia rumbo a Río Lagartos",
    zone: "A 46 km de Valladolid",
    image: `${MEDIA}/experience-gallery-1.jpg`,
  },
];

const EVENT_ITEMS: ListingItem[] = [
  {
    name: "Noche de Valladolid",
    zone: "Centro Histórico · Valladolid",
    copy: "Trova, patrimonio y sabores locales para vivir la ciudad cuando cae la tarde.",
    image: `${MEDIA}/destination-gallery-1.jpg`,
    tags: ["14 septiembre", "19:00 h", "Cultural", "Entrada libre"],
    type: "Cultura y tradición",
  },
  {
    name: "Encuentro de cocinas del Oriente",
    zone: "Barrio de Sisal · Valladolid",
    copy: "Cocineras, productores y mesas compartidas alrededor de los sabores de la región.",
    image: `${MEDIA}/restaurant-gallery-1.jpg`,
    tags: ["21 septiembre", "12:00 h", "Gastronomía", "En familia"],
    type: "Gastronomía",
  },
  {
    name: "Música bajo las estrellas",
    zone: "Calzada de los Frailes · Valladolid",
    copy: "Una velada íntima que conecta música yucateca con el paisaje nocturno de Valladolid.",
    image: `${MEDIA}/destination-cover.jpg`,
    tags: ["28 septiembre", "20:00 h", "Música", "Reservación"],
    type: "Música",
  },
];

const EVENT_NEARBY: NearbyItem[] = [
  {
    name: "Fiesta tradicional de comunidad",
    zone: "A 18 km de Valladolid",
    image: `${MEDIA}/destination-gallery-2.jpg`,
  },
  {
    name: "Agenda cultural de Espita",
    zone: "A 27 km de Valladolid",
    image: `${MEDIA}/experience-gallery-1.jpg`,
  },
];

const PROFILES: Record<TerritorialListingFamily, ListingProfile> = {
  hoteles: {
    family: "hoteles",
    breadcrumb: "Hoteles",
    eyebrow: "Dónde dormir",
    title: "Hoteles en Valladolid",
    description:
      "Encuentra una estancia que acompañe tu forma de viajar y te conecte con todo el territorio.",
    resultsTitle: "Hospedajes en Valladolid",
    itemLabel: "hotel",
    searchLabel: "Buscar hotel",
    searchPlaceholder: "Buscar hotel, zona o servicio",
    aluxQuestion: "¿Cómo te gustaría hospedarte?",
    aluxOptions: ["Boutique", "En pareja", "En familia", "Con piscina", "Cerca del centro"],
    filters: ["Zona", "Tipo de hospedaje", "Servicios"],
    nearbyTitle: "Opciones cerca de Valladolid",
    mapTitle: "Hoteles en Valladolid",
    aluxMapTitle: "Dormir bien también organiza la ruta.",
    aluxMapDescription:
      "Guarda opciones y Alux calculará noches, trayectos y experiencias cercanas.",
    items: HOTEL_ITEMS,
    nearby: HOTEL_NEARBY,
  },
  restaurantes: {
    family: "restaurantes",
    breadcrumb: "Restaurantes",
    eyebrow: "Dónde comer",
    title: "Restaurantes en Valladolid",
    description:
      "Descubre cocinas que cuentan el territorio con maíz, recados, producto local y hospitalidad vallisoletana.",
    resultsTitle: "Mesas en Valladolid",
    itemLabel: "restaurante",
    searchLabel: "Buscar restaurante",
    searchPlaceholder: "Buscar restaurante, cocina o zona",
    aluxQuestion: "¿Qué experiencia gastronómica buscas?",
    aluxOptions: ["Cocina local", "En pareja", "En familia", "Terraza", "Cerca de mí"],
    filters: ["Zona", "Tipo de cocina", "Ideal para"],
    nearbyTitle: "Sabores cerca de Valladolid",
    mapTitle: "Restaurantes en Valladolid",
    aluxMapTitle: "Cada mesa puede abrir una nueva ruta.",
    aluxMapDescription:
      "Guarda tus favoritos y Alux los combinará con mercados, barrios y experiencias cercanas.",
    items: RESTAURANT_ITEMS,
    nearby: RESTAURANT_NEARBY,
  },
  experiencias: {
    family: "experiencias",
    breadcrumb: "Experiencias",
    eyebrow: "Vive el Oriente Maya",
    title: "Experiencias en Valladolid",
    description:
      "Vivencias auténticas con comunidades, cocineros y guías locales del Oriente Maya.",
    resultsTitle: "Experiencias en Valladolid",
    itemLabel: "experiencia",
    searchLabel: "Buscar experiencia",
    searchPlaceholder: "Buscar experiencia, tipo o zona",
    aluxQuestion: "¿Qué experiencia buscas?",
    aluxOptions: ["Naturaleza", "Cultura maya", "Con guía local", "En familia", "Aventura"],
    filters: ["Zona", "Tipo de experiencia", "Ideal para"],
    nearbyTitle: "Experiencias cerca de Valladolid",
    mapTitle: "Experiencias en Valladolid",
    aluxMapTitle: "Cada experiencia abre una nueva ruta.",
    aluxMapDescription:
      "Guarda tus favoritas y Alux las combinará con traslados, tiempos y otros descubrimientos cercanos.",
    items: [],
    nearby: [],
  },
  "casas-de-vacaciones": {
    family: "casas-de-vacaciones",
    breadcrumb: "Casas de vacaciones",
    eyebrow: "Dónde quedarte",
    title: "Casas de vacaciones en Valladolid",
    description:
      "Encuentra una casa completa para tu grupo y úsala como punto de partida para descubrir todo el territorio.",
    resultsTitle: "Casas en Valladolid",
    itemLabel: "casa",
    searchLabel: "Buscar casa",
    searchPlaceholder: "Buscar casa, zona o servicio",
    aluxQuestion: "¿Cómo te gustaría vivir tu estancia?",
    aluxOptions: ["En familia", "En pareja", "Con amigos", "Con piscina", "Estancia larga"],
    filters: ["Zona", "Tipo de propiedad", "Espacios y servicios"],
    nearbyTitle: "Casas cerca de Valladolid",
    mapTitle: "Casas de vacaciones en Valladolid",
    aluxMapTitle: "Tu casa también organiza la ruta.",
    aluxMapDescription:
      "Guarda opciones y Alux conectará huéspedes, noches, trayectos y experiencias cercanas.",
    items: VACATION_RENTAL_ITEMS,
    nearby: VACATION_RENTAL_NEARBY,
  },
  eventos: {
    family: "eventos",
    breadcrumb: "Eventos",
    eyebrow: "Qué sucede",
    title: "Eventos en Valladolid",
    description:
      "Encuentra lo que sucede durante tu estancia y convierte cada fecha en una forma de descubrir el territorio.",
    resultsTitle: "Agenda en Valladolid",
    itemLabel: "evento",
    searchLabel: "Buscar evento",
    searchPlaceholder: "Buscar evento, fecha o sede",
    aluxQuestion: "¿Qué fechas estarás en la región?",
    aluxOptions: ["Este fin de semana", "En familia", "Cultura", "Gastronomía", "Entrada libre"],
    filters: ["Fecha", "Tipo de evento", "Ideal para"],
    nearbyTitle: "Eventos cerca de Valladolid",
    mapTitle: "Eventos en Valladolid",
    aluxMapTitle: "Tu agenda también puede descubrir territorio.",
    aluxMapDescription:
      "Dime tus fechas y Alux combinará eventos, trayectos y experiencias sin romper el ritmo del viaje.",
    items: EVENT_ITEMS,
    nearby: EVENT_NEARBY,
  },
  /* G4-PLACES · sin fixtures: la familia `lugares` sólo se alimenta del
     PublicListingDTO productivo (points_of_interest). */
  lugares: {
    family: "lugares",
    breadcrumb: "Lugares y sitios de interés",
    eyebrow: "Qué visitar",
    title: "Lugares y sitios de interés en Valladolid",
    description:
      "Cenotes, conventos, calles y sitios emblemáticos que cuentan la historia viva del Oriente Maya.",
    resultsTitle: "Lugares en Valladolid",
    itemLabel: "lugar",
    searchLabel: "Buscar lugar",
    searchPlaceholder: "Buscar lugar, tipo o zona",
    aluxQuestion: "¿Qué te gustaría descubrir?",
    aluxOptions: ["Cenotes", "Historia colonial", "Cultura maya", "Entrada libre", "Media jornada"],
    filters: ["Zona", "Tipo de lugar", "Categoría"],
    nearbyTitle: "Lugares cerca de Valladolid",
    mapTitle: "Lugares en Valladolid",
    aluxMapTitle: "Cada lugar abre una nueva ruta.",
    aluxMapDescription:
      "Guarda tus imprescindibles y Alux organizará recorridos, tiempos y combinaciones cercanas.",
    items: [],
    nearby: [],
  },
  "que-hacer": {
    family: "que-hacer",
    breadcrumb: "Qué hacer",
    eyebrow: "Inspírate en el territorio",
    title: "¿Qué hacer en el Oriente Maya de Yucatán?",
    description:
      "Cultura, naturaleza, aventura, gastronomía y eventos reunidos con la misma mirada editorial de Valladolid.mx.",
    resultsTitle: "Ideas para descubrir el Oriente Maya",
    itemLabel: "actividad",
    searchLabel: "Buscar qué hacer",
    searchPlaceholder: "Buscar actividad, destino o tema",
    aluxQuestion: "¿Qué necesitas para tu viaje?",
    aluxOptions: ["Primera visita", "Un día", "Naturaleza", "Cultura", "Cerca de Valladolid"],
    filters: ["Destino", "Tipo", "Tema"],
    nearbyTitle: "Más ideas del territorio",
    mapTitle: "Qué hacer en el Oriente Maya",
    aluxMapTitle: "Convierte tus guardados en un itinerario real.",
    aluxMapDescription:
      "Alux combina actividades, distancias y tiempo disponible sin convertir el viaje en una carrera.",
    items: [],
    nearby: [],
  },
  /* Perfil genérico de empresas por categoría del CMS. Usa exactamente la
     misma plantilla Premium aprobada; la ruta ajusta el copy con el nombre
     real de la categoría activa. No existe render alternativo. */
  empresas: {
    family: "empresas",
    breadcrumb: "Empresas",
    eyebrow: "Descubre el territorio",
    title: "Empresas en Valladolid",
    description:
      "Selección editorial de empresas verificadas del Oriente Maya de Yucatán, con ubicación, contacto y contexto territorial.",
    resultsTitle: "Empresas en Valladolid",
    itemLabel: "empresa",
    searchLabel: "Buscar",
    searchPlaceholder: "Buscar por nombre, zona o servicio",
    aluxQuestion: "¿Qué necesitas para tu viaje?",
    aluxOptions: ["Cerca del centro", "En familia", "En pareja", "Medio día", "Con guía"],
    filters: ["Zona", "Tipo", "Etiquetas"],
    nearbyTitle: "Más opciones del territorio",
    mapTitle: "Empresas en Valladolid",
    aluxMapTitle: "Guarda tus favoritos y arma tu viaje.",
    aluxMapDescription:
      "Alux combina lo que guardas con distancias, horarios y tiempo disponible del destino.",
    items: [],
    nearby: [],
  },
};

/**
 * Resuelve el alcance territorial del copy aprobado. El copy base está
 * redactado con Valladolid como marcador territorial; aquí se sustituye
 * por el destino activo o por la región completa en entradas globales.
 */
function territorialize(text: string, destinationLabel: string | null): string {
  if (destinationLabel) return text.replace(/Valladolid/g, destinationLabel);
  return text
    .replace(/cerca de Valladolid/g, "cerca del Oriente Maya")
    .replace(/en Valladolid/g, "del Oriente Maya de Yucatán")
    .replace(/de Valladolid/g, "del Oriente Maya de Yucatán")
    .replace(/Valladolid/g, "el Oriente Maya");
}

/**
 * Ajuste de copy para la familia genérica de empresas: permite usar el
 * nombre real de la categoría del CMS sin crear otra plantilla.
 */
export type TerritorialListingProfileOverride = Partial<
  Pick<
    ListingProfile,
    | "breadcrumb"
    | "eyebrow"
    | "resultsTitle"
    | "itemLabel"
    | "searchPlaceholder"
    | "nearbyTitle"
    | "mapTitle"
    | "filters"
  >
>;

export function TerritorialListingReviewSurface({
  family = "hoteles",
  dto,
  titleOverride,
  subtitleOverride,
  facets = [],
  nearbyItems,
  lockedDestinationLabel,
  profileOverride,
}: {
  family?: TerritorialListingFamily;
  dto?: PublicListingDTO;
  titleOverride?: string | null;
  subtitleOverride?: string | null;
  facets?: FacetDef[];
  /** Eventos de otros destinos: sección de descubrimiento separada. */
  nearbyItems?: readonly TourismCardVM[];
  /** Contexto territorial bloqueado (listado dentro de un destino). */
  lockedDestinationLabel?: string | null;
  profileOverride?: TerritorialListingProfileOverride;
}) {
  const baseProfile = PROFILES[family];
  // Alcance territorial real: destino activo cuando la entrada lo declara,
  // región completa cuando la entrada es global. Nunca un destino por defecto.
  const scopeLabel = lockedDestinationLabel ?? dto?.destinationLabel ?? null;
  const overrideKey = JSON.stringify(profileOverride ?? null);
  const profile = useMemo(
    () => ({
      ...baseProfile,
      title: titleOverride?.trim() || territorialize(baseProfile.title, scopeLabel),
      description: subtitleOverride?.trim() || baseProfile.description,
      resultsTitle: territorialize(baseProfile.resultsTitle, scopeLabel),
      nearbyTitle: territorialize(baseProfile.nearbyTitle, scopeLabel),
      mapTitle: territorialize(baseProfile.mapTitle, scopeLabel),
      ...(JSON.parse(overrideKey) as Partial<ListingProfile> | null),
    }),
    [baseProfile, overrideKey, scopeLabel, subtitleOverride, titleOverride],
  );
  const [query, setQuery] = useState("");
  const [zone, setZone] = useState("");
  const [primary, setPrimary] = useState("");
  const [secondary, setSecondary] = useState("");
  const items = useMemo(
    () => (dto ? dto.items.map((item) => listingItemFromDTO(item, profile)) : profile.items),
    [dto, profile],
  );
  if (family === "eventos") {
    return (
      <EventListingBody
        profile={profile}
        items={items}
        dto={dto}
        nearbyItems={nearbyItems}
        lockedDestinationLabel={lockedDestinationLabel ?? dto?.destinationLabel ?? null}
      />
    );
  }
  if (family === "que-hacer") {
    return (
      <QueHacerDiscoveryBody
        profile={profile}
        dto={dto}
        lockedDestinationLabel={lockedDestinationLabel ?? dto?.destinationLabel ?? null}
      />
    );
  }
  if (family === "lugares") {
    return (
      <PlaceListingBody
        profile={profile}
        items={items}
        dto={dto}
        nearbyItems={nearbyItems}
        lockedDestinationLabel={lockedDestinationLabel ?? dto?.destinationLabel ?? null}
      />
    );
  }
  return (
    <TerritorialListingBody
      profile={profile}
      items={items}
      dto={dto}
      query={query}
      setQuery={setQuery}
      zone={zone}
      setZone={setZone}
      primary={primary}
      setPrimary={setPrimary}
      secondary={secondary}
      setSecondary={setSecondary}
      facets={facets}
    />
  );
}

function tourismItemZone(item: TourismCardVM): string | null {
  const structured = attributeValues(item.filterAttributes?.zone)[0];
  return structured ? humanizeAttributeValue(structured) : null;
}

/** Persist the territory on existing public catalogs; Studio stays local. */
function useCatalogTerritory(items: readonly TourismCardVM[]) {
  const location = useLocation();
  const navigate = useNavigate();
  return (label: string) => {
    const path = location.pathname.replace(/\/$/, "");
    if (!["/que-hacer", "/lugares", "/hoteles", "/restaurantes", "/casas-de-vacaciones", "/eventos"].includes(path) && !path.startsWith("/oriente-maya/categoria/")) return;
    const item = items.find((card) => card.location?.label === label || (card.entityKind === "destination" && card.name === label));
    const slug = item?.href?.match(/^\/oriente-maya\/([^/?]+)/)?.[1];
    if (label && !slug) return;
    void navigate({ to: ".", search: (previous: Record<string, unknown>) => {
      const { destino: _destino, destination: _destination, ...rest } = previous;
      return { ...rest, ...(slug ? { destino: slug } : {}) };
    } });
  };
}

function QueHacerDiscoveryBody({
  profile,
  dto,
  lockedDestinationLabel,
}: {
  profile: ListingProfile;
  dto?: PublicListingDTO;
  lockedDestinationLabel: string | null;
}) {
  const [territory, setTerritory] = useState("");
  const [showMapMobile, setShowMapMobile] = useState(false);
  const rails = useMemo(() => dto?.discoveryRails ?? [], [dto?.discoveryRails]);
  const isDestinationScope = Boolean(lockedDestinationLabel || dto?.destinationSlug);
  const allItems = useMemo(() => rails.flatMap((rail) => [...rail.items]), [rails]);
  const persistTerritory = useCatalogTerritory(allItems);
  useEffect(() => { setTerritory(""); }, [dto?.destinationSlug]);
  const territories = useMemo(
    () =>
      unique(
        allItems.flatMap((item) => {
          if (isDestinationScope) {
            const itemTerritory = tourismItemZone(item);
            return itemTerritory ? [itemTerritory] : [];
          }
          const itemTerritory =
            item.entityKind === "destination" ? item.name : (item.location?.label ?? null);
          return itemTerritory ? [itemTerritory] : [];
        }),
      ),
    [allItems, isDestinationScope],
  );
  const filteredRails = useMemo(
    () =>
      rails.map((rail) => ({
        ...rail,
        items: territory
          ? rail.items.filter((item) =>
              isDestinationScope
                ? tourismItemZone(item) === territory
                : item.entityKind === "destination"
                  ? item.name === territory
                  : item.location?.label === territory,
            )
          : rail.items,
      })),
    [isDestinationScope, rails, territory],
  );
  const visibleItems = filteredRails.flatMap((rail) => [...rail.items]);
  const mappedItems = visibleItems.filter(
    (item) => item.coordinates?.lat != null && item.coordinates?.lng != null,
  );

  return (
    <div className="bg-[var(--background)] pb-4 text-[var(--foreground)] sm:pb-6">
      {/* Studio Standard v1.0 · E5 · Listados: marcadores de región para el
          constructor. Sólo atributos de datos; la maqueta aprobada no cambia. */}
      <div data-eb-section="hero">
        <ListingIntro profile={profile} compact />
      </div>
      <AluxBar profile={profile} />

      {territories.length ? (
        <section
          data-eb-section="territorio"
          className="mt-5 border-y border-[var(--border)] py-4"
          aria-label="Filtro territorial"
        >
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[var(--brand-primary-strong)]">
                Explora el territorio
              </p>
              <h2 className="mt-1 font-display text-xl sm:text-2xl">
                {isDestinationScope ? "Zonas de este destino" : "Filtrar por destino"}
              </h2>
            </div>
            {territory ? (
              <button
                type="button"
                onClick={() => setTerritory("")}
                className="shrink-0 text-sm font-semibold text-[var(--selva)] hover:underline"
              >
                Ver todo
              </button>
            ) : null}
          </div>
          <div className="mt-3 flex snap-x snap-mandatory gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {territories.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => { const next = territory === option ? "" : option; setTerritory(next); if (!isDestinationScope) persistTerritory(next); }}
                aria-pressed={territory === option}
                className={cn(
                  "min-h-10 shrink-0 snap-start rounded-full border px-4 text-sm font-semibold transition",
                  territory === option
                    ? "border-[var(--selva)] bg-[var(--selva)] text-[var(--selva-foreground)]"
                    : "border-[var(--border)] bg-card text-foreground hover:border-[var(--selva)]/50",
                )}
              >
                {option}
              </button>
            ))}
          </div>
        </section>
      ) : null}

      <div data-eb-section="carriles" className="mt-7 space-y-10">
        {filteredRails.map((rail) => {
          if (!rail.items.length) return null;
          return (
            <section key={rail.id} aria-labelledby={`que-hacer-${rail.id}`}>
              <header className="mb-3 flex items-end justify-between gap-4">
                <div className="min-w-0">
                  <h2 id={`que-hacer-${rail.id}`} className="font-display text-2xl sm:text-3xl">
                    {rail.title}
                  </h2>
                  <ExpandableText lines={4} className="mt-1 text-sm text-[var(--muted-foreground)]">{rail.subtitle}</ExpandableText>
                </div>
                <a
                  href={rail.seeAllHref}
                  className="hidden shrink-0 text-sm font-semibold text-[var(--selva)] hover:underline sm:block"
                >
                  Ver todos
                </a>
              </header>
              <ul className="flex snap-x snap-mandatory scroll-px-1 gap-4 overflow-x-auto pb-3 pr-4 [scrollbar-width:thin]">
                {rail.items.map((item) => (
                  <li
                    key={`${rail.id}-${item.id}`}
                    className="w-[76%] max-w-[17rem] shrink-0 snap-start sm:w-[15rem]"
                  >
                    <QueHacerDiscoveryCard
                      item={listingItemFromDTO(item, profile)}
                      trackingSurface="que-hacer"
                      trackingRail={rail.id}
                    />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      {!visibleItems.length ? (
        <div className="mt-7 rounded-2xl border border-dashed border-[var(--border)] bg-card p-8 text-center text-sm text-[var(--muted-foreground)]">
          No encontramos opciones publicadas con ese filtro. Prueba otro destino o zona.
        </div>
      ) : null}

      {mappedItems.length ? (
        <div className="mt-10">
          <button
            type="button"
            onClick={() => setShowMapMobile((current) => !current)}
            className="mb-3 inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--border)] bg-card px-4 text-sm font-semibold lg:hidden"
          >
            <Map className="size-4" aria-hidden />
            {showMapMobile ? "Ocultar mapa" : "Ver mapa de los resultados"}
          </button>
          <div
            className={cn(
              "overflow-hidden rounded-2xl border border-[var(--border)]",
              showMapMobile ? "block" : "hidden lg:block",
            )}
          >
            <Suspense
              fallback={<div className="h-72 animate-pulse bg-[var(--brand-surface-soft)]" />}
            >
              <InteractiveMap
                lat={mappedItems[0].coordinates?.lat ?? 20.69}
                lng={mappedItems[0].coordinates?.lng ?? -88.2}
                zoom={isDestinationScope ? 12 : 9}
                markerTitle={mappedItems[0].name}
                markers={mappedItems.flatMap((item) =>
                  item.coordinates
                    ? [
                        {
                          lat: item.coordinates.lat,
                          lng: item.coordinates.lng,
                          title: item.name,
                          href: item.href,
                        },
                      ]
                    : [],
                )}
                className="h-72 sm:h-96"
              />
            </Suspense>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function TerritorialListingBody({
  profile,
  items,
  dto,
  query,
  setQuery,
  zone,
  setZone,
  primary,
  setPrimary,
  secondary,
  setSecondary,
  facets,
}: {
  profile: ListingProfile;
  items: ListingItem[];
  dto?: PublicListingDTO;
  query: string;
  setQuery: (v: string) => void;
  zone: string;
  setZone: (v: string) => void;
  primary: string;
  setPrimary: (v: string) => void;
  secondary: string;
  setSecondary: (v: string) => void;
  facets: FacetDef[];
}) {
  const compactDiscovery = profile.family === "que-hacer";
  const [showMapMobile, setShowMapMobile] = useState(false);
  const [activeFacets, setActiveFacets] = useState<Record<string, string>>({});
  const [destination, setDestination] = useState("");
  const persistDestination = useCatalogTerritory(dto?.items ?? []);
  useEffect(() => { setDestination(""); }, [dto?.destinationSlug]);
  const [audience, setAudience] = useState("");
  const [price, setPrice] = useState("");
  const destinations = useMemo(() => unique(items.map((item) => itemDestination(item))), [items]);
  // «Colonia»: sólo zonas reales dentro del destino; el nombre del destino
  // (o de otro destino) no es una colonia y va al filtro «Destino».
  const destinationKeys = useMemo(() => new Set(destinations.map(normalize)), [destinations]);
  const colonyOf = (item: ListingItem) => {
    const value = itemZone(item);
    return destinationKeys.has(normalize(value)) ? "" : value;
  };
  const zones = useMemo(
    () => unique(items.map((item) => colonyOf(item))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, destinationKeys],
  );
  const primaryValues = useMemo(() => unique(items.map((item) => item.type)), [items]);
  const secondaryValues = useMemo(
    () => unique(items.flatMap((item) => item.tags)).slice(0, 18),
    [items],
  );
  const audienceValues = useMemo(
    () => unique(items.flatMap((item) => item.audienceTags ?? [])),
    [items],
  );
  const priceValues = useMemo(
    () => sortPriceLevels(unique(items.flatMap((item) => item.priceTags ?? []))),
    [items],
  );
  const filteredItems = useMemo(() => {
    const needle = normalize(query);
    return items.filter((item) => {
      if (destination && itemDestination(item) !== destination) return false;
      if (zone && colonyOf(item) !== zone) return false;
      if (audience && !(item.audienceTags ?? []).includes(audience)) return false;
      if (price && !(item.priceTags ?? []).includes(price)) return false;
      if (primary && item.type !== primary) return false;
      if (secondary && !item.tags.includes(secondary)) return false;
      if (
        facets.some((facet) => {
          const selected = activeFacets[facet.id];
          return selected && (!item.source || facet.extract(item.source) !== selected);
        })
      )
        return false;
      if (!needle) return true;
      return normalize(
        [item.name, item.zone, item.copy, item.type, ...item.tags].join(" "),
      ).includes(needle);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFacets, audience, destination, facets, items, price, primary, query, secondary, zone]);
  const mappedItems = filteredItems.filter(
    (item) => item.source?.coordinates?.lat != null && item.source?.coordinates?.lng != null,
  );
  /* Valladolid arranca con ~200 empresas: la lista muestra bloques de
     LISTING_PAGE_SIZE (múltiplo de 4, así cada espacio comercial conserva su
     lugar) y «Ver más» agrega el siguiente; el mapa sigue mostrando todo lo
     filtrado. Cambiar un filtro vuelve al primer bloque. */
  const [visibleCount, setVisibleCount] = useState(LISTING_PAGE_SIZE);
  useEffect(() => {
    setVisibleCount(LISTING_PAGE_SIZE);
  }, [activeFacets, audience, destination, price, primary, query, secondary, zone]);
  /* Estilo Airbnb: las tarjetas fuera del primer bloque llegan sin las
     versiones optimizadas de su foto. Se piden por id para lo visible y el
     siguiente bloque, así «Ver más» ya las encuentra listas. */
  const [loadedMedia, setLoadedMedia] = useState<Record<string, MediaAssetInput>>({});
  const requestedMedia = useRef(new Set<string>());
  const deferredIds = useMemo(() => new Set(dto?.deferredMediaIds ?? []), [dto]);
  const upcomingDeferred = filteredItems
    .slice(0, visibleCount + LISTING_PAGE_SIZE)
    .map((item) => item.source?.id)
    .filter((id): id is string => Boolean(id && deferredIds.has(id) && !requestedMedia.current.has(id)));
  const upcomingKey = upcomingDeferred.join(",");
  useEffect(() => {
    if (!dto || !upcomingKey) return;
    const ids = upcomingKey.split(",");
    ids.forEach((id) => requestedMedia.current.add(id));
    void getPublicListingCardMedia({
      data: { family: dto.family, destino: dto.destinationSlug, ids },
    })
      .then((media) => setLoadedMedia((prev) => ({ ...prev, ...media })))
      .catch(() => ids.forEach((id) => requestedMedia.current.delete(id)));
  }, [dto, upcomingKey]);
  const visibleItems = filteredItems.slice(0, visibleCount).map((item) => {
    const media = item.source?.id ? loadedMedia[item.source.id] : undefined;
    return media ? { ...item, imageAsset: media } : item;
  });
  const remainingItems = filteredItems.length - visibleItems.length;
  return (
    <div className="bg-[var(--background)] pb-4 text-[var(--foreground)] sm:pb-6">
      <div className="w-full">
        {/* Studio Standard v1.0 · E5 · Listados: regiones marcadas para el
            constructor. Sólo atributos de datos, sin cambio visual. */}
        <div data-eb-section="hero">
          <ListingIntro profile={profile} compact={compactDiscovery} />
        </div>
        <AluxBar profile={profile} />
        <div data-eb-section="territorio">
          <Filters
            profile={profile}
            query={query}
            setQuery={setQuery}
            zone={zone}
            setZone={setZone}
            zones={zones}
            primary={primary}
            setPrimary={setPrimary}
            primaryValues={primaryValues}
            secondary={secondary}
            setSecondary={setSecondary}
            secondaryValues={secondaryValues}
            facets={facets}
            activeFacets={activeFacets}
            setActiveFacets={setActiveFacets}
            hasMap={mappedItems.length > 0}
            onShowMap={() => setShowMapMobile(true)}
            compact={compactDiscovery}
            extraSelects={[
              ...(destinations.length > 1
                ? [{ label: "Destino", value: destination, setValue: (value: string) => { setDestination(value); persistDestination(value); }, options: destinations, first: true }]
                : []),
              { label: "Ideal para", value: audience, setValue: setAudience, options: audienceValues },
              { label: "Precio", value: price, setValue: setPrice, options: priceValues },
            ]}
            onClearExtra={() => {
              setDestination("");
              setAudience("");
              setPrice("");
            }}
          />
        </div>

        <div
          className={`${compactDiscovery ? "mt-4" : "mt-5"} grid items-start gap-6 ${
            mappedItems.length
              ? compactDiscovery
                ? "lg:grid-cols-[minmax(0,1.35fr)_minmax(20rem,.65fr)] xl:grid-cols-[minmax(0,1.45fr)_minmax(22rem,.55fr)]"
                : "lg:grid-cols-[minmax(0,1.04fr)_minmax(22rem,.76fr)] xl:grid-cols-[minmax(0,1.08fr)_minmax(25rem,.72fr)]"
              : "grid-cols-1"
          }`}
        >
          <div id="resultados" data-eb-section="resultados" className="min-w-0">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[var(--brand-primary-strong)]">
                  Primero en el destino
                </p>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl">{profile.resultsTitle}</h2>
              </div>
              <p className="shrink-0 text-sm text-[var(--muted-foreground)]">
                {filteredItems.length} {filteredItems.length === 1 ? "opción" : "opciones"}
              </p>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {visibleItems.map((item) =>
                compactDiscovery ? (
                  <QueHacerDiscoveryCard key={item.source?.id ?? item.name} item={item} />
                ) : (
                  <ListingCard
                    key={item.name}
                    item={item}
                    featured={item.source?.commercialPlacement === "contratado"}
                    profile={profile}
                  />
                ),
              )}
              {!filteredItems.length ? (
                <div className="rounded-2xl border border-[var(--border)] bg-card p-8 text-center text-sm text-[var(--muted-foreground)]">
                  No encontramos opciones con esos filtros. Prueba quitando una selección.
                </div>
              ) : null}
            </div>

            {remainingItems > 0 ? (
              <div className="mt-5 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((n) => n + LISTING_PAGE_SIZE)}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[var(--selva)] px-5 text-sm font-semibold text-[var(--selva)] transition hover:bg-[var(--selva)]/10"
                >
                  Ver más opciones ({remainingItems})
                </button>
              </div>
            ) : null}

            {!dto ? <NearbySection profile={profile} /> : null}
          </div>

          {mappedItems.length ? (
            <MapPanel
              profile={profile}
              items={mappedItems}
              showMobile={showMapMobile}
              onClose={() => setShowMapMobile(false)}
              compact={compactDiscovery}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** Ícono de los pines del listado según su familia. */
function listingPinCategory(family: string): MapPinCategory {
  if (family === "hoteles") return "hotel";
  if (family === "restaurantes") return "restaurante";
  if (family === "casas-de-vacaciones") return "casa";
  if (family === "que-hacer" || family === "experiencias") return "experiencia";
  if (family === "lugares") return "lugar";
  return "otro";
}

/** Tarjetas por bloque en listados largos; múltiplo de 4 por los espacios comerciales. */
const LISTING_PAGE_SIZE = 12;

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function unique(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean))).sort((a, b) => a.localeCompare(b, "es"));
}

const GENERIC_CUISINE_VALUES = new Set(["restaurante", "restaurantes", "bar", "bares", "snack-bar"]);

const PRICE_ORDER = ["economico", "medio", "alto", "premium", "lujo"];
function sortPriceLevels(values: string[]): string[] {
  const rank = (v: string) => {
    const i = PRICE_ORDER.indexOf(normalize(v));
    return i === -1 ? PRICE_ORDER.length : i;
  };
  return [...values].sort((a, b) => rank(a) - rank(b));
}

/** Destino de la tarjeta según su dirección territorial `/oriente-maya/<destino>/…`. */
function itemDestination(item: ListingItem): string {
  const slug = item.href?.match(/^\/oriente-maya\/([^/?#]+)\//)?.[1];
  return item.source?.location?.label ?? (slug && slug !== "categoria" ? humanizeAttributeValue(slug) : "");
}

function itemZone(item: ListingItem): string {
  const structured = item.source ? attributeValues(item.source.filterAttributes?.zone)[0] : null;
  return humanizeAttributeValue(structured ?? item.zone);
}

function listingItemFromDTO(item: TourismCardVM, profile: ListingProfile): ListingItem {
  const typeKey =
    profile.family === "eventos"
      ? "event_type"
      : profile.family === "lugares"
        ? "place_type"
        : profile.family === "restaurantes"
          ? "cuisine_type"
          : profile.family === "casas-de-vacaciones"
            ? "property_type"
            : "hotel_type";
  const secondaryKeys =
    profile.family === "eventos"
      ? ["date_range", "audience", "accessibility", "venue_type", "admission_type"]
      : profile.family === "lugares"
        ? [
            "experience_category",
            "admission_type",
            "accessibility",
            "amenities",
            "duration",
            "best_time",
          ]
        : profile.family === "restaurantes"
          ? ["dining_experience", "services", "dietary_options", "meal_period", "traveler_profile"]
          : profile.family === "casas-de-vacaciones"
            ? [
                "capacity",
                "bedrooms",
                "amenities",
                "stay_features",
                "traveler_profile",
                "price_level",
              ]
            : ["services", "amenities", "accessibility", "traveler_profile", "price_level"];
  // «Restaurante» o «Bares» no son un tipo de cocina: se toma el siguiente valor real.
  const typeValues = attributeValues(item.filterAttributes?.[typeKey]);
  const structuredType =
    profile.family === "restaurantes"
      ? typeValues.find((value) => !GENERIC_CUISINE_VALUES.has(normalize(value)))
      : typeValues[0];
  const tagsFor = (keys: string[]) =>
    keys.flatMap((key) => attributeValues(item.filterAttributes?.[key]).map(humanizeAttributeValue));
  const separable = profile.family !== "eventos" && profile.family !== "lugares";
  const audienceTags = separable ? tagsFor(["traveler_profile"]) : [];
  const priceTags = separable ? tagsFor(["price_level"]) : [];
  const structuredTags = tagsFor(
    separable
      ? secondaryKeys.filter((key) => key !== "traveler_profile" && key !== "price_level")
      : secondaryKeys,
  );
  return {
    name: item.name,
    zone: item.location?.label ?? profile.breadcrumb,
    copy: item.tagline ?? "",
    // Sin medio CMS acreditado, la variante editorial elimina el marco de
    // imagen. Nunca usa fotografías de otra entidad o familia como relleno.
    image: item.mediaUrl ?? "",
    imageAsset: item.mediaAsset,
    tags: unique([
      ...structuredTags,
      ...item.highlights,
      ...item.badges.map((badge) => badge.label),
    ]),
    audienceTags: unique(audienceTags),
    priceTags: unique(priceTags),
    type: structuredType
      ? humanizeAttributeValue(structuredType)
      : profile.family === "restaurantes"
        ? ""
        : item.eyebrow?.trim() || profile.itemLabel,
    href: item.href ?? undefined,
    startsAt: item.startsAt ?? null,

    source: item,
  };
}

/**
 * 3H · El rastro territorial es responsabilidad única de
 * `BreadcrumbTerritorial` en `PublicShell` (compacto, contextual y con
 * tokens del sistema). Esta superficie ya no renderiza uno paralelo.
 */

function ListingIntro({
  profile,
  compact = false,
}: {
  profile: ListingProfile;
  compact?: boolean;
}) {
  const Icon =
    profile.family === "eventos"
      ? CalendarDays
      : profile.family === "lugares"
        ? Landmark
        : profile.family === "restaurantes"
          ? UtensilsCrossed
          : profile.family === "casas-de-vacaciones"
            ? Home
            : BedDouble;
  return (
    <header
      className={`grid border-y border-[var(--border)] sm:grid-cols-[1fr_auto] sm:items-end ${
        compact ? "gap-3 py-4 sm:py-5" : "gap-5 py-6 sm:py-8"
      }`}
    >
      <div className="max-w-3xl">
        <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.2em] text-[var(--brand-primary-strong)]">
          <Icon className="size-4" aria-hidden /> {profile.eyebrow}
        </p>
        <h1 className={`${compact ? "mt-2" : "mt-3"} font-display text-display-hero`}>
          {profile.title}
        </h1>
        <ExpandableText lines={4}
          className={`${compact ? "mt-2" : "mt-3"} max-w-2xl text-base leading-6 text-[var(--muted-foreground)] sm:text-lg sm:leading-7`}
        >
          {profile.description}
        </ExpandableText>
      </div>
      <button className="inline-flex min-h-11 w-fit items-center justify-center gap-2 justify-self-start rounded-full border border-[var(--selva)] px-5 text-sm font-semibold text-[var(--selva)] transition hover:bg-[var(--selva)]/10 sm:justify-self-end">
        <Heart className="size-4" aria-hidden /> Ver mi viaje
      </button>
    </header>
  );
}

function AluxBar({ profile }: { profile: ListingProfile }) {
  /* Alux ya recuerda la intención del viajero: la opción vigente se marca. */
  const remembered = useTravelPreferences();
  const isRemembered = (option: string) => {
    const canonical = normalizeTravelPreference(option);
    return Boolean(canonical && remembered.some((p) => p.slug === canonical.slug));
  };
  return (
    <section
      className="mt-5 overflow-hidden rounded-2xl border border-[var(--selva)]/20 bg-[var(--selva)]/[.06] text-[var(--brand-territory-deep)]"
      aria-label="Alux, concierge IA"
    >
      <div className="grid gap-2.5 p-3 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-3 lg:grid-cols-[auto_1fr_auto]">
        <div className="flex items-center gap-2.5">
          <img
            src="/brand/alux/webp/alux-ia-avatar-64.webp"
            alt="Alux"
            className="size-8 shrink-0 object-contain"
          />
          <div className="min-w-0">
            <p className="font-display text-sm leading-none">Alux</p>
            <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">Tu concierge IA</p>
          </div>
        </div>
        <div className="min-w-0 sm:pl-2">
          <p className="line-clamp-2 max-w-2xl text-sm font-semibold">{profile.aluxQuestion}</p>
          <div className="mt-1.5 flex gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {profile.aluxOptions.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() =>
                  askAluxWithPreferenceMemory({
                    surface: "territorial-listing",
                    prompt: option,
                    hint: `Ayúdame con ${profile.itemLabel}. Mi preferencia es: ${option}. Usa Mi Viaje y explica cada recomendación.`,
                  })
                }
                aria-pressed={isRemembered(option)}
                className={cn(
                  "relative h-8 shrink-0 rounded-full border px-3 text-xs font-medium text-[var(--brand-territory-deep)] transition hover:border-[var(--selva)]/50 before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2 before:content-['']",
                  isRemembered(option)
                    ? "border-[var(--selva)] bg-[var(--selva)]/15 font-semibold"
                    : "border-[var(--selva)]/25 bg-card/70",
                )}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            askAluxWithPreferenceMemory({
              surface: "territorial-listing",
              hint: `Ayúdame a elegir entre estas opciones (${profile.itemLabel}) usando el contexto real de Mi Viaje.`,
            })
          }
          className="hidden min-h-11 shrink-0 items-center gap-2 rounded-full border border-[var(--selva)] px-4 text-sm font-semibold text-[var(--selva)] transition hover:bg-[var(--selva)]/10 lg:inline-flex"
        >
          Recomiéndame <Sparkles className="size-4" aria-hidden />
        </button>
      </div>
    </section>
  );
}

function Filters({
  profile,
  query,
  setQuery,
  zone,
  setZone,
  zones,
  primary,
  setPrimary,
  primaryValues,
  secondary,
  setSecondary,
  secondaryValues,
  facets,
  activeFacets,
  setActiveFacets,
  hasMap,
  onShowMap,
  compact = false,
  extraSelects = [],
  onClearExtra,
}: {
  profile: ListingProfile;
  query: string;
  setQuery: (value: string) => void;
  zone: string;
  setZone: (value: string) => void;
  zones: string[];
  primary: string;
  setPrimary: (value: string) => void;
  primaryValues: string[];
  secondary: string;
  setSecondary: (value: string) => void;
  secondaryValues: string[];
  facets: FacetDef[];
  activeFacets: Record<string, string>;
  setActiveFacets: (value: Record<string, string>) => void;
  hasMap: boolean;
  onShowMap: () => void;
  compact?: boolean;
  extraSelects?: Array<{
    label: string;
    value: string;
    setValue: (value: string) => void;
    options: string[];
    first?: boolean;
  }>;
  onClearExtra?: () => void;
}) {
  // «Zona» agrupa colonias del destino; el destino tiene su propio filtro.
  // El tercer filtro conserva su nombre salvo «Ideal para», que ahora es
  // un filtro aparte (para quién es) y deja aquí sólo servicios.
  const thirdLabel = profile.filters[2] === "Ideal para" ? "Servicios" : profile.filters[2];
  const hasAudience = extraSelects.some((s) => s.label === "Ideal para" && s.options.length > 0);
  const zoneLabel = profile.filters[0] === "Zona" ? "Colonia" : profile.filters[0];
  const selects = [
    ...extraSelects.filter((s) => s.first),
    { label: zoneLabel, value: zone, setValue: setZone, options: zones },
    { label: profile.filters[1], value: primary, setValue: setPrimary, options: primaryValues },
    {
      label: hasAudience ? thirdLabel : profile.filters[2],
      value: secondary,
      setValue: setSecondary,
      options: secondaryValues,
    },
    ...extraSelects.filter((s) => !s.first),
  ].filter((s) => s.options.length > 0 || s.value);
  return (
    <section
      className={`${compact ? "mt-3 p-2.5 sm:p-3" : "mt-4 p-3 sm:p-4"} rounded-2xl border border-[var(--border)] bg-card shadow-sm`}
    >
      <div className="flex snap-x gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex-wrap lg:overflow-visible lg:pb-0 lg:[&>label]:min-w-[10rem] lg:[&>label]:flex-1">
        <label className="relative min-w-[12.5rem] lg:min-w-0">
          <Search
            className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--muted-foreground)]"
            aria-hidden
          />
          <span className="sr-only">{profile.searchLabel}</span>
          <input
            placeholder={profile.searchPlaceholder}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] pl-10 pr-3 text-sm outline-none"
          />
        </label>
        {hasMap ? (
          <button
            type="button"
            onClick={onShowMap}
            className={`inline-flex min-h-11 min-w-max snap-start items-center justify-center gap-2 rounded-xl bg-[var(--selva)] px-4 text-sm font-semibold text-white ${compact ? "lg:hidden" : "sm:hidden"}`}
          >
            <Map className="size-4" aria-hidden /> Ver mapa
          </button>
        ) : null}
        {facets.map((facet) => (
          <label key={facet.id} className="relative min-w-max lg:min-w-0">
            <span className="sr-only">{facet.label}</span>
            <select
              aria-label={facet.label}
              value={activeFacets[facet.id] ?? ""}
              onChange={(event) =>
                setActiveFacets({ ...activeFacets, [facet.id]: event.target.value })
              }
              className="min-h-11 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--background)] pl-4 pr-9 text-sm"
            >
              <option value="">{facet.label}: todos</option>
              {facet.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                  {option.count != null ? ` (${option.count})` : ""}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs">
              ⌄
            </span>
          </label>
        ))}
        {selects.map(({ label, value, setValue, options }) => (
          <label key={label} className="relative min-w-max lg:min-w-0">
            <span className="sr-only">{label}</span>
            <select
              aria-label={label}
              value={value}
              onChange={(event) => setValue(event.target.value)}
              className="min-h-11 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--background)] pl-4 pr-9 text-sm"
            >
              <option value="">{label}: todos</option>
              {options.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs">
              ⌄
            </span>
          </label>
        ))}
        <button
          type="button"
          onClick={() => {
            setQuery("");
            setZone("");
            setPrimary("");
            setSecondary("");
            setActiveFacets({});
            onClearExtra?.();
          }}
          className="inline-flex min-h-11 min-w-max items-center justify-center gap-2 rounded-xl bg-[var(--brand-surface-soft)] px-4 text-sm font-semibold"
        >
          <SlidersHorizontal className="size-4" aria-hidden /> Limpiar
        </button>
      </div>
    </section>
  );
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Traduce la entidad de la tarjeta a los kinds ya soportados. */
function savableKinds(source?: TourismCardVM): {
  favorite: FavoriteEntityKind | null;
  travel: TravelItemKind | null;
} {
  if (!source || !UUID_RE.test(source.id)) return { favorite: null, travel: null };
  switch (source.entityKind) {
    case "business":
    case "hotel":
    case "restaurant":
      return { favorite: "business", travel: "business" };
    case "product":
    case "experience":
      return { favorite: "product", travel: "product" };
    case "promotion":
      return { favorite: "promotion", travel: null };
    case "event":
      return { favorite: null, travel: "event" };
    case "place":
      return { favorite: null, travel: "place" };
    case "destination":
      return { favorite: null, travel: "destination" };
    default:
      return { favorite: null, travel: null };
  }
}

/**
 * Autoridad visual compartida de las tarjetas de listado territorial.
 * Con portada acreditada: imagen protagonista arriba (4:3), favorito sobre
 * la imagen y ficha compacta debajo. Sin portada: marcador editorial
 * aprobado con altura controlada (nunca un hueco vacío ni fotografía ajena).
 * Las acciones sólo se muestran cuando la entidad las soporta: ningún
 * botón visible queda sin efecto.
 */
function ListingCard({
  item,
  featured,
  profile,
  compactFallback = false,
}: {
  item: ListingItem;
  featured: boolean;
  profile: ListingProfile;
  compactFallback?: boolean;
}) {
  const tags = item.tags.slice(0, 3);
  const kinds = savableKinds(item.source);
  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-card shadow-sm transition hover:shadow-md">
      <div
        className={`relative w-full overflow-hidden bg-[var(--brand-surface-soft)] ${
          !item.image && compactFallback ? "h-36 sm:h-40" : "aspect-[4/3]"
        }`}
      >
        {item.image ? (
          kinds.favorite === "business" && item.source ? (
            <CardMediaGallery key={item.source.id} businessId={item.source.id} name={item.name}
              cover={{ url: item.image, alt: item.name,
                ...(item.imageAsset ? { asset: item.imageAsset, assetId: item.imageAsset.id } : {}) }}
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
          ) : <picture className="contents">
            {resolveMediaSource(item.imageAsset, {
              fallbackUrl: item.image,
              context: "card",
              sizes: "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw",
            }).sources.map((source) => (
              <source
                key={source.type}
                type={source.type}
                srcSet={source.srcSet}
                sizes={source.sizes}
              />
            ))}
            <img
              src={
                resolveMediaSource(item.imageAsset, { fallbackUrl: item.image, context: "card" })
                  .src
              }
              alt={item.name}
              loading="lazy"
              className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-[1.03]"
            />
          </picture>
        ) : (
          <div className="absolute inset-0 flex items-end p-4">
            <p className="line-clamp-3 font-display text-lg leading-snug text-[var(--muted-foreground)]">
              {item.name}
            </p>
          </div>
        )}
        {featured ? (
          <span className="absolute left-2 top-2 rounded-full bg-[var(--primary)] px-2 py-1 text-[10px] font-bold text-[var(--brand-territory-deep)]">
            Recomendado
          </span>
        ) : null}
        {kinds.favorite && item.source ? (
          <FavoriteButton
            entityKind={kinds.favorite}
            entityId={item.source.id}
            entityTitle={item.name}
            {...(item.image ? { entityImageUrl: item.image } : {})}
            className="absolute right-2 top-2 z-10"
          />
        ) : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-4">
        <p className="text-[10px] font-bold uppercase tracking-[.14em] text-[var(--brand-primary-strong)]">
          {item.type}
        </p>
        <h3 className="mt-1 line-clamp-2 font-display text-lg leading-tight sm:text-xl">
          {item.name}
        </h3>
        <p className="mt-1 flex items-center gap-1 text-xs text-[var(--muted-foreground)]">
          <MapPin className="size-3 shrink-0" aria-hidden />
          <span className="truncate">{item.zone}</span>
        </p>
        {tags.length ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-[var(--background)] px-2 py-0.5 text-[11px] text-[var(--muted-foreground)]"
              >
                {tag}
              </span>
            ))}
          </div>
        ) : null}
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
          {item.href ? (
            <a
              href={item.href}
              className="inline-flex min-h-10 items-center rounded-full bg-[var(--selva)] px-4 text-xs font-bold text-[var(--selva-foreground)]"
            >
              Ver {profile.itemLabel}
            </a>
          ) : null}
          {kinds.travel && item.source ? (
            <AddToTravelPlanButton
              kind={kinds.travel}
              targetId={item.source.id}
              title={item.name}
              eligibilityMode="legacy"
              {...(item.source.href ? { slug: item.source.href } : {})}
              {...(item.image ? { imageUrl: item.image } : {})}
              {...(item.zone ? { subtitle: item.zone } : {})}
            />
          ) : null}
        </div>
      </div>
    </article>
  );
}

/**
 * Variante compacta de descubrimiento para `/que-hacer` sobre la familia
 * oficial TourismCard. La tarjeta sólo invita a abrir la ficha; reservar y
 * agregar a Mi Viaje permanecen dentro de la experiencia completa.
 */
function QueHacerDiscoveryCard({
  item,
  trackingSurface,
  trackingRail,
}: {
  item: ListingItem;
  trackingSurface?: string;
  trackingRail?: string;
}) {
  const vm = item.source;
  if (!vm) return null;
  const favoriteKind: FavoriteEntityKind | null =
    vm.entityKind === "event" ? "event" : vm.entityKind === "place" ? "place" : null;
  const commercialBadge = vm.badges.find((badge) =>
    /destacad|premium|élite|elite|spotlight/i.test(badge.label),
  );
  const displayVm = commercialBadge
    ? { ...vm, badges: vm.badges.filter((badge) => badge !== commercialBadge) }
    : vm;
  const card = (
    <div>
      <TourismCard
        vm={displayVm}
        contractVariant="compact"
        capabilities={{
          compact: true,
          showGallery: true,
          showBusiness: false,
          showRating: false,
          showHighlights: false,
          showBadges: false,
          showInstitutionalBadges: false,
          showAvailability: false,
          showPrice: false,
          showPrimaryAction: false,
          showSecondaryAction: false,
          showFavorite: false,
        }}
        renderMediaActions={
          favoriteKind
            ? () => (
                <FavoriteButton
                  entityKind={favoriteKind}
                  entityId={vm.id}
                  entityTitle={vm.name}
                  entitySlug={vm.href ?? undefined}
                  entityImageUrl={vm.mediaUrl ?? undefined}
                  variant="media-overlay"
                />
              )
            : undefined
        }
      />
      {commercialBadge ? (
        <p className="mt-1 text-xs font-medium text-[var(--muted-foreground)]">Recomendado</p>
      ) : null}
    </div>
  );
  if (!vm.operatorId || !trackingSurface) return card;
  const trackingProps = {
    businessId: vm.operatorId,
    surface: trackingSurface,
    rail: trackingRail ?? null,
    placement: commercialBadge ? ("contratado" as const) : ("organico" as const),
    entityKind: vm.entityKind,
    entityId: vm.id,
  };
  return (
    <>
      <BusinessImpressionTracker {...trackingProps} />
      <TrackClick {...trackingProps} eventType="click_card">
        {card}
      </TrackClick>
    </>
  );
}

function NearbySection({ profile }: { profile: ListingProfile }) {
  return (
    <section className="mt-10 border-t border-[var(--border)] pt-7">
      <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[var(--brand-primary-strong)]">
        Amplía la ruta
      </p>
      <div className="mt-1 flex items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl">{profile.nearbyTitle}</h2>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            Se muestran aparte para conservar claro qué pertenece al destino.
          </p>
        </div>
        <a
          href="/oriente-maya"
          className="hidden shrink-0 text-sm font-semibold text-[var(--selva)] sm:block"
        >
          Explorar alrededor →
        </a>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {profile.nearby.map((item) => (
          <article
            key={item.name}
            className="overflow-hidden rounded-2xl border border-[var(--border)] bg-card"
          >
            <div className="relative aspect-[16/9] overflow-hidden">
              <img
                src={item.image}
                alt={item.name}
                className="absolute inset-0 size-full object-cover"
              />
            </div>
            <div className="p-3 sm:p-4">
              <h3 className="font-display text-base sm:text-lg">{item.name}</h3>
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">{item.zone}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function MapPanel({
  profile,
  items,
  showMobile,
  onClose,
  compact = false,
}: {
  profile: ListingProfile;
  items: ListingItem[];
  showMobile: boolean;
  onClose: () => void;
  compact?: boolean;
}) {
  const points = items.flatMap((item) => {
    const coordinates = item.source?.coordinates;
    return coordinates?.lat != null && coordinates?.lng != null
      ? [{ item, lat: coordinates.lat, lng: coordinates.lng }]
      : [];
  });
  const first = points[0];
  if (!first) return null;
  return (
    <aside
      className={`${showMobile ? "block" : "hidden"} order-first ${
        compact ? "lg:order-none lg:block" : "sm:block lg:order-none"
      } lg:sticky lg:top-24`}
    >
      <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-card shadow-sm">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[var(--brand-primary-strong)]">
              Mapa territorial
            </p>
            <h2 className="font-display text-xl">{profile.mapTitle}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-10 place-items-center rounded-full bg-[var(--brand-surface-soft)] lg:hidden"
            aria-label="Cerrar mapa"
          >
            <Map className="size-4" aria-hidden />
          </button>
        </div>
        <Suspense
          fallback={
            <div
              className={`h-64 animate-pulse bg-[var(--brand-surface-soft)] sm:h-80 ${compact ? "lg:h-[26rem]" : "lg:h-[31rem]"}`}
            />
          }
        >
          <InteractiveMap
            lat={first.lat}
            lng={first.lng}
            zoom={12}
            markerTitle={first.item.name}
            markers={points.map(({ item, lat, lng }) => ({
              lat,
              lng,
              title: item.name,
              href: item.href,
              category: listingPinCategory(profile.family),
              featured: item.source?.goldenPin === true,
            }))}
            cluster
            className={`h-64 sm:h-80 ${compact ? "lg:h-[26rem]" : "lg:h-[31rem]"}`}
          />
        </Suspense>
        <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] p-4 text-sm">
          <span className="text-[var(--muted-foreground)]">
            Mapa sincronizado con tus resultados
          </span>
          <a href="#resultados" className="font-semibold text-[var(--selva)]">
            Ver resultados
          </a>
        </div>
      </section>
      <section className="mt-4 hidden rounded-2xl bg-[var(--brand-territory-deep)] p-5 text-white lg:block">
        <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[var(--primary)]">
          Alux conecta tu viaje
        </p>
        <h2 className="mt-2 font-display text-2xl">{profile.aluxMapTitle}</h2>
        <p className="mt-2 text-sm leading-6 text-white/70">{profile.aluxMapDescription}</p>
        <button className="mt-4 min-h-11 rounded-full bg-[var(--primary)] px-5 text-sm font-bold text-[var(--brand-territory-deep)]">
          Personalizar con Alux
        </button>
      </section>
    </aside>
  );
}

/* ------------------------------------------------------------------ *
 * EVENTOS — filtros profesionales sobre el mismo lenguaje visual.
 *
 * Fuente única: `PublicListingDTO` (lecturas reales). Los atributos
 * estructurados provienen del CMS (`events.filter_attributes`); los que
 * no existen simplemente no se ofrecen como filtro.
 * ------------------------------------------------------------------ */

const EVENT_SECONDARY_FILTERS = [
  { key: "audience", label: "Ideal para" },
  { key: "admission_type", label: "Entrada" },
  { key: "time_of_day", label: "Horario" },
  { key: "venue_type", label: "Sede o modalidad" },
  { key: "accessibility", label: "Accesibilidad" },
  { key: "reservation_required", label: "Reservación" },
] as const;

const EVENT_DATE_RANGES = [
  { value: "hoy", label: "Hoy" },
  { value: "fin-de-semana", label: "Este fin de semana" },
  { value: "7-dias", label: "Próximos 7 días" },
  { value: "este-mes", label: "Este mes" },
  { value: "proximo-mes", label: "Próximo mes" },
] as const;

type EventDateRange = (typeof EVENT_DATE_RANGES)[number]["value"] | "";

function attrOf(item: ListingItem, key: string): string[] {
  return attributeValues(item.source?.filterAttributes?.[key]);
}

function matchesDateRange(startsAt: string | null | undefined, range: EventDateRange): boolean {
  if (!range) return true;
  if (!startsAt) return false;
  const date = new Date(startsAt);
  if (Number.isNaN(date.getTime())) return false;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = (n: number) => new Date(startOfToday.getTime() + n * 86400000);
  if (range === "hoy") return date >= startOfToday && date < day(1);
  if (range === "7-dias") return date >= startOfToday && date < day(7);
  if (range === "fin-de-semana") {
    const dow = startOfToday.getDay(); // 0 domingo
    const daysToSaturday = (6 - dow + 7) % 7;
    const saturday = day(daysToSaturday);
    const monday = new Date(saturday.getTime() + 2 * 86400000);
    return date >= saturday && date < monday;
  }
  const monthStart = new Date(
    now.getFullYear(),
    now.getMonth() + (range === "este-mes" ? 0 : 1),
    1,
  );
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + (range === "este-mes" ? 1 : 2), 1);
  return date >= monthStart && date < monthEnd;
}

function EventListingBody({
  profile,
  items,
  dto,
  nearbyItems,
  lockedDestinationLabel,
}: {
  profile: ListingProfile;
  items: ListingItem[];
  dto?: PublicListingDTO;
  nearbyItems?: readonly TourismCardVM[];
  lockedDestinationLabel?: string | null;
}) {
  const [query, setQuery] = useState("");
  const [destino, setDestino] = useState("");
  const [dateRange, setDateRange] = useState<EventDateRange>("");
  const persistEventDestination = useCatalogTerritory(dto?.items ?? []);
  useEffect(() => { setDestino(""); }, [dto?.destinationSlug]);
  const [eventType, setEventType] = useState("");
  const [secondary, setSecondary] = useState<Record<string, string>>({});
  const [showMore, setShowMore] = useState(false);

  const locked = Boolean(lockedDestinationLabel);
  const destinos = useMemo(() => unique(items.map((item) => itemZone(item))), [items]);
  const types = useMemo(
    () => unique(items.flatMap((item) => attrOf(item, "event_type").map(humanizeAttributeValue))),
    [items],
  );
  const secondaryGroups = useMemo(
    () =>
      EVENT_SECONDARY_FILTERS.map((group) => ({
        ...group,
        options: unique(
          items.flatMap((item) => attrOf(item, group.key).map(humanizeAttributeValue)),
        ),
      })).filter((group) => group.options.length > 0),
    [items],
  );

  const activeSecondary = Object.entries(secondary).filter(([, value]) => value);
  const hasActiveFilters =
    Boolean(query || dateRange || eventType || (!locked && destino)) || activeSecondary.length > 0;

  const filteredItems = useMemo(() => {
    const needle = normalize(query);
    return items.filter((item) => {
      if (!locked && destino && itemZone(item) !== destino) return false;
      if (!matchesDateRange(item.startsAt, dateRange)) return false;
      if (
        eventType &&
        !attrOf(item, "event_type").map(humanizeAttributeValue).includes(eventType)
      ) {
        return false;
      }
      for (const [key, value] of activeSecondary) {
        if (!attrOf(item, key).map(humanizeAttributeValue).includes(value)) return false;
      }
      if (!needle) return true;
      return normalize(
        [item.name, item.zone, item.copy, item.type, ...item.tags].join(" "),
      ).includes(needle);
    });
  }, [items, query, destino, dateRange, eventType, activeSecondary, locked]);

  const clearAll = () => {
    setQuery("");
    setDestino("");
    setDateRange("");
    setEventType("");
    setSecondary({});
  };

  const resultsTitle = lockedDestinationLabel
    ? `Agenda en ${lockedDestinationLabel}`
    : dto
      ? "Agenda del Oriente Maya"
      : profile.resultsTitle;

  return (
    <div className="bg-[var(--background)] pb-4 text-[var(--foreground)] sm:pb-6">
      <div className="w-full">
        <ListingIntro
          profile={
            lockedDestinationLabel
              ? { ...profile, title: `Eventos en ${lockedDestinationLabel}` }
              : dto
                ? { ...profile, title: "Eventos del Oriente Maya de Yucatán" }
                : profile
          }
        />
        <AluxBar profile={profile} />

        <section className="mt-4 rounded-2xl border border-[var(--border)] bg-card p-3 shadow-sm sm:p-4">
          <div className="flex flex-wrap gap-2 lg:grid lg:grid-cols-[1.4fr_repeat(3,1fr)_auto]">
            <label className="relative min-w-[12.5rem] flex-1 lg:min-w-0">
              <Search
                className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--muted-foreground)]"
                aria-hidden
              />
              <span className="sr-only">{profile.searchLabel}</span>
              <input
                placeholder={profile.searchPlaceholder}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] pl-10 pr-3 text-sm outline-none"
              />
            </label>

            {locked ? (
              <span className="inline-flex min-h-11 min-w-max items-center gap-2 rounded-xl border border-[var(--selva)]/25 bg-[var(--selva)]/8 px-4 text-sm font-semibold text-[var(--selva)]">
                <MapPin className="size-4" aria-hidden /> {lockedDestinationLabel}
              </span>
            ) : (
              <EventSelect
                label="Destino"
                value={destino}
                onChange={(value) => { setDestino(value); persistEventDestination(value); }}
                options={destinos}
              />
            )}

            <label className="relative min-w-max lg:min-w-0">
              <span className="sr-only">Fecha</span>
              <select
                aria-label="Fecha"
                value={dateRange}
                onChange={(event) => setDateRange(event.target.value as EventDateRange)}
                className="min-h-11 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--background)] pl-4 pr-9 text-sm"
              >
                <option value="">Fecha: cualquiera</option>
                {EVENT_DATE_RANGES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs">
                ⌄
              </span>
            </label>

            <EventSelect
              label="Tipo de evento"
              value={eventType}
              onChange={setEventType}
              options={types}
            />

            {secondaryGroups.length > 0 ? (
              <button
                type="button"
                onClick={() => setShowMore((value) => !value)}
                aria-expanded={showMore}
                className="inline-flex min-h-11 min-w-max items-center justify-center gap-2 rounded-xl border border-[var(--selva)] px-4 text-sm font-semibold text-[var(--selva)]"
              >
                <SlidersHorizontal className="size-4" aria-hidden /> Más filtros
                {activeSecondary.length ? ` (${activeSecondary.length})` : ""}
              </button>
            ) : null}
          </div>

          {showMore && secondaryGroups.length > 0 ? (
            <div className="mt-3 grid gap-3 border-t border-[var(--border)] pt-3 sm:grid-cols-2 lg:grid-cols-3">
              {secondaryGroups.map((group) => (
                <EventSelect
                  key={group.key}
                  label={group.label}
                  value={secondary[group.key] ?? ""}
                  onChange={(value) =>
                    setSecondary((current) => ({ ...current, [group.key]: value }))
                  }
                  options={group.options}
                />
              ))}
            </div>
          ) : null}

          {hasActiveFilters ? (
            <div className="mt-3 flex items-center justify-end">
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[var(--brand-surface-soft)] px-4 text-sm font-semibold"
              >
                Limpiar filtros
              </button>
            </div>
          ) : null}
        </section>

        <div
          className={`mt-5 grid items-start gap-6 ${
            filteredItems.some(
              (item) =>
                item.source?.coordinates?.lat != null && item.source?.coordinates?.lng != null,
            )
              ? "lg:grid-cols-[minmax(0,1.04fr)_minmax(22rem,.76fr)] xl:grid-cols-[minmax(0,1.08fr)_minmax(25rem,.72fr)]"
              : "grid-cols-1"
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[var(--brand-primary-strong)]">
                  {lockedDestinationLabel ? "Primero en el destino" : "Agenda regional"}
                </p>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl">{resultsTitle}</h2>
              </div>
              <p className="shrink-0 text-sm text-[var(--muted-foreground)]">
                {filteredItems.length} {filteredItems.length === 1 ? "evento" : "eventos"}
              </p>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {filteredItems.map((item) => (
                <ListingCard key={item.name} item={item} featured={item.source?.commercialPlacement === "contratado"} profile={profile} />
              ))}
              {!filteredItems.length ? (
                <div className="rounded-2xl border border-[var(--border)] bg-card p-8 text-center text-sm text-[var(--muted-foreground)]">
                  {dto && !hasActiveFilters
                    ? dto.emptyMessage
                    : "No encontramos eventos con esos filtros. Prueba quitando una selección."}
                </div>
              ) : null}
            </div>

            {nearbyItems && nearbyItems.length ? (
              <section className="mt-10 border-t border-[var(--border)] pt-7">
                <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[var(--brand-primary-strong)]">
                  Amplía la ruta
                </p>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl">
                  Eventos cerca de {lockedDestinationLabel}
                </h2>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  Se muestran aparte y no cuentan dentro de la agenda local.
                </p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {nearbyItems.slice(0, 6).map((card) => (
                    <ListingCard
                      key={card.id}
                      item={listingItemFromDTO(card, profile)}
                      featured={false}
                      profile={profile}
                    />
                  ))}
                </div>
              </section>
            ) : null}

            {!dto ? <NearbySection profile={profile} /> : null}
          </div>

          <EventMapPanel
            profile={profile}
            items={filteredItems}
            title={
              lockedDestinationLabel
                ? `Eventos en ${lockedDestinationLabel}`
                : "Eventos del Oriente Maya"
            }
          />
        </div>
      </div>
    </div>
  );
}

function EventSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <label className="relative min-w-max lg:min-w-0">
      <span className="sr-only">{label}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--background)] pl-4 pr-9 text-sm"
      >
        <option value="">{label}: todos</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs">
        ⌄
      </span>
    </label>
  );
}

function EventMapPanel({
  profile,
  items,
  title,
  nounSingular = "evento",
  nounPlural = "eventos",
  emptyCoordsMessage = "Los eventos filtrados aún no publican coordenadas de su destino.",
}: {
  profile: ListingProfile;
  items: ListingItem[];
  title?: string;
  nounSingular?: string;
  nounPlural?: string;
  emptyCoordsMessage?: string;
}) {
  const points = items
    .map((item, index) => ({
      item,
      index,
      lat: item.source?.coordinates?.lat ?? null,
      lng: item.source?.coordinates?.lng ?? null,
    }))
    .filter((point) => point.lat != null && point.lng != null) as {
    item: ListingItem;
    index: number;
    lat: number;
    lng: number;
  }[];
  const first = points[0];
  if (!first) return null;
  return (
    <aside className="order-first hidden sm:block lg:order-none lg:sticky lg:top-24">
      <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-card shadow-sm">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[var(--brand-primary-strong)]">
              Mapa territorial
            </p>
            <h2 className="font-display text-xl">{title ?? profile.mapTitle}</h2>
          </div>
          <span className="rounded-full bg-[var(--brand-surface-soft)] px-3 py-1 text-xs font-semibold">
            {items.length}
          </span>
        </div>
        <Suspense
          fallback={
            <div className="h-64 animate-pulse bg-[var(--brand-surface-soft)] sm:h-80 lg:h-[31rem]" />
          }
        >
          <InteractiveMap
            lat={first.lat}
            lng={first.lng}
            zoom={12}
            markerTitle={first.item.name}
            markers={points.map(({ item, lat, lng }) => ({
              lat,
              lng,
              title: item.name,
              href: item.href,
              ...(profile.family === "lugares" ? { category: "lugar" as const } : {}),
            }))}
            cluster
            className="h-64 sm:h-80 lg:h-[31rem]"
          />
        </Suspense>
        <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] p-4 text-sm">
          <span className="text-[var(--muted-foreground)]">
            {items.length} {items.length === 1 ? nounSingular : nounPlural} en el mapa
          </span>
        </div>
      </section>
      <section className="mt-4 hidden rounded-2xl bg-[var(--brand-territory-deep)] p-5 text-white lg:block">
        <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[var(--primary)]">
          Alux conecta tu viaje
        </p>
        <h2 className="mt-2 font-display text-2xl">{profile.aluxMapTitle}</h2>
        <p className="mt-2 text-sm leading-6 text-white/70">{profile.aluxMapDescription}</p>
      </section>
    </aside>
  );
}

/* ------------------------------------------------------------------ *
 * LUGARES — G4-PLACES · filtros reales sobre el mismo lenguaje visual.
 *
 * Fuente única: `PublicListingDTO` (lecturas reales de
 * `points_of_interest`). Los atributos estructurados provienen de
 * columnas reales del CMS; los que no existen simplemente no se
 * ofrecen como filtro. Cero fixtures.
 * ------------------------------------------------------------------ */

/* La subzona NO es un filtro secundario: es el nivel territorial que sigue al
   destino en la jerarquía canónica (Región > Destino > Subzona > Lugar), por
   lo que se ofrece en la fila principal y depende del destino elegido. */
const PLACE_SECONDARY_FILTERS = [
  /* Naturaleza o gestión: sólo aparece cuando existen relaciones reales
     place_authorities → place_authority_kinds capturadas en el CMS. */
  { key: "authority_kind", label: "Naturaleza o gestión" },
  { key: "admission_type", label: "Entrada" },
  { key: "accessibility", label: "Accesibilidad" },
  { key: "amenities", label: "Servicios" },
  { key: "duration", label: "Tiempo de visita" },
  { key: "best_time", label: "Mejor momento" },
] as const;

type FacetOption = { value: string; label: string; count: number };

/** Selector de faceta con conteo real; las opciones sin resultados se ocultan. */
function FacetSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: FacetOption[];
}) {
  return (
    <label className="relative min-w-max lg:min-w-0">
      <span className="sr-only">{label}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--background)] pl-4 pr-9 text-sm"
      >
        <option value="">{label}: todos</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label} ({option.count})
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs">
        ⌄
      </span>
    </label>
  );
}

function PlaceListingBody({
  profile,
  items,
  dto,
  nearbyItems,
  lockedDestinationLabel,
}: {
  profile: ListingProfile;
  items: ListingItem[];
  dto?: PublicListingDTO;
  nearbyItems?: readonly TourismCardVM[];
  lockedDestinationLabel?: string | null;
}) {
  const [query, setQuery] = useState("");
  const [family, setFamily] = useState("");
  const [destino, setDestino] = useState("");
  const persistPlaceDestination = useCatalogTerritory(dto?.items ?? []);
  useEffect(() => { setDestino(""); }, [dto?.destinationSlug]);
  const [subzona, setSubzona] = useState("");
  const [placeType, setPlaceType] = useState("");
  const [category, setCategory] = useState("");
  const [secondary, setSecondary] = useState<Record<string, string>>({});
  const [showMore, setShowMore] = useState(false);

  const locked = Boolean(lockedDestinationLabel);
  const needle = normalize(query);

  /* Predicado único y combinable: destino + subzona + familia + tipo +
     categoría + facetas secundarias (naturaleza/gestión, entrada,
     accesibilidad, servicios, duración, mejor momento) + búsqueda.
     `skip` permite contar una faceta ignorando su propio valor activo. */
  const activeSecondary = useMemo(
    () => Object.entries(secondary).filter(([, value]) => value),
    [secondary],
  );
  const matches = useMemo(() => {
    return (item: ListingItem, skip?: string) => {
      if (skip !== "family" && family && !attrOf(item, "attraction_family").includes(family))
        return false;
      if (skip !== "destino" && !locked && destino && item.zone !== destino) return false;
      if (
        skip !== "subzona" &&
        subzona &&
        !attrOf(item, "zone").map(humanizeAttributeValue).includes(subzona)
      )
        return false;
      if (
        skip !== "place_type" &&
        placeType &&
        !attrOf(item, "place_type").map(humanizeAttributeValue).includes(placeType)
      )
        return false;
      if (
        skip !== "experience_category" &&
        category &&
        !attrOf(item, "experience_category").map(humanizeAttributeValue).includes(category)
      )
        return false;
      for (const [key, value] of activeSecondary) {
        if (skip === key) continue;
        if (!attrOf(item, key).map(humanizeAttributeValue).includes(value)) return false;
      }
      if (!needle) return true;
      return normalize(
        [item.name, item.zone, item.copy, item.type, ...item.tags].join(" "),
      ).includes(needle);
    };
  }, [family, locked, destino, subzona, placeType, category, activeSecondary, needle]);

  /** Conteo real por opción dentro del contexto vigente; sin resultados, sin opción. */
  const facetOptions = useMemo(() => {
    return (
      key: string,
      skip: string,
      valuesOf: (item: ListingItem) => string[],
    ): FacetOption[] => {
      void key;
      const counts: Record<string, number> = {};
      for (const item of items) {
        if (!matches(item, skip)) continue;
        for (const value of unique(valuesOf(item))) {
          counts[value] = (counts[value] ?? 0) + 1;
        }
      }
      return Object.entries(counts)
        .filter(([, count]) => count > 0)
        .map(([value, count]) => ({ value, label: value, count }))
        .sort((a, b) => a.label.localeCompare(b.label, "es"));
    };
  }, [items, matches]);

  const destinos = useMemo(
    () => facetOptions("zone", "destino", (item) => [item.zone]),
    [facetOptions],
  );
  /* Subzonas válidas del destino en contexto (o del destino seleccionado).
     Dentro del micrositio el destino es fijo, así que sólo se ofrece cuando ese
     destino tiene subzonas con registros reales. */
  const subzonas = useMemo(
    () =>
      facetOptions("zone", "subzona", (item) => attrOf(item, "zone").map(humanizeAttributeValue)),
    [facetOptions],
  );
  useEffect(() => {
    if (subzona && !subzonas.some((option) => option.value === subzona)) setSubzona("");
  }, [subzona, subzonas]);
  /* Tipo de lugar: taxonomía canónica `place_types` publicada por la lectura. */
  const placeTypes = useMemo(
    () =>
      facetOptions("place_type", "place_type", (item) =>
        attrOf(item, "place_type").map(humanizeAttributeValue),
      ),
    [facetOptions],
  );
  useEffect(() => {
    if (placeType && !placeTypes.some((option) => option.value === placeType)) setPlaceType("");
  }, [placeType, placeTypes]);
  /* Qué puedes descubrir: `place_categories` reales enlazadas al lugar. */
  const categories = useMemo(
    () =>
      facetOptions("experience_category", "experience_category", (item) =>
        attrOf(item, "experience_category").map(humanizeAttributeValue),
      ),
    [facetOptions],
  );
  useEffect(() => {
    if (category && !categories.some((option) => option.value === category)) setCategory("");
  }, [category, categories]);
  const secondaryGroups = useMemo(
    () =>
      PLACE_SECONDARY_FILTERS.map((group) => ({
        ...group,
        options: facetOptions(group.key, group.key, (item) =>
          attrOf(item, group.key).map(humanizeAttributeValue),
        ),
      })).filter((group) => group.options.length > 0),
    [facetOptions],
  );

  /* Clasificación principal del Inventario de Atractivos del Oriente Maya:
     dos familias documentales (tangibles e intangibles). Ante el viajero se
     nombran con palabras de viaje y sólo se muestran cuando existen las dos;
     con una sola familia, «Todos» y esa familia muestran lo mismo. */
  const familyCounts = useMemo(() => {
    const counts = { total: 0, tangible: 0, intangible: 0 };
    for (const item of items) {
      if (!matches(item, "family")) continue;
      counts.total += 1;
      const value = attrOf(item, "attraction_family")[0];
      if (value === "intangible") counts.intangible += 1;
      else if (value === "tangible") counts.tangible += 1;
    }
    return counts;
  }, [items, matches]);

  const familyFilterOptions = useMemo(
    () => placeFamilyFilterOptions(familyCounts),
    [familyCounts],
  );
  /* Si la fila deja de aportar (una sola familia), el filtro activo se limpia
     para que ningún lugar quede oculto por una selección invisible. */
  useEffect(() => {
    if (family && familyFilterOptions.length === 0) setFamily("");
  }, [family, familyFilterOptions.length]);

  const hasActiveFilters =
    Boolean(query || family || subzona || placeType || category || (!locked && destino)) ||
    activeSecondary.length > 0;

  const filteredItems = useMemo(() => items.filter((item) => matches(item)), [items, matches]);

  /* Limpiar restaura el contexto territorial: dentro del micrositio el destino
     fijo nunca se pierde (no es un filtro del usuario). */
  const clearAll = () => {
    setQuery("");
    setFamily("");
    if (!locked) setDestino("");
    setSubzona("");
    setPlaceType("");
    setCategory("");
    setSecondary({});
  };

  const resultsTitle = lockedDestinationLabel
    ? `Lugares en ${lockedDestinationLabel}`
    : dto
      ? "Lugares del Oriente Maya"
      : profile.resultsTitle;

  return (
    <div className="bg-[var(--background)] pb-4 text-[var(--foreground)] sm:pb-6">
      <div className="w-full">
        <ListingIntro
          profile={
            lockedDestinationLabel
              ? { ...profile, title: `Lugares y sitios de interés en ${lockedDestinationLabel}` }
              : dto
                ? { ...profile, title: "Lugares y sitios de interés del Oriente Maya de Yucatán" }
                : profile
          }
        />
        <AluxBar profile={profile} />

        {familyFilterOptions.length > 0 ? (
          <div
            role="group"
            aria-label="Filtrar lugares"
            className="mt-4 flex flex-wrap items-center gap-2"
          >
            {familyFilterOptions.map((option) => {
              const active = family === option.value;
              return (
                <button
                  key={option.value || "todos"}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFamily(option.value)}
                  className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition ${
                    active
                      ? "border-[var(--selva)] bg-[var(--selva)] text-white"
                      : "border-[var(--border)] bg-card text-[var(--brand-territory-deep)]"
                  }`}
                >
                  {option.label}
                  {typeof option.count === "number" ? (
                    <span className={active ? "text-white/75" : "text-[var(--muted-foreground)]"}>
                      {option.count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        ) : null}

        <section className="mt-3 rounded-2xl border border-[var(--border)] bg-card p-3 shadow-sm sm:p-4">
          <div className="flex flex-wrap gap-2 lg:grid lg:grid-cols-[1.4fr_repeat(3,1fr)_auto]">
            <label className="relative min-w-[12.5rem] flex-1 lg:min-w-0">
              <Search
                className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--muted-foreground)]"
                aria-hidden
              />
              <span className="sr-only">{profile.searchLabel}</span>
              <input
                placeholder={profile.searchPlaceholder}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] pl-10 pr-3 text-sm outline-none"
              />
            </label>

            {locked ? (
              <span className="inline-flex min-h-11 min-w-max items-center gap-2 rounded-xl border border-[var(--selva)]/25 bg-[var(--selva)]/8 px-4 text-sm font-semibold text-[var(--selva)]">
                <MapPin className="size-4" aria-hidden /> {lockedDestinationLabel}
              </span>
            ) : (
              <FacetSelect
                label="Destino"
                value={destino}
                onChange={(value) => { setDestino(value); persistPlaceDestination(value); }}
                options={destinos}
              />
            )}

            {subzonas.length > 0 ? (
              <FacetSelect
                label="Subzona"
                value={subzona}
                onChange={setSubzona}
                options={subzonas}
              />
            ) : null}

            {placeTypes.length > 0 ? (
              <FacetSelect
                label="Tipo de lugar"
                value={placeType}
                onChange={setPlaceType}
                options={placeTypes}
              />
            ) : null}

            {categories.length > 0 ? (
              <FacetSelect
                label="Qué puedes descubrir"
                value={category}
                onChange={setCategory}
                options={categories}
              />
            ) : null}

            {secondaryGroups.length > 0 ? (
              <button
                type="button"
                onClick={() => setShowMore((value) => !value)}
                aria-expanded={showMore}
                className="inline-flex min-h-11 min-w-max items-center justify-center gap-2 rounded-xl border border-[var(--selva)] px-4 text-sm font-semibold text-[var(--selva)]"
              >
                <SlidersHorizontal className="size-4" aria-hidden /> Más filtros
                {activeSecondary.length ? ` (${activeSecondary.length})` : ""}
              </button>
            ) : null}
          </div>

          {showMore && secondaryGroups.length > 0 ? (
            <div className="mt-3 grid gap-3 border-t border-[var(--border)] pt-3 sm:grid-cols-2 lg:grid-cols-3">
              {secondaryGroups.map((group) => (
                <FacetSelect
                  key={group.key}
                  label={group.label}
                  value={secondary[group.key] ?? ""}
                  onChange={(value) =>
                    setSecondary((current) => ({ ...current, [group.key]: value }))
                  }
                  options={group.options}
                />
              ))}
            </div>
          ) : null}

          {hasActiveFilters ? (
            <div className="mt-3 flex items-center justify-end">
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[var(--brand-surface-soft)] px-4 text-sm font-semibold"
              >
                Limpiar filtros
              </button>
            </div>
          ) : null}
        </section>

        <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(0,1.04fr)_minmax(22rem,.76fr)] xl:grid-cols-[minmax(0,1.08fr)_minmax(25rem,.72fr)]">
          <div className="min-w-0">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[var(--brand-primary-strong)]">
                  {lockedDestinationLabel ? "Primero en el destino" : "Territorio y patrimonio"}
                </p>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl">{resultsTitle}</h2>
              </div>
              <p className="shrink-0 text-sm text-[var(--muted-foreground)]">
                {filteredItems.length} {filteredItems.length === 1 ? "lugar" : "lugares"}
              </p>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {filteredItems.map((item) => (
                <ListingCard key={item.name} item={item} featured={item.source?.commercialPlacement === "contratado"} profile={profile} />
              ))}
              {!filteredItems.length ? (
                <div className="rounded-2xl border border-[var(--border)] bg-card p-8 text-center text-sm text-[var(--muted-foreground)]">
                  {dto && !hasActiveFilters
                    ? dto.emptyMessage
                    : "No encontramos lugares con esos filtros. Prueba quitando una selección."}
                </div>
              ) : null}
            </div>

            {nearbyItems && nearbyItems.length ? (
              <section className="mt-10 border-t border-[var(--border)] pt-7">
                <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[var(--brand-primary-strong)]">
                  Amplía la ruta
                </p>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl">
                  Lugares cerca de {lockedDestinationLabel}
                </h2>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  Pertenecen a otros destinos por proximidad territorial: no son una subzona de{" "}
                  {lockedDestinationLabel} y no cuentan en los resultados locales.
                </p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {nearbyItems.slice(0, 6).map((card) => (
                    <ListingCard
                      key={card.id}
                      item={listingItemFromDTO(card, profile)}
                      featured={false}
                      profile={profile}
                    />
                  ))}
                </div>
              </section>
            ) : null}
          </div>

          <EventMapPanel
            profile={profile}
            items={filteredItems}
            title={
              lockedDestinationLabel
                ? `Lugares en ${lockedDestinationLabel}`
                : "Lugares del Oriente Maya"
            }
            nounSingular="lugar"
            nounPlural="lugares"
            emptyCoordsMessage="Los lugares filtrados aún no publican coordenadas."
          />
        </div>
      </div>
    </div>
  );
}
