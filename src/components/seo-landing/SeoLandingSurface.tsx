/**
 * LOTE 3I.3 · Superficie pública ÚNICA de la familia `premium-seo-landing`.
 *
 * Geometría de la maqueta autorizada (Zazil Tunich), en este orden:
 *   1 · Hero dividido premium 42 / 58 (editorial + fotografía protagonista)
 *   2 · Franja horizontal de confianza (4 señales, divisores finos)
 *   3 · Composición editorial horizontal de 4 áreas simultáneas
 *       (22% · 31% · 20% · 22%) con alineación superior común
 *   4 · Banda Alux baja y horizontal con mascota oficial
 *
 * Reglas: identidad Premium (tokens del Design System colonial), territorio y
 * entidad por encima de Alux y Mi Viaje, cero selectores de presentación
 * visibles, cero contenido inventado (slot sin dato ⇒ región omitida) y cero
 * degradados gigantes sustituyendo fotografía ausente.
 */
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BusinessLogo } from "@/components/common/BusinessLogo";
import { StaticMap } from "@/components/maps/StaticMap";
import { ExpandableText } from "@/components/ui/expandable-text";
import { AddToTravelPlanButton } from "@/components/traveler/AddToTravelPlanButton";
import { FavoriteButton } from "@/components/commerce/FavoriteButton";
import { useAuth } from "@/hooks/useAuth";
import { emitPageSignal } from "@/lib/visitor-intel/page-signals";
import {
  seoLandingActionEntity,
  seoLandingExperienceAction,
  seoLandingTripImage,
} from "@/lib/experience-builder/seo-landing/seo-landing-surface-vm";
import { getPublicBusinessLogo } from "@/lib/catalog/business-logo.functions";
import {
  Accessibility,
  ArrowRight,
  Award,
  BackpackIcon,
  BadgeCheck,
  CalendarDays,
  Clock,
  Heart,
  ImageOff,
  Info,
  Leaf,
  MapPin,
  Plus,
  Shield,
  Sparkles,
  Star,
  Ticket,
  Users,
} from "lucide-react";
import { AluxMark } from "@/components/alux/AluxMark";
import { openAluxFloating } from "@/lib/alux/floating-bus";
import { buildAluxStageAwareHint } from "@/components/alux/TourismAluxPanel";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type {
  SeoLandingFeatureItem,
  SeoLandingInfoItem,
  SeoLandingMedia,
  SeoLandingSurfaceVM,
  SeoLandingTrustItem,
} from "@/lib/experience-builder/seo-landing/seo-landing-surface-vm";

const SHELL = "mx-auto w-full max-w-[1216px] px-4 sm:px-6";

const TRUST_ICONS = {
  award: Award,
  badge: BadgeCheck,
  star: Star,
  pin: MapPin,
  info: Info,
} as const;

const FEATURE_ICONS = {
  sparkles: Sparkles,
  leaf: Leaf,
  clock: Clock,
  users: Users,
  shield: Shield,
  heart: Heart,
} as const;

const INFO_ICONS = {
  clock: Clock,
  calendar: CalendarDays,
  backpack: BackpackIcon,
  accessibility: Accessibility,
  leaf: Leaf,
  ticket: Ticket,
  info: Info,
} as const;

function TrustIcon({ icon }: { icon: SeoLandingTrustItem["icon"] }) {
  const Icon = TRUST_ICONS[icon] ?? BadgeCheck;
  return <Icon className="size-6 shrink-0 text-primary" aria-hidden />;
}

function FeatureIcon({ icon }: { icon: SeoLandingFeatureItem["icon"] }) {
  const Icon = FEATURE_ICONS[icon] ?? Sparkles;
  return <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />;
}

function InfoIcon({ icon }: { icon: SeoLandingInfoItem["icon"] }) {
  const Icon = INFO_ICONS[icon] ?? Info;
  return <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />;
}

