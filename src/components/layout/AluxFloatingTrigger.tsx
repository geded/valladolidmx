/**
 * AluxFloatingTrigger — Concierge contextual del Oriente Maya (US-E1.1).
 *
 * Presencia transversal de Alux. Abre SIEMPRE un Sheet superpuesto
 * (nunca navega afuera) que prioriza el CONTEXTO del recorrido
 * (Where am I? · What am I exploring? · What's near? · Why?).
 *
 * AT-0 · Política de Presencia (2026-07-05):
 *  · Se oculta automáticamente en superficies con CTA sticky comercial
 *    (ficha de empresa, ficha de producto, carrito, pagos) para no
 *    solaparlas. En esas superficies Alux aparece embebido en el
 *    contenido, no como flotante — regla en `useAluxFloatingPresence`.
 *
 * AT-0.1 · Unificación de superficie (2026-07-05):
 *  · El Sheet es la ÚNICA superficie del flotante. Se eliminó el
 *    fallback que llevaba a `/alux` y el link "Conocer más sobre Alux"
 *    del pie del Sheet: Alux es un copiloto contextual, no una página
 *    aparte. Cuando no hay contexto territorial vivo, el Sheet abre en
 *    modo "descubrimiento" e invita a explorar destinos del Oriente
 *    Maya sin sacar al visitante de la superficie actual.
 *
 * AT-2 · Sheet productivo (2026-07-05):
 *  · Consume sugerencias reales (server fn productiva).
 *  · Agrupa por categoría publicada (hoteles / restaurantes /
 *    experiencias / otras) para volver navegable el bloque "Qué explorar".
 *  · Muestra un microbadge "✨ Alux" cuando el rationale viene del
 *    modelo, y avisa con un chip discreto si el gateway está sin cuota
 *    o rate-limited (las sugerencias siguen sirviéndose desde catálogo).
 *  · Loading con skeletons — nunca queda "en blanco".
 *
 * Fuente única del contexto: `useAluxContext()` → Context Engine +
 * Navigation Session. Las sugerencias contextuales las provee la server
 * fn pública `aluxContextualSuggest` (US-E1.2), sin motor paralelo.
 */
import {
  ArrowRight,
  CalendarDays,
  Clock,
  Compass,
  MapPin,
  Sparkles,
  Tag,
  Ticket,
  Navigation,
  Users,
  Headset,
  Share2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRouterState, useNavigate } from "@tanstack/react-router";
import { logAluxPublicSignal, type AluxPublicSignalAction } from "@/lib/alux/public-signals";
import {
  onAluxFloatingOpen,
  requestAluxMapFocus,
  type AluxOpenSelection,
} from "@/lib/alux/floating-bus";
import { usePublishedDestinations } from "@/lib/destinations/destination-labels";
import { onPlanChanged } from "@/lib/alux/plan-signals";
import { useTravelIntent, markNudgeShown, surfaceStarters } from "@/lib/alux/travel-intent";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  useAluxContext,
  type AluxContext,
  type AluxContextSlot,
} from "@/lib/alux/use-alux-context";
import {
  buildAluxUnifiedContext,
  hasSufficientAluxContext,
  ALUX_UNIFIED_CONTEXT_VERSION,
} from "@/lib/alux/unified-context";
import { rankAluxCandidates } from "@/lib/alux/personalization";
import { attachDistance } from "@/lib/alux/proximity";
import { useAluxMemory } from "@/lib/alux/use-alux-memory";
import {
  journeyInvitation,
  journeyInviteDismissed,
  dismissJourneyInvite,
} from "@/lib/alux/journey-invitation";
import { rememberAuthReturnPath as rememberJourneyReturn } from "@/lib/navigation/session-context";
import { emitAluxSignal } from "@/lib/alux/signal-emitter";
import { navigationSignals } from "@/lib/alux/behavior-signals";
import { getLatestResolvedContext } from "@/lib/context-engine/live-context";
import { explorationFromSignals, explorationHumanSummary } from "@/lib/traveler/trip-brief";
import { useAnonymousTrip } from "@/lib/traveler/anonymous-draft";
import { useAluxFloatingPresence } from "@/lib/alux/floating-presence";
import { useVisitorGeolocation } from "@/components/maps/useVisitorGeolocation";
import {
  aluxContextualSuggest,
  type AluxContextualSuggestion,
} from "@/lib/alux/contextual-suggest.functions";
import { getAluxTravelerLens } from "@/lib/alux/traveler-lens.functions";
import { getAluxTerritorialMemory } from "@/lib/alux/territorial-memory.functions";
import { bindAluxSessionToTraveler } from "@/lib/alux/bind-session.functions";
import { useOptionalAuth } from "@/hooks/useAuth";
import { useTranslation } from "@/i18n/context";
import { AluxMark } from "@/components/alux/AluxMark";
import { AluxConverseChat } from "@/components/alux/AluxConverseChat";
import { ShareSheet } from "@/components/share/ShareSheet";
import { FavoriteButton } from "@/components/commerce/FavoriteButton";
import { AddToTravelPlanButton } from "@/components/traveler/AddToTravelPlanButton";
import { useAluxBrand } from "@/lib/brand/brand-context";
import { getAluxPublicChannels } from "@/lib/alux/channels.functions";
import { rememberPlannerOrigin } from "@/lib/navigation/session-context";

function ContextChip({ slot }: { slot: AluxContextSlot }) {
  const content = (
    <span className="inline-flex items-center rounded-full border border-border bg-card/70 px-2.5 py-1 text-[11px] font-medium text-foreground">
      {slot.label}
    </span>
  );
  if (!slot.href) return content;
  return (
    <a
      href={slot.href}
      className="inline-flex items-center rounded-full border border-border bg-card/70 px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-card"
    >
      {slot.label}
    </a>
  );
}

