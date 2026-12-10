import { ExpandableText } from "@/components/ui/expandable-text";
/**
 * H-03 · U1.2 — Tourism Card (Presentación oficial reutilizable).
 *
 * Card oficial del ecosistema turístico Valladolid.mx. Un único
 * componente para toda la familia (empresa, producto, hotel,
 * restaurante, experiencia, evento, promoción, ruta, destino, región,
 * categoría). Extraída de `experience-products` en U1.2 para que
 * `experience-related-collection` y futuros bloques la reutilicen sin
 * fabricar cards paralelas (Regla Single Card Family).
 *
 * Founder Experience Rule — cada card debe responder above-the-fold:
 *   1. ¿Qué es?           → eyebrow + título.
 *   2. ¿Por qué vale?     → rating + reseñas.
 *   3. ¿Dónde está?       → location + distancia.
 *   4. ¿Qué la diferencia?→ highlights + badges institucionales.
 *   5. ¿Qué acción hacer? → primaryAction / secondaryAction.
 *
 * Founder Design Principle — identidad Oriente Maya, no clonar
 * Airbnb / TripAdvisor / Google Travel. Piedra colonial, calidez,
 * jerarquía clara, distintivos institucionales visibles.
 */
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { EditorialMediaFrame } from "@/components/omxds/EditorialMediaFrame";
import type { TourismFilterAttributes } from "@/lib/business-attributes/types";
import { CardMediaGallery } from "./CardMediaGallery";
import type { CardGalleryPhoto } from "@/lib/catalog/business-card-gallery.functions";

/* ------------------------------------------------------------------ *
 * View Model — común a toda la Biblioteca Turística.
 * ------------------------------------------------------------------ */
export type TourismEntityKind =
  | "product"
  | "business"
  | "hotel"
  | "restaurant"
  | "experience"
  | "event"
  | "place"
  | "destination"
  | "landing"
  | "promotion"
  | "route"
  | "region"
  | "category"
  | "mixed";

export const TOURISM_ENTITY_LABEL: Record<TourismEntityKind, string> = {
  product: "Producto",
  business: "Empresa",
  hotel: "Hospedaje",
  restaurant: "Restaurante",
  experience: "Experiencia",
  event: "Evento",
  place: "Lugar",
  destination: "Destino",
  landing: "Landing",
  promotion: "Promoción",
  route: "Ruta",
  region: "Región",
  category: "Categoría",
  mixed: "Descubrir",
};

export type TourismCardBadgeTone = "default" | "primary" | "success" | "warning" | "info";

export interface TourismCardBadge {
  label: string;
  tone: TourismCardBadgeTone;
}

export interface TourismCardAction {
  label: string;
  href: string | null;
}

export interface TourismCardVM {
  id: string;
  /**
   * Empresa operadora acreditada de la ficha (cuando existe). Permite
   * atribuir exposición y clics en `business_view_events` sin alterar
   * la presentación aprobada. Nunca se infiere.
   */
  operatorId?: string | null;
  /**
   * Espacio que ocupa en un listado según `arrangeListing`
   * (`src/lib/visibility/commercial-slots.ts`): `contratado` muestra la
   * indicación discreta «Recomendado». Ausente = orgánico.
   */
  commercialPlacement?: "contratado" | "fijado" | null;
  /** Pin dorado en el mapa del listado (paquete con esa ventaja). Sólo mapa. */
  goldenPin?: boolean;
  entityKind: TourismEntityKind | null;
  /** Override manual del eyebrow (ej. tipo de producto o categoría). */
  eyebrow?: string | null;
  /** Letra asignada en un mapa sincronizado (A, B, C…). */
  mapLabel?: string | null;
  name: string;
  href: string | null;
  tagline: string | null;
  businessName: string | null;
  mediaUrl: string | null;
  mediaAlt: string | null;
  mediaAsset?: import("@/lib/media/resolve-source").MediaAssetInput;
  rating: { value: number; count: number } | null;
  location: { label: string; distanceKm: number | null } | null;
  /**
   * A13 · Coordenadas geolocalizadas para cálculo de distancia real
   * cuando el visitante comparte GPS. Opcional; puede completarse por
   * el adapter cuando la entidad publica su ubicación en el feed.
   */
  coordinates?: { lat: number; lng: number } | null;
  /** Territorial context: destino / región (chip debajo del título). */
  territorialContext: string | null;
  highlights: string[];
  badges: TourismCardBadge[];
  /** Distintivos institucionales oficiales (Pueblo Mágico, etc.). */
  institutionalBadges: TourismCardBadge[];
  dateLabel: string | null;
  /** Fecha ISO real de inicio (eventos). Permite filtros por rango. */
  startsAt?: string | null;
  /** Fecha ISO real de fin (eventos). */
  endsAt?: string | null;