function focalStyle(media: SeoLandingMedia | null) {
  return media?.focal ? { objectPosition: media.focal } : undefined;
}

function ActionLink({
  href,
  children,
  variant = "default",
  className,
}: {
  href: string;
  children: React.ReactNode;
  variant?: "default" | "outline";
  className?: string;
}) {
  const external = /^https?:/i.test(href);
  const cls = cn("min-h-11 rounded-pill", variant === "outline" && "bg-background/80", className);
  if (external)
    return (
      <Button asChild variant={variant} className={cls}>
        <a href={href} rel="noopener noreferrer">
          {children}
        </a>
      </Button>
    );
  return (
    <Button asChild variant={variant} className={cls}>
      <Link to={href}>{children}</Link>
    </Button>
  );
}

/** Estado editorial compacto y honesto cuando no hay fotografía acreditada. */
function MissingMediaNote({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2.5 rounded-xl border border-dashed border-border bg-surface px-3 py-2.5",
        className,
      )}
    >
      <ImageOff className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      <p className="text-xs leading-snug text-muted-foreground">
        Fotografía pendiente de acreditación editorial.
      </p>
    </div>
  );
}

/** Encabezado común de las cuatro áreas editoriales (alineación superior). */
function ColumnHeading({ children, id }: { children: React.ReactNode; id?: string }) {
  return (
    <h2 id={id} className="font-serif text-[clamp(1.25rem,1.7vw,1.6rem)] leading-tight">
      {children}
    </h2>
  );
}

/**
 * Lote 3J.1 · El CTA abre el dock de Alux con la selección estructurada
 * (entidad de origen, título y destino ya capturados en el CMS).
 */
function useAluxCta(vm: SeoLandingSurfaceVM) {
  return () => {
    openAluxFloating({
      reason: "manual",
      hint: buildAluxStageAwareHint(
        `Ayúdame a integrar ${vm.hero.title} en mi viaje por el Oriente Maya.`,
      ),
      selection: {
        ...(vm.entityRef ? { entityRef: vm.entityRef } : {}),
        title: vm.hero.title,
        ...(vm.destination?.slug ? { destinationSlug: vm.destination.slug } : {}),
        ...(vm.destination?.label ? { destinationLabel: vm.destination.label } : {}),
      },
    });
  };
}

/**
 * Logotipo acreditado de la empresa de origen (`entityRef = business:<id>`).
 * Fail-closed: sin entidad empresa o sin logo aprobado no renderiza nada y
 * el hero conserva exactamente su composición aprobada.
 */
function LandingBrandLogo({
  entityRef,
  className,
}: {
  entityRef: string | null;
  className?: string;
}) {
  const businessId = entityRef?.startsWith("business:")
    ? entityRef.slice("business:".length)
    : null;
  const logoFn = useServerFn(getPublicBusinessLogo);
  const q = useQuery({
    queryKey: ["public", "business-logo", businessId],
    queryFn: () => logoFn({ data: { businessId: businessId as string } }),
    enabled: Boolean(businessId),
    staleTime: 5 * 60_000,
  });
  if (!q.data?.url) return null;
  return (
    <BusinessLogo
      url={q.data.url}
      businessName={q.data.name ?? ""}
      size="md"
      className={className}
    />
  );
}