export function AluxFloatingTrigger() {
  // Fase 4 · interruptor «Alux en Valladolid.mx» (la respuesta también se apaga en el servidor).
  const publicChannelsFn = useServerFn(getAluxPublicChannels);
  const publicChannels = useQuery({
    queryKey: ["alux-public-channels"],
    queryFn: () => publicChannelsFn(),
    staleTime: 60_000,
    retry: false,
  });
  const webChannelOff = publicChannels.data?.web === false;
  const { t, locale } = useTranslation();
  const alux = useAluxBrand();
  const user = useOptionalAuth()?.user ?? null;
  const isAuthed = Boolean(user);
  const rawCtx = useAluxContext();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  // Confiamos en el contexto territorial cuando la ruta pertenece al
  // árbol canónico `/oriente-maya/*` y —Lote 3C · cierre— también en las
  // superficies canónicas que DECLARAN su propio contexto vivo
  // (`/rutas`, `/rutas/$slug`, `/casas-de-vacaciones`). En esas rutas sólo
  // se acepta contexto `live` (declarado por la ruta), nunca rehidratado
  // de sesión, para no arrastrar el destino de un recorrido anterior.
  // En cualquier otra superficie el Sheet abre en "modo descubrimiento".
  const isCanonicalTree = pathname.startsWith("/oriente-maya/");
  const declaresOwnContext =
    [
      "/hoteles",
      "/restaurantes",
      "/experiencias",
      "/eventos",
      "/lugares",
      "/rutas",
      "/que-hacer",
      "/promociones",
      "/casas-de-vacaciones",
    ].includes(pathname.replace(/\/$/, "")) ||
    pathname.startsWith("/producto/") ||
    pathname.startsWith("/eventos/") ||
    pathname.startsWith("/rutas/") ||
    pathname.startsWith("/casas-de-vacaciones");
  const contextIsRelevant =
    isCanonicalTree || (declaresOwnContext && rawCtx.origin === "live" && rawCtx.hasContext);
  const ctx: AluxContext = useMemo(
    () =>
      contextIsRelevant
        ? rawCtx
        : {
            hasContext: false,
            related: [],
            reason: rawCtx.reason,
            origin: "none",
            region: undefined,
            destination: undefined,
            category: undefined,
            business: undefined,
            product: undefined,
            canonical: undefined,
          },
    [contextIsRelevant, rawCtx],
  );
  const presence = useAluxFloatingPresence();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    rememberPlannerOrigin({
      path: `${window.location.pathname}${window.location.search}${window.location.hash}`,
      label: document.querySelector("h1")?.textContent?.trim() || "la ficha",
      scrollY: window.scrollY,
    });
  }, [open]);

  /* Lote 3J.1 · La selección estructurada que entrega la superficie invocante
     se conserva mientras el dock está abierto y se consume como contexto vivo
     (nunca se degrada a texto libre ni se inventa). */
  const [selection, setSelection] = useState<AluxOpenSelection | null>(null);
  /* La instrucción operativa se conserva sólo como contexto interno; nunca se
     muestra al viajero (Founder Concierge Voice). */
  const [selectionTask, setSelectionTask] = useState<string | null>(null);
  /* Preferencia marcada por el viajero en la superficie: se envía al chat
     como primer turno real para que la recomendación la considere. */
  const [autoAsk, setAutoAsk] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  /* La sesión sigue viva mientras el viajero consulta el mapa: el panel sólo
     se repliega a una barra compacta y se restaura con el mismo diálogo. */
  const [minimized, setMinimized] = useState(false);
  /* Última secuencia propuesta por Alux (títulos canónicos, en orden). */
  const [proposalTitles, setProposalTitles] = useState<readonly string[] | null>(null);
  const [mapVariant, setMapVariant] = useState<"original" | "proposal">("original");

  // A13 · Escuchar apertura programática desde banners/cards proactivos.
  useEffect(() => {
    return onAluxFloatingOpen((payload) => {
      setSelection((prev) => {
        const next = payload.selection ?? null;
        // Cambiar de ruta reinicia la propuesta; reabrir la misma la conserva.
        if ((prev?.entityRef ?? null) !== (next?.entityRef ?? null)) {
          setProposalTitles(null);
          setMapVariant("original");
        }
        return next;
      });
      setSelectionTask(payload.hint ?? null);
      setAutoAsk(payload.prompt?.trim() ? payload.prompt.trim() : null);
      setMinimized(false);
      setOpen(true);
    });
  }, []);

  // Al cerrar el dock la selección deja de estar vigente.
  useEffect(() => {
    if (!open) {
      setSelection(null);
      setSelectionTask(null);
      setAutoAsk(null);
      setMinimized(false);
      setProposalTitles(null);
      setMapVariant("original");
    }
  }, [open]);

  /* Destinos publicados del CMS — fuente única del modo descubrimiento. */
  const { data: publishedDestinations } = usePublishedDestinations();

  const geo = useVisitorGeolocation();
  const suggestFn = useServerFn(aluxContextualSuggest);
  const lensFn = useServerFn(getAluxTravelerLens);
  const territoryFn = useServerFn(getAluxTerritorialMemory);
  const bindFn = useServerFn(bindAluxSessionToTraveler);

  // A16 · Memoria territorial persistente (por session_key anónimo).
  const [sessionKey, setSessionKey] = useState<string | null>(null);
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const k = window.localStorage.getItem("alux_public_session_key");
      if (k && k.length >= 8) setSessionKey(k);
    } catch {
      /* noop */
    }
  }, [open, pathname]);

  const territoryQuery = useQuery({
    queryKey: ["alux", "territorial-memory", sessionKey],
    queryFn: () => territoryFn({ data: { sessionKey: sessionKey! } }),
    enabled: Boolean(sessionKey) && open,
    staleTime: 60_000,
  });
  const territory = territoryQuery.data;

  // A17 · Vincular la sesión anónima con el viajero autenticado (una vez
  // por combinación user+device). Consolida memoria territorial entre
  // dispositivos y sesiones futuras del mismo viajero.
  useEffect(() => {
    if (!isAuthed || !user?.id || !sessionKey) return;
    const marker = `alux_bound:${user.id}:${sessionKey}`;
    try {
      if (window.localStorage.getItem(marker)) return;
    } catch {
      /* noop */
    }
    void bindFn({ data: { sessionKey } })
      .then((r) => {
        if (r?.bound) {
          try {
            window.localStorage.setItem(marker, "1");
          } catch {
            /* noop */
          }
          void queryClient.invalidateQueries({
            queryKey: ["alux", "territorial-memory", sessionKey],
          });
        }
      })
      .catch(() => undefined);
  }, [isAuthed, user?.id, sessionKey, bindFn, queryClient]);

  // A6 · Lente del viajero (M2 + cupones) — sólo autenticado.
  const lensQuery = useQuery({
    queryKey: ["alux", "traveler-lens", user?.id ?? null],
    queryFn: () => lensFn({ data: {} }),
    enabled: open && isAuthed,
    staleTime: 60_000,
  });
  const lens = lensQuery.data;
  const plan = lens?.plan ?? null;
  const activeCouponBusinessSlugs =
    lens?.active_coupons.map((c) => c.business_slug).filter((s): s is string => Boolean(s)) ?? [];
  const concierge = lens?.concierge ?? null;
  const hasConcierge = Boolean(concierge?.has_concierge);

  // A15 · Refrescar snapshot en cuanto el plan cambie (sin esperar staleTime).
  useEffect(() => {
    if (!isAuthed) return;
    return onPlanChanged(() => {
      void queryClient.invalidateQueries({
        queryKey: ["alux", "traveler-lens", user?.id ?? null],
      });
    });
  }, [isAuthed, queryClient, user?.id]);

  // A14 · Intención de viaje detectada por navegación + señales A11.
  const unusedCouponCount = lens?.active_coupons.length ?? 0;
  const { intent, nudge: rawNudge } = useTravelIntent({ pathname, unusedCouponCount });
  // Evita desajuste de hidratación: el nudge depende de señales sólo disponibles en cliente.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const nudge = hydrated ? rawNudge : null;
  // Pistas contextuales por superficie, dentro del MISMO panel de Alux.
  const contextualStarters = useMemo(() => surfaceStarters(pathname, intent), [pathname, intent]);

  // Al abrir el sheet, descartamos el nudge activo (respeto).
  useEffect(() => {
    if (open && nudge) markNudgeShown(nudge.intent);
  }, [open, nudge]);

  /**
   * G8-R1-E-R1 — Memoria funcional y continuidad anónima.
   * `summary` es el resumen permitido de señales (vacío si el viajero pausó
   * la personalización). `anonymousTrip` aporta la composición declarada
   * antes del registro. Ninguno crea un motor ni un perfil paralelo.
   */
  const { summary: behaviorSummary } = useAluxMemory();
  const { trip: anonymousTrip } = useAnonymousTrip();

  // Invitación a actuar: contrasta lo explorado con lo elegido de verdad.
  const { paused: memoryPaused } = useAluxMemory();
  const [journeyDismissed, setJourneyDismissed] = useState(true);
  useEffect(() => setJourneyDismissed(journeyInviteDismissed()), []);
  const journeyInvite = useMemo(() => {
    if (!hydrated || journeyDismissed) return null;
    const selectedCount = isAuthed
      ? (plan?.item_count ?? plan?.saved_items.length ?? 0)
      : (anonymousTrip?.plannedItems.length ?? 0) + (anonymousTrip?.favorites.length ?? 0);
    return journeyInvitation({
      viewedCount: new Set(behaviorSummary.viewedEntityKeys).size,
      territoryCount: new Set(behaviorSummary.exploredTerritories).size,
      selectedCount,
      isAuthed,
      paused: memoryPaused || !behaviorSummary.enabled,
    });
  }, [hydrated, journeyDismissed, isAuthed, plan, anonymousTrip, behaviorSummary, memoryPaused]);

  /**
   * G8-R1-D-R1 · DEF-R1D-005 — Composición ÚNICA del contexto unificado.
   *
   * Es la sola autoridad de contexto de Alux en superficies públicas
   * (Home, Destino, Listados, Empresa/hotel/restaurante, Producto/
   * experiencia/tour, Evento, Lugar y Landing SEO en preview staff): el
   * dock es el único punto de entrada montado en todas ellas. El contrato
   * anterior (`AluxContext`) permanece como fuente territorial de entrada,
   * nunca como segunda autoridad.
   */
  const unified = useMemo(
    () =>
      buildAluxUnifiedContext({
        context: ctx,
        plan: plan
          ? {
              id: "active",
              start_date: plan.start_date,
              end_date: plan.end_date,
              party_size: plan.party_size,
              item_count: plan.item_count,
            }
          : null,
        savedItemCount: plan?.saved_items.length ?? 0,
        profileHints: lens
          ? {
              homeCountry: lens.hints.home_country ?? null,
              preferredLanguage: lens.hints.preferred_language ?? null,
              travelStyle: lens.hints.travel_style ?? null,
              budgetBand: lens.hints.budget_band ?? null,
              interests: lens.hints.interests ?? [],
            }
          : null,
        hasCompletedProfile: Boolean(lens?.hints.travel_style),
        isAuthenticated: isAuthed,
        hasAnonymousDraft: Boolean(sessionKey) && !isAuthed,
        locationConsent: geo.status === "granted",
        coords: geo.location ?? null,
        // DEF-R1E-006 · Composición del viaje con orden de autoridad:
        // perfil/plan declarado → continuidad anónima → desconocido.
        profilePartySize: plan?.party_size ?? null,
        anonymousTravelerCount: anonymousTrip?.travelerCount ?? null,
        // Studio Standard v1.0 · E3 — intenciones declaradas por la plantilla.
        pathname,
      }),
    [ctx, plan, lens, isAuthed, sessionKey, geo, anonymousTrip, pathname],
  );
  const contextIsSufficient = hasSufficientAluxContext(unified);

  /* Lote 3J.1 · El destino activo de la ruta manda; la selección entregada
     sólo completa el contexto cuando la superficie no declara territorio. */
  const effectiveDestination: AluxContextSlot | undefined =
    ctx.destination ??
    (selection?.destinationSlug
      ? {
          slug: selection.destinationSlug,
          label: selection.destinationLabel ?? selection.destinationSlug,
          href: `/oriente-maya/${selection.destinationSlug}`,
        }
      : undefined);

  const suggestionsQuery = useQuery({
    queryKey: [
      "alux",
      "contextual-suggest",
      effectiveDestination?.slug ?? null,
      selection?.entityRef ?? null,
      ctx.category?.slug ?? null,
      ctx.business?.slug ?? null,
      ctx.product?.slug ?? null,
      isAuthed ? (lens?.generated_at ?? null) : null,
      intent,
      territory?.destination_visit_count ?? 0,
      locale,
    ],
    queryFn: () =>
      suggestFn({
        data: {
          region: ctx.region,
          destination: effectiveDestination,
          category: ctx.category,
          business: ctx.business,
          product: ctx.product,
          limit: 6,
          locale,
          travelerHints: lens
            ? {
                home_country: lens.hints.home_country,
                preferred_language: lens.hints.preferred_language,
                travel_style: lens.hints.travel_style,
                budget_band: lens.hints.budget_band,
                dietary: lens.hints.dietary,
                accessibility: lens.hints.accessibility,
                languages: lens.hints.languages,
                interests: lens.hints.interests,
              }
            : undefined,
          activeCouponBusinessSlugs,
          travelIntent: intent,
          travelerHistory: territory
            ? {
                is_returning: territory.is_returning,
                destination_visit_count: territory.destination_visit_count,
                distinct_destinations: territory.distinct_destinations,
                previous_destinations: territory.visited_destinations
                  .map((v) => v.slug)
                  .filter((s) => s && s !== (ctx.destination?.slug ?? "")),
                top_categories: territory.top_categories.map((c) => c.slug),
              }
            : undefined,
          travelerPlan: plan
            ? {
                start_date: plan.start_date,
                end_date: plan.end_date,
                party_size: plan.party_size,
                days_remaining: plan.days_remaining,
                saved_items: plan.saved_items.slice(0, 12),
                redeemed_business_slugs: plan.redeemed_business_slugs,
                item_count: plan.item_count,
              }
            : undefined,
          conciergeReservedBusinessSlugs: concierge?.reserved_business_slugs,
          conciergeReservedBusinessNames: concierge?.reserved_business_names,
          conciergeLatestProposalSummary: concierge?.latest_proposal_summary ?? undefined,
        },
      }),
    // Contexto insuficiente ⇒ Alux no sugiere (nunca inventa).
    enabled:
      open &&
      contextIsSufficient &&
      ctx.hasContext &&
      Boolean(ctx.destination?.slug) &&
      (!isAuthed || !lensQuery.isLoading),
    staleTime: 60_000,
  });

  /**
   * G8-R1-E · Fase 4 — Priorización explicable y determinista.
   * No reemplaza el catálogo ni al modelo: reordena los candidatos ya
   * devueltos por `aluxContextualSuggest` con la jerarquía aprobada y
   * añade la razón humana cuando aporta información real.
   */
  const personalized = useMemo(() => {
    const remote = suggestionsQuery.data?.suggestions ?? [];
    if (!remote.length) return null;
    const planSlugs = new Set(
      (plan?.saved_items ?? []).map((i) => (i.slug ?? "").toLowerCase()).filter(Boolean),
    );
    const savedCategorySlugs = remote
      .filter((s) => planSlugs.has(s.slug.toLowerCase()))
      .map((s) => s.categorySlug ?? "")
      .filter(Boolean);
    const result = rankAluxCandidates({
      unified,
      limit: remote.length,
      savedCategorySlugs,
      requiredAccessibility: lens?.hints.accessibility ?? [],
      // DEF-R1E-001/004 — señales reales del visitante (vacías si pausó).
      signals: behaviorSummary,
      // R1-E-R3 · distancia real (transitoria) antes del ranking.
      candidates: attachDistance({
        origin: geo.location,
        consentGranted: geo.status === "granted" && Boolean(geo.location),
        getCoords: (c: { coords?: { lat: number; lng: number; source: string } | null }) =>
          c.coords
            ? {
                lat: c.coords.lat,
                lng: c.coords.lng,
                source: c.coords.source as never,
              }
            : null,
        candidates: remote.map((s) => ({
          coords: s.coords ?? null,
          entityId: s.entityId ?? s.source.id,
          entityKind: s.kind,
          slug: s.slug,
          label: s.label,
          canonicalUrl: s.canonicalUrl ?? s.href,
          published: true,
          destinationSlug: unified.territory.destinationSlug,
          categorySlug: s.categorySlug ?? null,
          categoryName: s.categoryName ?? null,
          openState: s.openState,
          alreadyInPlan: planSlugs.has(s.slug.toLowerCase()),
        })),
      }),
    });
    const bySlug = new Map(remote.map((s) => [s.slug, s] as const));
    return {
      result,
      items: result.ranked
        .map((r) => {
          const base = bySlug.get(r.candidate.slug);
          if (!base) return null;
          const extra = r.reasons[0];
          return extra && !base.rationale.includes(extra)
            ? { ...base, rationale: `${base.rationale} ${extra}`.slice(0, 220) }
            : base;
        })
        .filter((v): v is AluxContextualSuggestion => Boolean(v)),
    };
  }, [suggestionsQuery.data, unified, plan, lens, behaviorSummary, geo.location, geo.status]);

  /**
   * DEF-R1E-001/004 — Emisores reales de navegación. Un solo punto: el
   * contexto ya resuelto por el Context Engine. Sin PII, con deduplicación
   * y rate limit en `emitAluxSignal`, escritura server-side por la
   * autoridad existente de `visitor_intel`.
   */
  useEffect(() => {
    const base = {
      isAuthenticated: isAuthed,
      locale,
      surface: "alux_dock",
      route: pathname,
      destinationId: null,
      travelStage: unified.trip.stage,
      recommendationSource: "alux",
      algorithmVersion: ALUX_UNIFIED_CONTEXT_VERSION,
    } as const;
    const emit = (
      kind: "territory_viewed" | "category_explored" | "entity_viewed",
      key?: string | null,
      targetType?: string,
    ) => {
      if (!key) return;
      void emitAluxSignal({ kind, key, context: { ...base, targetType: targetType ?? null } });
    };
    const live = getLatestResolvedContext();
    if (
      live &&
      (live.canonical.split("?")[0] === pathname || pathname === `/producto/${live.current.slug}`)
    ) {
      for (const signal of navigationSignals(live)) {
        emit(signal.kind, signal.key, live.current.kind);
      }
    }
  }, [
    ctx.destination?.slug,
    ctx.category?.slug,
    ctx.business?.slug,
    ctx.product?.slug,
    isAuthed,
    locale,
    pathname,
    unified.trip.stage,
  ]);

  // AT-0: en superficies con CTA sticky comercial cedemos el espacio visual,
  // pero el dock permanece montado para atender a los CTA embebidos
  // ("Planear con Alux") que emiten `openAluxFloating` desde el contenido.

  const chain: AluxContextSlot[] = [
    ctx.destination,
    ctx.category,
    ctx.business,
    ctx.product,
  ].filter((s): s is AluxContextSlot => Boolean(s));

  const current = chain[chain.length - 1];
  const originLabel = ctx.hasContext
    ? ctx.origin === "live"
      ? "Contexto en vivo"
      : "Contexto reciente"
    : "Modo descubrimiento";

  const triggerLabel = ctx.hasContext
    ? (current?.label ?? alux.copy("shortDescriptor"))
    : t("alux_floating");

  return (
    <>
      <div
        data-alux-dock
        data-omxds-chrome="alux-dock"
        data-alux-context-version={ALUX_UNIFIED_CONTEXT_VERSION}
        data-alux-context-sufficient={contextIsSufficient ? "true" : "false"}
        data-alux-entity-kind={unified.entity.entityKind ?? ""}
        data-alux-entity-id={unified.entity.entityId ?? ""}
        data-alux-destination={unified.territory.destinationSlug ?? ""}
        data-alux-zone={unified.territory.zoneSlug ?? ""}
        data-alux-stage={unified.trip.stage}
        data-alux-location-consent={unified.permissions.canUseLocation ? "true" : "false"}
        data-alux-plan-items={String(unified.trip.planItemCount)}
        data-alux-saved-items={String(unified.trip.savedItemCount)}
        data-alux-party-size={unified.trip.partySize == null ? "" : String(unified.trip.partySize)}
        data-alux-reason={unified.reason}
        hidden={webChannelOff || presence.shouldHide || (open && !minimized)}
        className="pointer-events-none fixed right-4 z-40 transition-[bottom] duration-300 md:right-6"
        style={{
          bottom: `calc(env(safe-area-inset-bottom, 0px) + ${1 + presence.bottomOffset / 16}rem)`,
        }}
      >
        {/* Dock compacto persistente: la sesión sigue viva mientras el
            viajero mira el mapa; "Continuar con Alux" reabre el mismo hilo. */}
        {minimized && selection ? (
          <button
            type="button"
            onClick={() => setMinimized(false)}
            className="pointer-events-auto flex min-h-11 max-w-[86vw] items-center gap-2 rounded-full border border-alux/40 bg-card/95 px-3.5 py-2 text-left text-[13px] font-medium text-foreground shadow-lg backdrop-blur-md transition-colors hover:bg-card"
          >
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-alux/15">
              <AluxMark family="avatar" size={20} decorative loading="eager" />
            </span>
            <span className="min-w-0 truncate">
              {alux.name} · Personalizando{selection.title ? ` ${selection.title}` : ""}
            </span>
            <span className="shrink-0 rounded-full bg-alux/10 px-2 py-1 text-[11px] font-semibold text-alux">
              Continuar con {alux.name}
            </span>
          </button>
        ) : null}
        <button
          type="button"
          hidden={minimized && Boolean(selection)}
          onClick={() => setOpen(true)}
          title={`${alux.name} · ${triggerLabel}`}
          className="pointer-events-auto group flex min-h-11 max-w-[80vw] items-center gap-2 rounded-full border border-border bg-card/90 px-3.5 py-2 text-[13px] font-medium text-foreground shadow-lg backdrop-blur-md transition-all hover:bg-card active:scale-[0.98]"
        >
          <span className="relative grid size-6 shrink-0 place-items-center rounded-full bg-alux/15">
            {/* Sistema visual canónico Alux IA (activo gobernado). */}
            <AluxMark family="avatar" size={20} decorative loading="eager" />
            {(nudge || journeyInvite) && !open && (
              <span
                aria-hidden
                className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-alux ring-2 ring-background animate-pulse"
              />
            )}
          </span>

          <span className="hidden sm:inline">{alux.name}</span>
          <span className="hidden text-xs text-muted-foreground sm:inline">
            · {alux.copy("shortDescriptor")}
          </span>
          <span className="ml-1 text-xs text-muted-foreground sm:hidden">{alux.name}</span>
        </button>
        {/* Consolidación Alux: la sugerencia proactiva ya NO se pinta como un
            segundo globo flotante. Vive dentro del mismo panel (nota + pistas)
            y aquí sólo se señala con el punto pulsante del dock. */}
      </div>

      <Sheet
        open={!webChannelOff && open && !minimized}
        onOpenChange={(v) => {
          setMinimized(false);
          setOpen(v);
        }}
      >
        <SheetContent side="right" className="flex w-full max-w-md flex-col gap-6 overflow-y-auto">
          <SheetHeader className="text-left">
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-full bg-alux/15">
                <AluxMark family="avatar" size={28} decorative loading="eager" />
              </span>
              <div>
                <SheetTitle className="text-lg">
                  {alux.name} · {alux.copy("territorialDescriptor")}
                </SheetTitle>
                <SheetDescription className="text-xs text-muted-foreground">
                  {originLabel} · te acompaña mientras exploras el destino.
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          {/* Lote 3J.1 · Selección entregada por la superficie invocante. */}
          {selection && (selection.title || selection.destinationLabel) ? (
            <section
              aria-labelledby="alux-selection"
              className="rounded-2xl border border-alux/25 bg-alux/5 p-4"
            >
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-alux">
                <Sparkles className="size-3.5" aria-hidden />
                <span id="alux-selection">Tu selección</span>
              </div>
              {selection.title ? (
                selection.href ? (
                  <a
                    href={selection.href}
                    className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-foreground hover:underline"
                  >
                    {selection.title}
                    <ArrowRight className="size-3.5" aria-hidden />
                  </a>
                ) : (
                  <p className="mt-2 text-sm font-medium text-foreground">{selection.title}</p>
                )
              ) : null}
              {(selection.destinationLabel ?? selection.destinationSlug) ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <ContextChip
                    slot={{
                      slug: selection.destinationSlug ?? "destino",
                      label: selection.destinationLabel ?? selection.destinationSlug!,
                      ...(selection.destinationSlug
                        ? { href: `/oriente-maya/${selection.destinationSlug}` }
                        : {}),
                    }}
                  />
                  {selection.familySlug ? (
                    <ContextChip
                      slot={{ slug: selection.familySlug, label: selection.familySlug }}
                    />
                  ) : null}
                </div>
              ) : null}
              {/* Sólo resumen turístico: nunca instrucciones internas ni prompts. */}
              {selection.facts && selection.facts.length > 0 ? (
                <p className="mt-2 text-[12px] leading-snug text-muted-foreground">
                  {selection.facts.join(" · ")}
                </p>
              ) : null}
              {/* Ruta original vs propuesta de Alux — sólo cuando ya existe
                  una secuencia propuesta con paradas canónicas. */}
              {proposalTitles && proposalTitles.length > 0 ? (
                <div
                  role="group"
                  aria-label="Qué mostrar en el mapa"
                  className="mt-3 inline-flex rounded-full border border-alux/25 bg-background p-0.5"
                >
                  {(["original", "proposal"] as const).map((variant) => (
                    <button
                      key={variant}
                      type="button"
                      aria-pressed={mapVariant === variant}
                      onClick={() => setMapVariant(variant)}
                      className={
                        mapVariant === variant
                          ? "inline-flex min-h-8 items-center rounded-full bg-alux/15 px-3 text-[11px] font-semibold text-alux"
                          : "inline-flex min-h-8 items-center rounded-full px-3 text-[11px] font-medium text-muted-foreground"
                      }
                    >
                      {variant === "original" ? "Ruta original" : `Tu propuesta con ${alux.name}`}
                    </button>
                  ))}
                </div>
              ) : null}
              {selection.mapAnchor ? (
                <button
                  type="button"
                  onClick={() => {
                    requestAluxMapFocus({
                      ...(selection.entityRef ? { entityRef: selection.entityRef } : {}),
                      anchor: selection.mapAnchor!,
                      variant: mapVariant,
                      ...(mapVariant === "proposal" && proposalTitles
                        ? { sequenceTitles: proposalTitles }
                        : {}),
                    });
                    /* La conversación NO se destruye: el panel se repliega y
                       el viajero puede continuar donde iba. */
                    setMinimized(true);
                  }}
                  className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-full border border-alux/30 bg-background px-3 text-[12px] font-medium text-alux transition-colors hover:bg-alux/10"
                >
                  <MapPin className="size-3.5" aria-hidden />
                  Ver mi ruta en el mapa
                </button>
              ) : null}
              {selection.title ? (
                <button
                  type="button"
                  onClick={() => setShareOpen(true)}
                  className="ml-2 mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-background px-3 text-[12px] font-medium text-foreground transition-colors hover:bg-muted"
                >
                  <Share2 className="size-3.5" aria-hidden />
                  Compartir ruta
                </button>
              ) : null}
            </section>
          ) : null}

          {selection?.title ? (
            <ShareSheet
              open={shareOpen}
              onOpenChange={setShareOpen}
              title={selection.title}
              url={selection.href ?? (typeof window !== "undefined" ? window.location.href : "/")}
              {...(selection.facts && selection.facts.length > 0
                ? { text: selection.facts.join(" · ") }
                : {})}
            />
          ) : null}

          {/* Sugerencia proactiva consolidada: mismo Alux, dentro del panel. */}
          {journeyInvite ? (
            <div className="rounded-2xl border border-alux/25 bg-alux/5 px-3 py-2 text-[12px] text-foreground">
              <p className="font-medium">
                <span className="mr-1 text-alux" aria-hidden>
                  ✨
                </span>
                {journeyInvite.message}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  className="min-h-9 rounded-full bg-alux px-3 text-[12px] font-medium text-alux-foreground"
                  onClick={() => setAutoAsk(journeyInvite.prompt)}
                >
                  {journeyInvite.kind === "ask_what_is_missing"
                    ? "Proponme un recorrido"
                    : "Sí, propónmelo"}
                </button>
                {journeyInvite.inviteSignup ? (
                  <button
                    type="button"
                    className="min-h-9 rounded-full border border-border bg-card px-3 text-[12px] font-medium"
                    onClick={() => {
                      rememberJourneyReturn(
                        typeof window !== "undefined"
                          ? window.location.pathname + window.location.search
                          : "/",
                      );
                      setOpen(false);
                      void navigate({ to: "/auth" });
                    }}
                  >
                    Crear cuenta para guardarlo
                  </button>
                ) : null}
                <button
                  type="button"
                  className="min-h-9 rounded-full px-3 text-[12px] text-muted-foreground"
                  onClick={() => {
                    dismissJourneyInvite();
                    setJourneyDismissed(true);
                  }}
                >
                  Sigo explorando
                </button>
              </div>
            </div>
          ) : nudge ? (
            <p className="rounded-2xl border border-alux/25 bg-alux/5 px-3 py-2 text-[12px] font-medium text-foreground">
              <span className="mr-1 text-alux" aria-hidden>
                ✨
              </span>
              {nudge.message}
            </p>
          ) : null}

          {/* Lote 3K · Conversación IA anclada al catálogo (mismo dock, mismas acciones de Mi Viaje). */}
          <AluxConverseChat
            region={ctx.region}
            destination={effectiveDestination}
            category={ctx.category}
            business={ctx.business}
            product={ctx.product}
            selection={selection}
            operationalContext={[
              selectionTask,
              explorationHumanSummary(explorationFromSignals(behaviorSummary)),
            ]
              .filter(Boolean)
              .join("\n")
              .slice(0, 1400)}
            onReview={() => {
              setOpen(false);
              void navigate({ to: "/cuenta/mi-viaje", search: { vista: "concierge" } });
            }}
            onLeave={() => setOpen(false)}
            {...(autoAsk ? { autoAsk } : {})}
            stage={unified.trip.stage}
            coords={geo.status === "granted" && geo.location ? geo.location : null}
            locale={locale}
            {...(selection?.quickActions && selection.quickActions.length > 0
              ? { starters: selection.quickActions }
              : contextualStarters.length > 0
                ? { starters: contextualStarters }
                : {})}
            onProposal={(titles) => {
              setProposalTitles(titles);
              setMapVariant("proposal");
            }}
          />

          {/* A16 · Retomar donde te quedaste (memoria territorial persistente). */}
          {territory?.is_returning &&
            territory.last_destination_slug &&
            !pathname.includes(`/oriente-maya/${territory.last_destination_slug}`) && (
              <a
                href={`/oriente-maya/${territory.last_destination_slug}`}
                className="inline-flex items-center gap-2 rounded-full border border-alux/30 bg-alux/10 px-3 py-2 text-[12px] font-medium text-alux transition-colors hover:bg-alux/15"
              >
                <Compass className="size-3.5" aria-hidden />
                Retomar donde te quedaste en{" "}
                <span className="capitalize">
                  {territory.last_destination_slug.replace(/-/g, " ")}
                </span>
                <ArrowRight className="size-3.5" aria-hidden />
              </a>
            )}

          {/* A15 · Timeline "Tu viaje" — memoria de lo que el viajero ya decidió. */}
          {isAuthed && plan && (plan.start_date || plan.item_count > 0 || plan.party_size) && (
            <section
              aria-labelledby="alux-plan"
              className="rounded-2xl border border-alux/20 bg-alux/5 p-4"
            >
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-alux">
                <CalendarDays className="size-3.5" aria-hidden />
                <span id="alux-plan">Tu viaje</span>
                <a
                  href="/cuenta/mi-viaje"
                  className="ml-auto text-[10px] font-medium text-alux/80 hover:underline"
                >
                  Editar
                </a>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {typeof plan.days_remaining === "number" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-background/70 px-2.5 py-1 text-[11px] font-medium text-foreground">
                    <Clock className="size-3" aria-hidden />
                    {plan.days_remaining > 0
                      ? `Faltan ${plan.days_remaining} día${plan.days_remaining === 1 ? "" : "s"}`
                      : plan.days_remaining === 0
                        ? "Llegas hoy"
                        : "Viaje en curso"}
                  </span>
                )}
                {plan.start_date && plan.end_date && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-background/70 px-2.5 py-1 text-[11px] text-foreground">
                    {plan.start_date} → {plan.end_date}
                  </span>
                )}
                {plan.party_size && plan.party_size > 1 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-background/70 px-2.5 py-1 text-[11px] text-foreground">
                    <Users className="size-3" aria-hidden />
                    {plan.party_size} personas
                  </span>
                )}
                {plan.item_count > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-background/70 px-2.5 py-1 text-[11px] text-foreground">
                    {plan.item_count} lugar{plan.item_count === 1 ? "" : "es"} guardado
                    {plan.item_count === 1 ? "" : "s"}
                  </span>
                )}
              </div>
              {plan.saved_items.length > 0 && (
                <p className="mt-2 truncate text-[11px] text-muted-foreground">
                  Últimos guardados:{" "}
                  {plan.saved_items
                    .filter((s) => s.title)
                    .slice(0, 3)
                    .map((s) => s.title)
                    .join(" · ")}
                </p>
              )}
              {!plan.start_date && (
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Añade tus fechas en Mi Viaje para que te encadene recomendaciones día a día.
                </p>
              )}
            </section>
          )}

          {/* CV2.4 · Bridge Concierge → Alux · Tu concierge trabaja en esto */}
          {isAuthed && hasConcierge && concierge && (
            <section
              aria-labelledby="alux-concierge"
              className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4"
            >
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-400">
                <Headset className="size-3.5" aria-hidden />
                <span id="alux-concierge">{alux.copy("humanConciergeTitle")}</span>
                <a
                  href="/cuenta/mi-viaje"
                  className="ml-auto text-[10px] font-medium hover:underline"
                >
                  Ver caso
                </a>
              </div>
              {concierge.reserved_business_names.length > 0 && (
                <>
                  <p className="mt-2 text-[12px] text-foreground">Ya está trabajando con:</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {concierge.reserved_business_names.slice(0, 6).map((name) => (
                      <span
                        key={name}
                        className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-background/70 px-2 py-0.5 text-[11px] font-medium text-foreground"
                      >
                        <Headset className="size-2.5 text-amber-600" aria-hidden />
                        {name}
                      </span>
                    ))}
                  </div>
                </>
              )}
              {concierge.shared_notes.length > 0 && (
                <ul className="mt-3 space-y-1.5">
                  {concierge.shared_notes.slice(0, 2).map((n, i) => (
                    <li
                      key={i}
                      className="rounded-lg border border-amber-500/20 bg-background/60 px-2.5 py-1.5 text-[11px] text-foreground"
                    >
                      <span className="mr-1 text-amber-600">Nota:</span>
                      {n.body}
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-[11px] text-muted-foreground">
                {concierge.active_proposals_count > 0
                  ? alux.copy("conciergeProposalReadyBody")
                  : alux.copy("conciergeWaitingBody")}
              </p>
            </section>
          )}

          {/* Ubicación viva (A5) — opt-in contextual, no intrusivo. */}
          <section
            aria-labelledby="alux-geo"
            className="rounded-2xl border border-border bg-card/60 p-4"
          >
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              <MapPin className="size-3.5" aria-hidden />
              <span id="alux-geo">{alux.copy("nearbySectionTitle")}</span>
            </div>
            {geo.status === "granted" && geo.location ? (
              <p className="mt-2 text-sm text-foreground">
                Compartiste tu ubicación. Puedo calcular distancias reales a hoteles, restaurantes y
                experiencias de {alux.copy("territorialDescriptor")}.
              </p>
            ) : (
              <>
                <p className="mt-2 text-sm text-foreground">{alux.copy("locationBody")}</p>
                <button
                  type="button"
                  onClick={geo.request}
                  disabled={geo.status === "prompting"}
                  className="mt-3 inline-flex items-center gap-1 rounded-full border border-alux/40 bg-background px-3 py-1.5 text-xs font-medium text-alux transition-colors hover:bg-alux/10 disabled:opacity-60"
                >
                  <MapPin className="size-3.5" aria-hidden />
                  {geo.status === "prompting"
                    ? alux.copy("requestingLocation")
                    : geo.status === "denied"
                      ? alux.copy("locationDenied")
                      : geo.status === "unavailable"
                        ? alux.copy("locationUnavailable")
                        : alux.copy("shareLocation")}
                </button>
              </>
            )}
          </section>

          {ctx.hasContext ? (
            <>
              {/* ¿Dónde estoy? */}
              <section aria-labelledby="alux-where">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  <MapPin className="size-3.5" aria-hidden />
                  <span id="alux-where">{alux.copy("locationTitle")}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {chain.map((slot) => (
                    <ContextChip key={`${slot.slug}-${slot.label}`} slot={slot} />
                  ))}
                </div>
              </section>

              {/* ¿Qué estoy explorando? + ¿Por qué? */}
              <section
                aria-labelledby="alux-what"
                className="rounded-2xl border border-border bg-card/60 p-4"
              >
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  <Compass className="size-3.5" aria-hidden />
                  <span id="alux-what">{alux.copy("contextTitle")}</span>
                </div>
                <p className="mt-2 text-sm text-foreground">{ctx.reason}</p>
                {current?.href && (
                  <a
                    href={current.href}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-alux hover:underline"
                  >
                    Ver {current.label}
                    <ArrowRight className="size-3.5" aria-hidden />
                  </a>
                )}
              </section>
            </>
          ) : (
            /* Modo descubrimiento (sin contexto territorial) — AT-0.1 */
            <section
              aria-labelledby="alux-discover"
              className="rounded-2xl border border-border bg-card/60 p-4"
            >
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                <Compass className="size-3.5" aria-hidden />
                <span id="alux-discover">{alux.copy("discoveryTitle")}</span>
              </div>
              <p className="mt-2 text-sm text-foreground">{alux.copy("discoveryBody")}</p>
              {/* Lote 3J.1 · Destinos publicados del CMS (sin lista fija). */}
              {(publishedDestinations ?? []).length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(publishedDestinations ?? []).slice(0, 8).map((destination) => (
                    <ContextChip
                      key={destination.slug}
                      slot={{
                        slug: destination.slug,
                        label: destination.name,
                        href: `/oriente-maya/${destination.slug}`,
                      }}
                    />
                  ))}
                </div>
              ) : null}
            </section>
          )}

          {/* ¿Qué hay cerca / qué me recomiendas después? */}
          <section aria-labelledby="alux-next">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              <Sparkles className="size-3.5" aria-hidden />
              <span id="alux-next">{alux.copy("exploreNearbyTitle")}</span>
              {suggestionsQuery.data?.rationaleSource === "ai" && (
                <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-alux/10 px-2 py-0.5 text-[10px] font-medium text-alux">
                  <Sparkles className="size-3" aria-hidden />
                  Alux
                </span>
              )}
            </div>
            {(suggestionsQuery.data?.aiStatus === "rate_limited" ||
              suggestionsQuery.data?.aiStatus === "credits_exhausted") && (
              <p className="mt-2 rounded-lg border border-border/60 bg-muted/40 px-2.5 py-1.5 text-[11px] text-muted-foreground">
                {suggestionsQuery.data.aiStatus === "credits_exhausted"
                  ? "Alux está en pausa breve por cuota. Te mostramos sugerencias del catálogo mientras vuelve."
                  : "Alux está saturado en este momento. Te mostramos sugerencias del catálogo mientras se libera."}
              </p>
            )}
            {(() => {
              const remote = personalized?.items ?? suggestionsQuery.data?.suggestions ?? [];
              const items: AluxContextualSuggestion[] =
                remote.length > 0
                  ? [...remote]
                  : ctx.related.slice(0, 6).map((slot) => ({
                      kind: "business" as const,
                      slug: slot.slug,
                      label: slot.label,
                      href: slot.href ?? "#",
                      rationale: `Relacionado con ${ctx.destination?.label ?? "tu recorrido"}.`,
                      source: { table: "context-engine", id: slot.slug },
                    }));
              if (suggestionsQuery.isLoading && items.length === 0) {
                return (
                  <ul className="mt-2 grid gap-2" aria-label="Cargando sugerencias">
                    {[0, 1, 2].map((i) => (
                      <li
                        key={i}
                        className="h-14 animate-pulse rounded-xl border border-border bg-card/40"
                      />
                    ))}
                  </ul>
                );
              }
              if (items.length === 0) {
                return (
                  <p className="mt-2 text-sm text-muted-foreground">
                    {suggestionsQuery.data?.reason ??
                      `Sigue explorando ${ctx.destination?.label ?? alux.copy("territorialDescriptor")} y ${alux.name} te sugerirá qué visitar a continuación.`}
                  </p>
                );
              }
              // Agrupar por categoría publicada para volver navegable el bloque.
              const groups = new Map<
                string,
                { label: string; items: AluxContextualSuggestion[] }
              >();
              for (const it of items) {
                const key = it.categorySlug ?? "otras";
                const label = it.categoryName ?? "Otras opciones";
                if (!groups.has(key)) groups.set(key, { label, items: [] });
                groups.get(key)!.items.push(it);
              }
              const grouped = Array.from(groups.values());
              const showGroupHeaders = grouped.length > 1;
              return (
                <div className="mt-2 grid gap-4">
                  {grouped.map((g) => (
                    <div key={g.label}>
                      {showGroupHeaders && (
                        <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">
                          {g.label}
                        </p>
                      )}
                      <ul className="grid gap-2">
                        {g.items.map((item) => (
                          <li key={`${item.source.table}-${item.source.id}`}>
                            <div className="rounded-xl border border-border bg-card/60 px-3 py-2.5 text-sm text-foreground">
                              <a
                                href={item.href}
                                onClick={() => {
                                  logAluxPublicSignal({
                                    action: "view_business",
                                    label: item.label,
                                    slug: item.source.id,
                                  });
                                  // DEF-R1E-001 · recomendación aceptada.
                                  void emitAluxSignal({
                                    kind: "suggestion_accepted",
                                    key: item.slug,
                                    context: {
                                      isAuthenticated: isAuthed,
                                      locale,
                                      surface: "alux_dock",
                                      route: pathname,
                                      destinationId: null,
                                      travelStage: unified.trip.stage,
                                      targetType: item.kind,
                                      recommendationSource: "alux",
                                      algorithmVersion: ALUX_UNIFIED_CONTEXT_VERSION,
                                    },
                                  });
                                }}
                                className="group flex items-start justify-between gap-3"
                              >
                                <span className="min-w-0">
                                  <span className="flex items-center gap-1.5">
                                    <span className="block truncate font-medium">{item.label}</span>
                                    {item.hasActiveCoupon && (
                                      <span className="inline-flex items-center gap-0.5 rounded-full bg-alux/15 px-1.5 py-0.5 text-[10px] font-medium text-alux">
                                        <Ticket className="size-2.5" aria-hidden />
                                        Cupón tuyo
                                      </span>
                                    )}
                                    {!item.hasActiveCoupon && item.activePromotionSlug && (
                                      <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-400">
                                        <Tag className="size-2.5" aria-hidden />
                                        Promo
                                      </span>
                                    )}
                                    {item.openState === "open" && (
                                      <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                                        <Clock className="size-2.5" aria-hidden />
                                        Abierto
                                      </span>
                                    )}
                                    {item.openState === "closed" && (
                                      <span className="inline-flex items-center gap-0.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                        <Clock className="size-2.5" aria-hidden />
                                        Cerrado
                                      </span>
                                    )}
                                  </span>
                                  <span className="mt-0.5 block text-[11px] text-muted-foreground">
                                    {item.rationale}
                                  </span>
                                  {item.openLabel && (
                                    <span className="mt-0.5 block text-[10px] text-muted-foreground/80">
                                      {item.openLabel}
                                    </span>
                                  )}
                                </span>
                                <ArrowRight
                                  className="mt-1 size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                                  aria-hidden
                                />
                              </a>
                              {item.ctas && item.ctas.length > 1 && (
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                  {item.ctas
                                    .filter((c) => c.kind !== "view")
                                    .map((cta) => (
                                      <a
                                        key={`${cta.kind}-${cta.href}`}
                                        href={cta.href}
                                        target={cta.kind === "directions" ? "_blank" : undefined}
                                        rel={
                                          cta.kind === "directions"
                                            ? "noopener noreferrer"
                                            : undefined
                                        }
                                        onClick={() => {
                                          const map: Record<string, AluxPublicSignalAction | null> =
                                            {
                                              directions: "request_directions",
                                              promotion: "view_promotion",
                                              coupon: "save_coupon",
                                            };
                                          const action = map[cta.kind] ?? null;
                                          if (action) {
                                            logAluxPublicSignal({
                                              action,
                                              label: item.label,
                                              slug: item.source.id,
                                            });
                                          }
                                        }}
                                        className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-[10px] font-medium text-foreground transition-colors hover:bg-muted"
                                      >
                                        {cta.kind === "directions" && (
                                          <Navigation className="size-2.5" aria-hidden />
                                        )}
                                        {cta.kind === "promotion" && (
                                          <Tag className="size-2.5" aria-hidden />
                                        )}
                                        {cta.kind === "coupon" && (
                                          <Ticket className="size-2.5" aria-hidden />
                                        )}
                                        {cta.label}
                                      </a>
                                    ))}
                                </div>
                              )}
                              {/* G8-R1-D3 · Guardar y Agregar a Mi Viaje son
                                  acciones DISTINTAS. Alux sólo propone: nada
                                  entra al viaje sin confirmación del viajero. */}
                              {item.entityId && (item.favoriteKind || item.planKind) && (
                                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                  {item.favoriteKind && (
                                    <FavoriteButton
                                      entityKind={item.favoriteKind}
                                      entityId={item.entityId}
                                      entityTitle={item.label}
                                      entitySlug={item.slug}
                                      className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-[10px] font-medium text-foreground transition-colors hover:bg-muted"
                                    />
                                  )}
                                  {item.planKind && (
                                    <AddToTravelPlanButton
                                      kind={item.planKind}
                                      targetId={item.entityId}
                                      title={item.label}
                                      slug={item.slug}
                                      subtitle={item.categoryName ?? null}
                                      variant="compact"
                                    />
                                  )}
                                </div>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              );
            })()}
            <p className="mt-3 text-[11px] text-muted-foreground">
              {alux.copy("catalogGrounding")}
            </p>
          </section>

          {/* A6 · Cupones activos del viajero (autenticado) */}
          {isAuthed && lens && lens.active_coupons.length > 0 && (
            <section
              aria-labelledby="alux-coupons"
              className="rounded-2xl border border-alux/20 bg-alux/5 p-4"
            >
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-alux">
                <Ticket className="size-3.5" aria-hidden />
                <span id="alux-coupons">{alux.copy("activeCouponsTitle")}</span>
              </div>
              <ul className="mt-2 grid gap-1.5">
                {lens.active_coupons.slice(0, 4).map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="min-w-0 truncate text-foreground">
                      {c.title}
                      {c.discount_percent != null && (
                        <span className="ml-1 text-xs text-alux">−{c.discount_percent}%</span>
                      )}
                    </span>
                    <a
                      href="/cuenta/cupones"
                      className="shrink-0 text-[11px] font-medium text-alux hover:underline"
                    >
                      Canjear
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* A6 · Promociones activas del destino */}
          {suggestionsQuery.data?.activePromotions &&
            suggestionsQuery.data.activePromotions.length > 0 && (
              <section
                aria-labelledby="alux-promos"
                className="rounded-2xl border border-border bg-card/60 p-4"
              >
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  <Tag className="size-3.5" aria-hidden />
                  <span id="alux-promos">
                    {alux.copy("promotionsTitle", {
                      destination: ctx.destination?.label ?? "el destino",
                    })}
                  </span>
                </div>
                <ul className="mt-2 grid gap-1.5">
                  {suggestionsQuery.data.activePromotions.slice(0, 4).map((p) => (
                    <li key={p.slug} className="flex items-center justify-between gap-2 text-sm">
                      <span className="min-w-0 truncate">
                        <span className="text-foreground">{p.title}</span>
                        {p.businessName && (
                          <span className="ml-1 text-[11px] text-muted-foreground">
                            · {p.businessName}
                          </span>
                        )}
                      </span>
                      <a
                        href={p.href}
                        className="shrink-0 text-[11px] font-medium text-alux hover:underline"
                      >
                        Ver
                      </a>
                    </li>
                  ))}
                </ul>
                {!isAuthed && (
                  <p className="mt-2 text-[11px] text-muted-foreground">
                    Crea tu cuenta para reclamar cupones digitales en{" "}
                    <a href="/promociones" className="text-alux hover:underline">
                      /promociones
                    </a>
                    .
                  </p>
                )}
              </section>
            )}

          {/* Invitación a completar y publicar perfil — para asesoría más precisa */}
          <section
            aria-labelledby="alux-profile"
            className="rounded-2xl border border-alux/20 bg-alux/5 p-4"
          >
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-alux">
              <Sparkles className="size-3.5" aria-hidden />
              <span id="alux-profile">{alux.copy("profileAccuracyTitle")}</span>
            </div>
            <p className="mt-2 text-sm text-foreground">{alux.copy("profileAccuracyBody")}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a
                href="/cuenta/perfil-publico"
                className="inline-flex items-center gap-1 rounded-full bg-alux px-3 py-1.5 text-xs font-medium text-alux-foreground transition-colors hover:bg-alux/90"
              >
                {alux.copy("completePublicProfile")}
                <ArrowRight className="size-3.5" aria-hidden />
              </a>
            </div>
          </section>
        </SheetContent>
      </Sheet>
    </>
  );
}