  availabilityLabel: string | null;
  priceAmount: number | null;
  priceCurrency: string | null;
  priceHint: string | null;
  primaryAction: TourismCardAction | null;
  secondaryAction: TourismCardAction | null;
  /** Explainable-by-default: motivo por el que aparece esta card. */
  rationale?: string | null;
  /** Valores editoriales confirmados; las ausencias nunca se infieren. */
  filterAttributes?: TourismFilterAttributes;
}

export interface TourismCardCapabilities {
  showMedia: boolean;
  showGallery: boolean;
  showEyebrow: boolean;
  showBusiness: boolean;
  showTagline: boolean;
  showRating: boolean;
  showLocation: boolean;
  showDistance: boolean;
  showTerritorialContext: boolean;
  showHighlights: boolean;
  showBadges: boolean;
  showInstitutionalBadges: boolean;
  showDate: boolean;
  showAvailability: boolean;
  showPrice: boolean;
  showPrimaryAction: boolean;
  showSecondaryAction: boolean;
  showFavorite: boolean;
  showRationale: boolean;
  compact: boolean;
}

export const DEFAULT_TOURISM_CAPABILITIES: TourismCardCapabilities = {
  showMedia: true,
  showGallery: false,
  showEyebrow: true,
  showBusiness: true,
  showTagline: true,
  showRating: true,
  showLocation: true,
  showDistance: true,
  showTerritorialContext: true,
  showHighlights: true,
  showBadges: true,
  showInstitutionalBadges: true,
  showDate: true,
  showAvailability: true,
  showPrice: true,
  showPrimaryAction: true,
  showSecondaryAction: true,
  showFavorite: true,
  showRationale: false,
  compact: false,
};

export function withDefaultCapabilities(
  partial: Partial<TourismCardCapabilities> | undefined,
): TourismCardCapabilities {
  return { ...DEFAULT_TOURISM_CAPABILITIES, ...(partial ?? {}) };
}

/* ------------------------------------------------------------------ *
 * Format helpers
 * ------------------------------------------------------------------ */