export function SeoLandingSurface({ vm }: { vm: SeoLandingSurfaceVM }) {
  const { hero, trust, intro, features, offers, info, territory, gallery, alux, sections } = vm;
  const featured = offers?.items[0] ?? null;
  const restOffers = offers?.items.slice(1) ?? [];
  const askAlux = useAluxCta(vm);
  const entity = seoLandingActionEntity(vm.entityRef);
  const experienceAction = seoLandingExperienceAction(vm);
  const tripImage = seoLandingTripImage(hero.media?.url ?? null);
  const { user } = useAuth();
  const favorite =
    entity && hero.saveLabel ? (
      <FavoriteButton
        entityKind={entity.kind}
        entityId={entity.id}
        entityTitle={hero.title}
        {...(tripImage ? { entityImageUrl: tripImage } : {})}
        className="min-h-11 rounded-pill"
      />
    ) : null;

  return (
    <div
      className="bg-background pb-8 text-foreground"
      onClickCapture={(event) => {
        if (!(event.target instanceof Element) || !event.target.closest("a, button")) return;
        void emitPageSignal({
          action: "cta_click",
          pathname: window.location.pathname,
          isAuthenticated: Boolean(user),
          ...(entity ? { targetId: entity.id } : {}),
          locale: document.documentElement.lang || "es",
        });
      }}
    >
      {/* ── 1 · Hero dividido premium (42 / 58) ───────────────────── */}
      <section className={cn(SHELL, "pt-3 sm:pt-4")} aria-label="Portada" data-eb-section="hero">
        <div
          className={cn(
            "relative isolate grid overflow-hidden bg-background",
            hero.media && "min-[740px]:landscape:grid-cols-[42fr_58fr] lg:grid-cols-[42fr_58fr]",
          )}
        >
          {hero.media ? (
            <div className="relative order-1 min-w-0 min-[740px]:landscape:order-2 min-[740px]:landscape:-ml-12 lg:order-2 lg:-ml-12">
              <picture>
                {hero.mobileMedia ? (
                  <source media="(max-width: 639px)" srcSet={hero.mobileMedia.url} />
                ) : null}
                <img
                  src={hero.media.url}
                  alt={hero.media.alt}
                  width={1600}
                  height={1100}
                  loading="eager"
                  fetchPriority="high"
                  style={focalStyle(hero.mobileMedia ?? hero.media)}
                  className="h-auto w-full object-contain sm:h-72 min-[740px]:landscape:h-full min-[740px]:landscape:min-h-[22rem] lg:h-full lg:min-h-[25rem]"
                />
              </picture>
              <div
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-0 hidden w-1/4 bg-linear-to-r from-background via-background/65 to-transparent min-[740px]:landscape:max-lg:w-2/5 min-[740px]:landscape:max-lg:via-background/40 min-[740px]:landscape:block lg:block"
              />

              {favorite ? (
                <div className="absolute right-3 top-3">{favorite}</div>
              ) : hero.saveLabel ? (
                <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-pill bg-background/85 px-3 py-1.5 text-xs font-medium text-foreground shadow-soft backdrop-blur">
                  <Heart className="size-3.5" aria-hidden />
                  {hero.saveLabel}
                </span>
              ) : null}
            </div>
          ) : null}

          <div className="relative z-10 order-2 flex min-w-0 flex-col justify-center gap-3 px-1 py-4 sm:px-2 sm:py-7 min-[740px]:landscape:order-1 min-[740px]:landscape:gap-2 min-[740px]:landscape:py-4 min-[740px]:landscape:pr-10 lg:order-1 lg:gap-3 lg:py-8 lg:pr-10">
            <LandingBrandLogo
              entityRef={vm.entityRef}
              className={
                hero.media
                  ? "-mt-10 ring-4 ring-background shadow-soft sm:mt-0 sm:ring-0 sm:shadow-none"
                  : undefined
              }
            />
            {hero.eyebrow ? (
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
                {hero.eyebrow}
              </p>
            ) : null}
            <h1 className="text-balance font-serif text-[clamp(2.1rem,4.6vw,4.2rem)] leading-[1.02] min-[740px]:landscape:max-lg:text-[2rem]">
              {hero.title}
            </h1>
            {hero.typeLine ? (
              <p className="font-serif text-lg leading-snug text-muted-foreground sm:text-xl min-[740px]:landscape:max-lg:text-base lg:text-2xl">
                {hero.typeLine}
              </p>
            ) : null}
            <span aria-hidden className="mt-1 block h-px w-12 bg-primary/50" />
            {hero.promise ? (
              <p className="text-pretty font-serif text-xl leading-snug text-foreground sm:text-2xl min-[740px]:landscape:max-lg:text-lg min-[740px]:landscape:max-lg:leading-snug lg:text-[1.7rem]">
                {hero.promise}
              </p>
            ) : null}
            {hero.description ? (
              <div>
                <ExpandableText
                  lines={4}
                  className="text-pretty text-[15px] leading-6 text-muted-foreground min-[740px]:landscape:max-lg:text-sm min-[740px]:landscape:max-lg:leading-5"
                  buttonClassName="text-primary"
                >
                  {hero.description}
                </ExpandableText>
              </div>
            ) : null}
            {!hero.media ? <MissingMediaNote /> : null}
            {hero.primary || hero.secondaryLabel ? (
              <div className="flex flex-wrap items-center gap-2.5 pt-2 min-[740px]:landscape:max-lg:gap-2 min-[740px]:landscape:max-lg:pt-1">
                {hero.primary ? (
                  <ActionLink
                    href={experienceAction?.href ?? hero.primary.href}
                    className="gap-2 rounded-lg bg-selva px-6 min-[740px]:landscape:max-lg:min-h-10 min-[740px]:landscape:max-lg:px-4 min-[740px]:landscape:max-lg:text-sm text-selva-foreground hover:bg-selva/90"
                  >
                    {experienceAction?.label ?? hero.primary.label}
                    <ArrowRight className="size-4" aria-hidden />
                  </ActionLink>
                ) : null}
                {hero.secondaryLabel && entity ? (
                  <AddToTravelPlanButton
                    kind={entity.kind}
                    targetId={entity.id}
                    title={hero.title}
                    imageUrl={tripImage}
                    variant="full"
                    className="min-h-11 rounded-lg border-selva/50 px-5 min-[740px]:landscape:max-lg:min-h-10 min-[740px]:landscape:max-lg:px-4 text-foreground"
                  />
                ) : hero.secondaryLabel ? (
                  <span className="inline-flex min-h-11 items-center justify-center gap-2 rounded-pill border border-border bg-surface px-5 text-sm font-medium text-foreground">
                    {hero.secondaryLabel}
                    <Plus className="size-4" aria-hidden />
                  </span>
                ) : null}
                {!hero.media && favorite ? (
                  favorite
                ) : !hero.media && hero.saveLabel ? (
                  <span className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-pill border border-border px-4 text-sm font-medium text-muted-foreground">
                    <Heart className="size-4" aria-hidden />
                    {hero.saveLabel}
                  </span>
                ) : null}
              </div>
            ) : null}
            {experienceAction && hero.primary ? (
              <Link
                to={hero.primary.href}
                className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                {hero.primary.label}
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            ) : null}
          </div>
        </div>
      </section>

      {/* ── 2 · Franja horizontal de confianza ────────────────────── */}
      {trust.length > 0 ? (
        <section
          className={cn(SHELL, "mt-0")}
          aria-label="Señales de confianza"
          data-eb-section="badges"
        >
          <ul
            className="grid grid-cols-2 gap-2 sm:gap-0 sm:divide-x sm:divide-border sm:border-y sm:border-border sm:bg-transparent lg:grid-cols-4"
            aria-label="Señales de confianza"
          >
            {trust.map((item) => (
              <li
                key={item.id}
                className="flex min-w-0 items-start gap-2 rounded-xl border border-border bg-card px-3 py-3 sm:items-center sm:gap-3 sm:rounded-none sm:border-0 sm:bg-transparent sm:px-5 sm:py-3.5"
              >
                <TrustIcon icon={item.icon} />
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold leading-tight text-foreground">
                    {item.value ? `${item.value} · ${item.label}` : item.label}
                  </span>
                  {item.detail ? (
                    <ExpandableText
                      as="span"
                      lines={3}
                      className="mt-0.5 block text-[12px] leading-snug text-muted-foreground"
                      buttonClassName="text-primary"
                    >
                      {item.detail}
                    </ExpandableText>
                  ) : null}
                  {item.status === "pending" ? (
                    <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">
                      Por verificar
                    </span>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* ── 3 · Composición editorial horizontal de cuatro áreas ──── */}
      {intro || features.length > 0 || offers || info || territory ? (
        <div className={cn(SHELL, "mt-6 sm:mt-8")}>
          <div
            className={cn(
              "grid items-start gap-6 sm:grid-cols-2 sm:gap-x-0",
              sections.length >= 4 && "lg:grid-cols-[22fr_31fr_20fr_22fr]",
              sections.length === 3 && "lg:grid-cols-[28fr_38fr_26fr]",
              sections.length === 2 && "lg:grid-cols-[45fr_47fr]",
            )}
          >
            {/* 3.1 · Por qué es extraordinario */}
            {intro || features.length > 0 ? (
              <section
                aria-labelledby="landing-intro"
                data-eb-section="intro"
                style={{ order: sections.indexOf("intro") }}
                className="min-w-0 sm:px-5 sm:first:pl-0"
              >
                <ColumnHeading id="landing-intro">
                  {intro?.heading ?? "Por qué es extraordinario"}
                </ColumnHeading>
                <span aria-hidden className="mt-2 block h-px w-10 bg-primary/50" />
                {intro ? (
                  <ExpandableText
                    as="div"
                    lines={12}
                    className="mt-3 space-y-3 text-pretty text-[14px] leading-6 text-muted-foreground"
                    buttonClassName="text-primary"
                  >
                    {intro.blocks.map((block, i) =>
                      block.kind === "heading" ? (
                        <h3 key={i} className="font-serif text-base leading-snug text-foreground">
                          {block.text}
                        </h3>
                      ) : (
                        <p key={i}>{block.text}</p>
                      ),
                    )}
                  </ExpandableText>
                ) : null}
                {features.length > 0 ? (
                  <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border pt-3">
                    {features.map((f) => (
                      <li key={f.id} className="flex min-w-0 items-start gap-2">
                        <FeatureIcon icon={f.icon} />
                        <span className="min-w-0">
                          <span className="block text-[13px] font-medium leading-snug text-foreground">
                            {f.label}
                          </span>
                          {f.detail ? (
                            <ExpandableText
                              as="span"
                              lines={3}
                              className="mt-0.5 block text-[12px] leading-snug text-muted-foreground"
                              buttonClassName="text-primary"
                            >
                              {f.detail}
                            </ExpandableText>
                          ) : null}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ) : null}

            {/* 3.2 · Experiencias destacadas */}
            {offers ? (
              <section
                aria-labelledby="landing-offers"
                data-eb-section="offers"
                style={{ order: sections.indexOf("offers") }}
                className="min-w-0 sm:px-5"
              >
                <ColumnHeading id="landing-offers">{offers.heading}</ColumnHeading>
                <span aria-hidden className="mt-2 block h-px w-10 bg-primary/50" />
                {featured ? <FeaturedOffer item={featured} /> : null}
                {restOffers.length > 0 ? (
                  <ul className="mt-3 space-y-2">
                    {restOffers.slice(0, 3).map((item) => (
                      <li key={item.id} className="min-w-0">
                        {item.href ? (
                          <Link
                            to={item.href}
                            className="block text-[13px] font-medium text-foreground underline-offset-4 hover:underline"
                          >
                            {item.title}
                          </Link>
                        ) : (
                          <span className="block text-[13px] font-medium text-foreground">
                            {item.title}
                          </span>
                        )}
                        {item.subtitle ? (
                          <ExpandableText
                            as="span"
                            lines={2}
                            className="mt-0.5 block text-[12px] leading-snug text-muted-foreground"
                            buttonClassName="text-primary"
                          >
                            {item.subtitle}
                          </ExpandableText>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ) : null}

            {/* 3.3 · Información para tu visita */}
            {info ? (
              <section
                aria-labelledby="landing-info"
                data-eb-section="infoGrid"
                style={{ order: sections.indexOf("info") }}
                className="min-w-0 sm:px-5"
              >
                <ColumnHeading id="landing-info">{info.heading}</ColumnHeading>
                <span aria-hidden className="mt-2 block h-px w-10 bg-primary/50" />
                <dl className="mt-3 divide-y divide-border">
                  {info.items.map((item) => (
                    <div key={item.id} className="flex min-w-0 items-start gap-2.5 py-2.5">
                      <InfoIcon icon={item.icon} />
                      <div className="min-w-0">
                        <dt className="text-[13px] font-semibold leading-snug text-foreground">
                          {item.label}
                        </dt>
                        <dd className="mt-0.5 break-words text-[12.5px] leading-snug text-muted-foreground">
                          <ExpandableText as="div" lines={4} buttonClassName="text-primary">
                            {item.value}
                          </ExpandableText>
                        </dd>
                      </div>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}

            {/* 3.4 · Contexto territorial */}
            {territory ? (
              <section
                aria-labelledby="landing-territory"
                data-eb-section="map"
                style={{ order: sections.indexOf("territory") }}
                className="min-w-0 sm:px-5 sm:last:pr-0"
              >
                <ColumnHeading id="landing-territory">{territory.heading}</ColumnHeading>
                <span aria-hidden className="mt-2 block h-px w-10 bg-primary/50" />
                {territory.location ? (
                  <StaticMap
                    lat={territory.location.lat}
                    lng={territory.location.lng}
                    zoom={14}
                    width={640}
                    height={480}
                    alt={`Mapa de ubicación de ${hero.title}`}
                    markers={[
                      {
                        lat: territory.location.lat,
                        lng: territory.location.lng,
                        kind: "poi",
                        label: "A",
                      },
                    ]}
                    className="mt-3"
                  />
                ) : territory.media ? (
                  <img
                    src={territory.media.url}
                    alt={territory.media.alt}
                    loading="lazy"
                    style={focalStyle(territory.media)}
                    className="mt-3 aspect-[4/3] w-full rounded-2xl border border-border object-cover"
                  />
                ) : (
                  <div className="mt-3 flex aspect-[4/3] w-full flex-col justify-end gap-1 rounded-2xl border border-dashed border-border bg-surface p-4">
                    <MapPin className="size-5 text-primary" aria-hidden />
                    {territory.destinationName ? (
                      <p className="text-sm font-semibold text-foreground">
                        {territory.destinationName}
                      </p>
                    ) : null}
                    {territory.distanceLabel ? (
                      <p className="text-xs text-muted-foreground">{territory.distanceLabel}</p>
                    ) : null}
                  </div>
                )}
                <div className="mt-3 space-y-1.5">
                  {(territory.media || territory.location) && territory.destinationName ? (
                    <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
                      <MapPin className="size-4 text-primary" aria-hidden />
                      {territory.destinationName}
                    </p>
                  ) : null}
                  {territory.address ? (
                    <p className="text-[12.5px] leading-snug text-muted-foreground">
                      {territory.address}
                    </p>
                  ) : null}
                  {(territory.media || territory.location) && territory.distanceLabel ? (
                    <p className="text-[12.5px] text-muted-foreground">{territory.distanceLabel}</p>
                  ) : null}
                  {territory.body ? (
                    <div>
                      <ExpandableText
                        lines={4}
                        className="text-[12.5px] leading-snug text-muted-foreground"
                        buttonClassName="text-primary"
                      >
                        {territory.body}
                      </ExpandableText>
                    </div>
                  ) : null}
                  {territory.coordinates ? (
                    <p className="text-[11px] text-muted-foreground">{territory.coordinates}</p>
                  ) : null}
                  {territory.href ? (
                    <Link
                      to={territory.href}
                      className="inline-flex min-h-11 items-center gap-1.5 text-[13px] font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      Explora el destino
                      <ArrowRight className="size-4" aria-hidden />
                    </Link>
                  ) : null}
                </div>
              </section>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* ── 4 · Banda Alux horizontal, con la misma conexión contextual ── */}
      {alux ? (
        <div className={cn(SHELL, "mt-6 sm:mt-8")} data-eb-section="aluxPlanner">
          <section
            aria-label="Alux"
            className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 rounded-2xl border border-border-strong/60 bg-caliza/35 px-4 py-4 sm:flex sm:gap-5 sm:px-6"
          >
            <AluxMark family="full" size={96} decorative className="shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-serif text-xl leading-tight text-foreground sm:text-2xl">
                {alux.heading}
              </p>
              {alux.body ? (
                <ExpandableText
                  lines={4}
                  className="mt-0.5 text-[12.5px] leading-snug text-muted-foreground"
                >
                  {alux.body}
                </ExpandableText>
              ) : null}
            </div>
            <button
              type="button"
              onClick={askAlux}
              className="col-span-2 inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-selva/50 bg-background/70 px-5 text-[13px] font-semibold uppercase tracking-wide text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-focus"
            >
              {alux.ctaLabel}
              <Sparkles className="size-4 text-primary" aria-hidden />
            </button>
          </section>
        </div>
      ) : null}

      {/* Galería complementaria (sólo si el CMS la pobló). */}
      {gallery.length > 0 ? (
        <div className={cn(SHELL, "mt-6")} data-eb-section="gallery">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {gallery.slice(0, 4).map((img) => (
              <figure
                key={img.url}
                className="overflow-hidden rounded-2xl border border-border bg-surface"
              >
                <img
                  src={img.url}
                  alt={img.alt}
                  loading="lazy"
                  style={focalStyle(img)}
                  className="aspect-[16/10] size-full object-cover"
                />
              </figure>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Experiencia destacada: fotografía grande con overlay inferior y chips. */
function FeaturedOffer({ item }: { item: NonNullable<SeoLandingSurfaceVM["offers"]>["items"][0] }) {
  const body = (
    <>
      {item.media ? (
        <>
          <img
            src={item.media.url}
            alt={item.media.alt}
            loading="lazy"
            style={focalStyle(item.media)}
            className="aspect-[5/4] w-full object-cover"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-selva/95 via-selva/65 to-transparent"
          />
        </>
      ) : null}
      <div
        className={cn("p-3.5", item.media && "absolute inset-x-0 bottom-0 text-selva-foreground")}
      >
        <h3 className="font-serif text-lg leading-snug">{item.title}</h3>
        {item.subtitle ? (
          <ExpandableText
            lines={2}
            className={cn(
              "mt-1 text-[12.5px] leading-snug",
              item.media ? "opacity-90" : "text-muted-foreground",
            )}
          >
            {item.subtitle}
          </ExpandableText>
        ) : null}
        {item.tags.length > 0 ? (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {item.tags.slice(0, 3).map((tag) => (
              <li
                key={tag}
                className={cn(
                  "rounded-pill border px-2 py-0.5 text-[11px]",
                  item.media
                    ? "border-selva-foreground/40 bg-selva/45 backdrop-blur"
                    : "border-border text-muted-foreground",
                )}
              >
                {tag}
              </li>
            ))}
          </ul>
        ) : null}
        {!item.media ? <MissingMediaNote className="mt-3" /> : null}
      </div>
    </>
  );
  const card =
    "relative mt-3 block overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition-shadow hover:shadow-elevated";
  return item.href ? (
    <Link to={item.href} className={card}>
      {body}
    </Link>
  ) : (
    <article className={card}>{body}</article>
  );
}