function formatPrice(amount: number | null, currency: string | null): string | null {
  if (amount == null) return null;
  if (amount === 0) return "Gratis";
  const c = (currency ?? "MXN").toUpperCase();
  try {
    return new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency: c,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${c} ${amount.toFixed(0)}`;
  }
}

function formatDistance(km: number | null | undefined): string | null {
  if (km == null) return null;
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}

function entityEyebrow(vm: TourismCardVM): string | null {
  if (vm.eyebrow != null) return vm.eyebrow;
  if (vm.entityKind) return TOURISM_ENTITY_LABEL[vm.entityKind];
  return null;
}

/* ------------------------------------------------------------------ *
 * Icons (SVG inline — sin dependencia externa por variante)
 * ------------------------------------------------------------------ */
function StarIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={cn("h-3.5 w-3.5", className)}
      fill="currentColor"
    >
      <path d="M10 1.6l2.6 5.3 5.9.9-4.2 4.1 1 5.8L10 15l-5.3 2.7 1-5.8L1.5 7.8l5.9-.9L10 1.6z" />
    </svg>
  );
}

function PinIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={cn("h-3.5 w-3.5", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <path d="M10 18s6-5.2 6-10a6 6 0 10-12 0c0 4.8 6 10 6 10z" />
      <circle cx="10" cy="8" r="2" />
    </svg>
  );
}

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={cn("h-3.5 w-3.5", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <circle cx="10" cy="10" r="7.5" />
      <path d="M10 5.5V10l3 2" strokeLinecap="round" />
    </svg>
  );
}

function CompassIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={cn("h-3 w-3", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <circle cx="10" cy="10" r="7.5" />
      <path d="M13.2 6.8l-1.6 4.8-4.8 1.6 1.6-4.8 4.8-1.6z" />
    </svg>
  );
}

function badgeToneClass(tone: TourismCardBadgeTone): string {
  switch (tone) {
    case "primary":
      return "bg-primary/10 text-primary";
    case "success":
      return "bg-success/10 text-success";
    case "warning":
      return "bg-warning/10 text-warning";
    case "info":
      return "bg-info/10 text-info";
    default:
      return "bg-muted text-foreground/75";
  }
}

function MediaPlaceholder({ kind }: { kind: TourismEntityKind | null }) {
  const gradient: Record<TourismEntityKind | "default", string> = {
    product: "from-primary/30 via-primary/10 to-warning/20",
    business: "from-success/30 via-primary/10 to-warning/20",
    hotel: "from-info/30 via-primary/10 to-warning/20",
    restaurant: "from-warning/40 via-primary/10 to-destructive/10",
    experience: "from-primary/40 via-warning/20 to-success/10",
    event: "from-destructive/20 via-warning/30 to-primary/20",
    place: "from-success/20 via-info/10 to-primary/20",
    destination: "from-info/30 via-success/10 to-warning/20",
    landing: "from-primary/20 via-muted to-warning/20",
    promotion: "from-warning/40 via-destructive/10 to-primary/20",
    route: "from-success/30 via-info/10 to-warning/20",
    region: "from-info/30 via-success/10 to-warning/20",
    category: "from-primary/20 via-warning/10 to-success/10",
    mixed: "from-primary/20 via-muted to-warning/20",
    default: "from-primary/20 via-muted to-warning/20",
  };
  return (
    <div
      aria-hidden="true"
      className={cn("h-full w-full bg-gradient-to-br", gradient[kind ?? "default"])}
    />
  );
}

/* ------------------------------------------------------------------ *
 * TourismCard — Variante GRID / CAROUSEL / FEATURED.
 * ------------------------------------------------------------------ */
export interface TourismCardProps {
  vm: TourismCardVM;
  galleryPhotos?: readonly CardGalleryPhoto[];
  capabilities?: Partial<TourismCardCapabilities>;
  className?: string;
  /** Slot para inyectar acciones interactivas (FavoriteButton, etc.). */
  renderActions?: (vm: TourismCardVM) => ReactNode;
  /** Acción contextual superpuesta al medio, por ejemplo Guardar. */
  renderMediaActions?: (vm: TourismCardVM) => ReactNode;
  /** Contrato semántico I2; ausente conserva el renderer legacy. */
  contractFamily?: "destination";
  contractVariant?: "compact" | "standard" | "editorial" | "featured";
}

export function TourismCard({
  vm,
  galleryPhotos,
  capabilities,
  className,
  renderActions,
  renderMediaActions,
  contractFamily,
  contractVariant,
}: TourismCardProps) {
  const caps = withDefaultCapabilities(capabilities);
  const price = caps.showPrice ? formatPrice(vm.priceAmount, vm.priceCurrency) : null;
  const eyebrow = caps.showEyebrow ? entityEyebrow(vm) : null;
  const distance = caps.showDistance ? formatDistance(vm.location?.distanceKm ?? null) : null;
  const highlights = caps.showHighlights ? vm.highlights.slice(0, 3) : [];
  const badges = caps.showBadges ? vm.badges.slice(0, 2) : [];
  const institutional = caps.showInstitutionalBadges ? vm.institutionalBadges.slice(0, 2) : [];
  return (
    <article
      data-eb-entity={vm.entityKind ?? undefined}
      data-tourism-card="grid"
      data-omxds-contract={contractFamily}
      data-omxds-variant={contractVariant}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition-shadow hover:shadow-elevated",
        className,
      )}
    >
      {caps.showMedia ? (
        <div
          className={cn(
            "relative w-full overflow-hidden bg-muted",
            !vm.mediaUrl ? "h-24 sm:h-28" : "aspect-[4/3] shrink-0",
          )}
        >
          {vm.mediaUrl ? (
            caps.showGallery &&
            (galleryPhotos || ["business", "hotel", "restaurant"].includes(vm.entityKind ?? "")) ? (
              <CardMediaGallery
                key={vm.id}
                name={vm.name}
                cover={{
                  url: vm.mediaUrl,
                  alt: vm.mediaAlt ?? vm.name,
                  ...(vm.mediaAsset ? { asset: vm.mediaAsset, assetId: vm.mediaAsset.id } : {}),
                }}
                {...(galleryPhotos ? { photos: galleryPhotos } : { businessId: vm.id })}
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              />
            ) : (
              <EditorialMediaFrame
                media={{ url: vm.mediaUrl, alt: vm.mediaAlt ?? vm.name, asset: vm.mediaAsset }}
                context="card"
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            )
          ) : (
            <MediaPlaceholder kind={vm.entityKind} />
          )}
          {eyebrow || vm.mapLabel || institutional.length + badges.length > 0 ? (
            <div
              data-tourism-card-badges="top"
              className="absolute inset-x-3 top-3 flex flex-wrap items-start justify-between gap-x-2 gap-y-1"
            >
              <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                {vm.mapLabel ? (
                  <span
                    aria-label={`Ubicación ${vm.mapLabel} en el mapa`}
                    className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground shadow-soft"
                  >
                    {vm.mapLabel}
                  </span>
                ) : null}
                {eyebrow ? (
                  <span className="max-w-full truncate rounded-pill bg-background/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-foreground shadow-soft backdrop-blur">
                    {eyebrow}
                  </span>
                ) : null}
              </div>
              {institutional.length + badges.length > 0 ? (
                <div className="flex min-w-0 flex-wrap justify-end gap-1">
                  {institutional.map((b, i) => (
                    <span
                      key={`inst-${i}`}
                      className={cn(
                        "max-w-full truncate rounded-pill px-2 py-0.5 text-[10px] font-semibold shadow-soft backdrop-blur",
                        badgeToneClass(b.tone),
                      )}
                    >
                      {b.label}
                    </span>
                  ))}
                  {badges.map((b, i) => (
                    <span
                      key={`b-${i}`}
                      className={cn(
                        "max-w-full truncate rounded-pill px-2 py-0.5 text-[10px] font-semibold shadow-soft backdrop-blur",
                        badgeToneClass(b.tone),
                      )}
                    >
                      {b.label}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
          {caps.showDate && vm.dateLabel ? (
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-pill bg-background/90 px-2.5 py-1 text-[11px] font-medium text-foreground shadow-soft backdrop-blur">
              <ClockIcon />
              {vm.dateLabel}
            </span>
          ) : null}
          {caps.showAvailability && vm.availabilityLabel ? (
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-pill bg-success/90 px-2.5 py-1 text-[11px] font-semibold text-success-foreground shadow-soft backdrop-blur">
              {vm.availabilityLabel}
            </span>
          ) : null}
          {renderMediaActions ? (
            <div className="absolute right-3 top-3 z-10">{renderMediaActions(vm)}</div>
          ) : null}
        </div>
      ) : null}
      <div className={cn("flex flex-1 flex-col", caps.compact ? "p-4" : "p-5")}>
        {caps.showLocation && vm.location ? (
          <p className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
            <PinIcon />
            <span className="truncate">{vm.location.label}</span>
            {distance ? (
              <span className="ml-auto shrink-0 rounded-pill bg-muted px-1.5 py-0.5 text-[10px] text-foreground/70">
                {distance}
              </span>
            ) : null}
          </p>
        ) : null}

        <h3 className="mt-1 text-base font-semibold leading-tight">
          {vm.href ? (
            <a href={vm.href} className="hover:underline">
              {vm.name}
            </a>
          ) : (
            vm.name
          )}
        </h3>

        {caps.showTerritorialContext && vm.territorialContext ? (
          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-primary">
            <CompassIcon />
            <span className="truncate">{vm.territorialContext}</span>
          </p>
        ) : null}

        {caps.showBusiness && vm.businessName ? (
          <p className="mt-0.5 text-xs text-muted-foreground">{vm.businessName}</p>
        ) : null}
        {caps.showTagline && vm.tagline ? (
          <ExpandableText lines={2} className="mt-1 text-sm text-muted-foreground">{vm.tagline}</ExpandableText>
        ) : null}

        {caps.showRating && vm.rating ? (
          <p className="mt-2 flex items-center gap-1 text-xs">
            <StarIcon className="text-warning" />
            <span className="font-semibold text-foreground">{vm.rating.value.toFixed(1)}</span>
            {vm.rating.count > 0 ? (
              <span className="text-muted-foreground">({vm.rating.count} reseñas)</span>
            ) : null}
          </p>
        ) : null}

        {highlights.length > 0 ? (
          <ul role="list" className="mt-3 flex flex-wrap gap-1.5">
            {highlights.map((h, i) => (
              <li
                key={i}
                className="rounded-pill bg-muted px-2 py-0.5 text-[10px] font-medium text-foreground/80"
              >
                {h}
              </li>
            ))}
          </ul>
        ) : null}

        {caps.showRationale && vm.rationale ? (
          <p className="mt-3 rounded-lg bg-primary/5 px-3 py-2 text-xs text-primary">
            {vm.rationale}
          </p>
        ) : null}

        <div className="mt-auto pt-4">
          {caps.showPrice && (price || vm.priceHint) ? (
            <p className="flex items-baseline gap-1.5">
              {price ? <span className="text-base font-bold text-foreground">{price}</span> : null}
              {vm.priceHint ? (
                <span className="text-xs text-muted-foreground">{vm.priceHint}</span>
              ) : null}
            </p>
          ) : null}
          <PrimaryCta
            primary={caps.showPrimaryAction ? vm.primaryAction : null}
            secondary={caps.showSecondaryAction ? vm.secondaryAction : null}
          />
          {caps.showFavorite && renderActions ? (
            <div
              className={cn(
                "mt-2 flex gap-2",
                /* Compacta (hospedaje): acciones en una sola línea que envuelve,
                   para que la ficha no crezca en tablet y celular. */
                caps.compact ? "flex-wrap items-center" : "flex-col",
              )}
            >
              {renderActions(vm)}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function PrimaryCta({
  primary,
  secondary,
}: {
  primary: TourismCardAction | null;
  secondary: TourismCardAction | null;
}) {
  if (!primary && !secondary) return null;
  return (
    <div className="mt-3 flex min-w-0 flex-col flex-wrap gap-2 sm:flex-row">
      {primary ? (
        <a
          href={primary.href ?? "#"}
          className="inline-flex min-h-11 min-w-0 flex-1 basis-full items-center justify-center rounded-pill bg-primary px-4 py-2 text-center text-sm font-semibold sm:basis-0 text-primary-foreground shadow-soft transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2"
        >
          {primary.label}
        </a>
      ) : null}
      {secondary ? (
        <a
          href={secondary.href ?? "#"}
          className="inline-flex min-h-11 min-w-0 items-center justify-center rounded-pill border border-border px-4 py-2 text-center text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2"
        >
          {secondary.label}
        </a>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * TourismCardRow — Variante LIST / COMPACT.
 * ------------------------------------------------------------------ */
export type TourismCardRowProps = TourismCardProps;

export function TourismCardRow({
  vm,
  capabilities,
  className,
  renderActions,
}: TourismCardRowProps) {
  const caps = withDefaultCapabilities(capabilities);
  const price = caps.showPrice ? formatPrice(vm.priceAmount, vm.priceCurrency) : null;
  const eyebrow = caps.showEyebrow ? entityEyebrow(vm) : null;
  const distance = caps.showDistance ? formatDistance(vm.location?.distanceKm ?? null) : null;
  const badges = caps.showBadges ? vm.badges.slice(0, 2) : [];
  const institutional = caps.showInstitutionalBadges ? vm.institutionalBadges.slice(0, 2) : [];
  const size = caps.compact ? "h-16 w-16" : "h-24 w-24";
  return (
    <article
      data-eb-entity={vm.entityKind ?? undefined}
      data-tourism-card="row"
      className={cn(
        "flex min-w-0 gap-4 rounded-2xl border border-border bg-card p-4 shadow-soft transition-shadow hover:shadow-elevated",
        caps.compact ? "p-3" : "",
        className,
      )}
    >
      {caps.showMedia ? (
        <div className={cn("shrink-0 overflow-hidden rounded-xl bg-muted", size)}>
          {vm.mediaUrl ? (
            <EditorialMediaFrame
              media={{ url: vm.mediaUrl, alt: vm.mediaAlt ?? vm.name, asset: vm.mediaAsset }}
              context="thumbnail"
              sizes="96px"
              className="h-full w-full object-cover"
            />
          ) : (
            <MediaPlaceholder kind={vm.entityKind} />
          )}
        </div>
      ) : null}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {eyebrow ? (
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                {eyebrow}
              </p>
            ) : null}
            <h4 className="truncate text-base font-semibold">
              {vm.href ? (
                <a href={vm.href} className="hover:underline">
                  {vm.name}
                </a>
              ) : (
                vm.name
              )}
            </h4>
            {caps.showTerritorialContext && vm.territorialContext ? (
              <p className="inline-flex items-center gap-1 text-[11px] font-medium text-primary">
                <CompassIcon />
                <span className="truncate">{vm.territorialContext}</span>
              </p>
            ) : null}
            {caps.showBusiness && vm.businessName ? (
              <p className="text-xs text-muted-foreground">{vm.businessName}</p>
            ) : null}
            {!caps.compact && caps.showTagline && vm.tagline ? (
              <ExpandableText lines={2} className="mt-0.5 text-sm text-muted-foreground">{vm.tagline}</ExpandableText>
            ) : null}
            {caps.showLocation && vm.location ? (
              <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                <PinIcon />
                <span className="truncate">{vm.location.label}</span>
                {distance ? (
                  <span className="ml-1 rounded-pill bg-muted px-1.5 py-0.5 text-[10px] text-foreground/70">
                    {distance}
                  </span>
                ) : null}
              </p>
            ) : null}
            {caps.showRating && vm.rating ? (
              <p className="mt-1 flex items-center gap-1 text-xs">
                <StarIcon className="text-warning" />
                <span className="font-semibold text-foreground">{vm.rating.value.toFixed(1)}</span>
                {vm.rating.count > 0 ? (
                  <span className="text-muted-foreground">({vm.rating.count})</span>
                ) : null}
              </p>
            ) : null}
          </div>
          <div className="flex min-w-0 shrink flex-col items-end gap-1 text-right">
            {institutional.length > 0 ? (
              <div className="flex flex-wrap justify-end gap-1">
                {institutional.map((b, i) => (
                  <span
                    key={i}
                    className={cn(
                      "rounded-pill px-2 py-0.5 text-[10px] font-semibold",
                      badgeToneClass(b.tone),
                    )}
                  >
                    {b.label}
                  </span>
                ))}
              </div>
            ) : null}
            {caps.showDate && vm.dateLabel ? (
              <p className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <ClockIcon />
                {vm.dateLabel}
              </p>
            ) : null}
            {caps.showPrice && (price || vm.priceHint) ? (
              <p className="text-sm font-semibold">{price ?? vm.priceHint}</p>
            ) : null}
          </div>
        </div>
        {caps.showRationale && vm.rationale ? (
          <p className="mt-2 rounded-lg bg-primary/5 px-3 py-1.5 text-xs text-primary">
            {vm.rationale}
          </p>
        ) : null}
        {(vm.primaryAction && caps.showPrimaryAction) ||
        (vm.secondaryAction && caps.showSecondaryAction) ? (
          <PrimaryCta
            primary={caps.showPrimaryAction ? vm.primaryAction : null}
            secondary={caps.showSecondaryAction ? vm.secondaryAction : null}
          />
        ) : null}
        {caps.showFavorite && renderActions ? (
          <div className="mt-2 flex flex-wrap gap-2">{renderActions(vm)}</div>
        ) : null}
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ *
 * FeaturedTourismLayout — Uno destacado + secundarios (reutilizable).
 * ------------------------------------------------------------------ */
export interface FeaturedTourismLayoutProps {
  items: TourismCardVM[];
  capabilities?: Partial<TourismCardCapabilities>;
  renderActions?: (vm: TourismCardVM) => ReactNode;
}

export function FeaturedTourismLayout({
  items,
  capabilities,
  renderActions,
}: FeaturedTourismLayoutProps) {
  const [featured, ...rest] = items;
  if (!featured) return null;
  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-3">
      <div className="min-w-0 lg:col-span-2">
        <TourismCard vm={featured} capabilities={capabilities} renderActions={renderActions} />
      </div>
      {rest.length > 0 ? (
        <ul role="list" className="flex min-w-0 flex-col gap-3">
          {rest.slice(0, 3).map((it) => (
            <li key={it.id} className="min-w-0">
              <TourismCardRow vm={it} capabilities={capabilities} renderActions={renderActions} />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
