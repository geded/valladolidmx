/**
 * Navigation Session Context — Persistencia territorial (Sub-ola N3).
 *
 * Guarda la última cadena territorial resuelta por el Context Engine
 * (region → destination → category → business → product) en
 * `sessionStorage` para habilitar continuidad de navegación al abrir
 * deep-links, refrescar el navegador o navegar con back/forward.
 *
 * Reglas del Navigation Blueprint v1.0:
 *  · Sólo lectura/escritura de metadatos ya derivados por el Context
 *    Engine. No compone rutas ni ejecuta side-effects fuera de storage.
 *  · SSR-safe: todos los accesos a `window`/`sessionStorage` guardados.
 *  · Sin dependencia de rutas específicas — trabaja sobre nodos
 *    canónicos (`ContextNode`).
 *  · TTL de 30 minutos, alineado con la duración típica de una
 *    sesión de descubrimiento; expirado se limpia perezosamente.
 *  · Cero impacto SEO: los datos jamás influyen en `canonical`,
 *    `og:*` ni en el HTML server-rendered.
 */
import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { destinationFromLocation } from "./category-context";
import type { ContextNode, ResolvedContext } from "@/lib/context-engine";
import type { SwitchFromRef } from "./destination-switch.functions";

const STORAGE_KEY = "vll:nav:session:v1";
const TTL_MS = 30 * 60_000;
const SCHEMA_VERSION = 1;
const AUTH_RETURN_KEY = "vmx.auth.next";
const PLANNER_ORIGIN_KEY = "vll:nav:planner-origin:v1";
const SWITCH_ORIGINS_KEY = "vll:nav:switch-origins:v1";

export interface DestinationSwitchReminder {
  from: SwitchFromRef;
  label: string;
}

/** Most recent entity left in another territory, not a fallback landing. */
export function readDestinationSwitchReminder(
  destination: string,
): DestinationSwitchReminder | null {
  if (!hasWindow()) return null;
  try {
    const entries = JSON.parse(sessionStorage.getItem(SWITCH_ORIGINS_KEY) ?? "{}") as Record<
      string,
      { at: number; label?: string }
    >;
    for (const [slug, entry] of Object.entries(entries).sort(([, a], [, b]) => b.at - a.at)) {
      if (slug === destination) continue;
      const from = readDestinationSwitchOrigin(slug);
      if (from && (from.product || from.business) && typeof entry.label === "string") {
        return { from, label: entry.label.slice(0, 160) };
      }
    }
    return null;
  } catch {
    return null;
  }
}

/** Departure references only; the public resolver revalidates every return. */
export function readDestinationSwitchOrigin(destination: string): SwitchFromRef | null {
  if (!hasWindow()) return null;
  try {
    const entries = JSON.parse(sessionStorage.getItem(SWITCH_ORIGINS_KEY) ?? "{}") as Record<
      string,
      { at?: unknown; from?: SwitchFromRef }
    >;
    const entry = entries[destination];
    if (
      !entry ||
      typeof entry.at !== "number" ||
      entry.at > Date.now() ||
      Date.now() - entry.at > TTL_MS ||
      entry.from?.destination !== destination
    )
      return null;
    const from = entry.from;
    if (
      [from.destination, from.category, from.business, from.product].some(
        (slug) =>
          slug != null && (typeof slug !== "string" || !/^[a-z0-9][a-z0-9-]{0,199}$/.test(slug)),
      )
    )
      return null;
    return from;
  } catch {
    return null;
  }
}

export function rememberDestinationSwitchOrigin(from: SwitchFromRef, label?: string): void {
  if (!hasWindow() || !from.destination) return;
  try {
    const entries = JSON.parse(sessionStorage.getItem(SWITCH_ORIGINS_KEY) ?? "{}") as Record<
      string,
      { at: number; from: SwitchFromRef; label?: string }
    >;
    const fresh = Object.entries(entries).filter(
      ([, entry]) => entry && typeof entry.at === "number" && Date.now() - entry.at <= TTL_MS,
    );
    const kept = Object.fromEntries(fresh.slice(-19));
    kept[from.destination] = {
      at: Date.now(),
      from,
      ...(label ? { label: label.slice(0, 160) } : {}),
    };
    sessionStorage.setItem(SWITCH_ORIGINS_KEY, JSON.stringify(kept));
  } catch {
    // Blocked storage never prevents switching destinations.
  }
}

export interface PlannerOrigin {
  path: string;
  label: string;
  scrollY: number;
}

export function isSafePlannerOrigin(path: string): boolean {
  if (
    !isSafeAuthReturnPath(path) ||
    /[\\\s]/u.test(path) ||
    [...path].some((char) => char.charCodeAt(0) < 32)
  )
    return false;
  try {
    const url = new URL(path, "https://local.invalid");
    return (
      url.origin === "https://local.invalid" &&
      !/^\/(?:cuenta|cms|portal|concierge|taxista|arma-tu-viaje|alux)(?:\/|$)/.test(url.pathname)
    );
  } catch {
    return false;
  }
}

export function rememberPlannerOrigin(origin: PlannerOrigin): void {
  if (!hasWindow() || !isSafePlannerOrigin(origin.path)) return;
  try {
    sessionStorage.setItem(PLANNER_ORIGIN_KEY, JSON.stringify({ ...origin, at: Date.now() }));
  } catch {
    /* Navigation still works without storage. */
  }
}

export function readPlannerOrigin(): PlannerOrigin | null {
  if (!hasWindow()) return null;
  try {
    const raw = JSON.parse(sessionStorage.getItem(PLANNER_ORIGIN_KEY) ?? "null") as Record<
      string,
      unknown
    > | null;
    if (
      !raw ||
      typeof raw["at"] !== "number" ||
      Date.now() - raw["at"] > TTL_MS ||
      typeof raw["path"] !== "string" ||
      !isSafePlannerOrigin(raw["path"])
    )
      return null;
    return {
      path: raw["path"],
      label: typeof raw["label"] === "string" ? raw["label"].slice(0, 160) : "la ficha",
      scrollY:
        typeof raw["scrollY"] === "number" && Number.isFinite(raw["scrollY"])
          ? Math.max(0, raw["scrollY"])
          : 0,
    };
  } catch {
    return null;
  }
}

export function usePlannerOrigin(): PlannerOrigin | null {
  const [origin, setOrigin] = useState<PlannerOrigin | null>(null);
  useEffect(() => {
    setOrigin(readPlannerOrigin());
  }, []);
  return origin;
}

/** Slot territorial mínimo persistido. */
export interface NavigationSessionSlot {
  readonly slug: string;
  readonly label: string;
  readonly href?: string;
}

/** Snapshot territorial persistido en sessionStorage. */
export interface NavigationSessionSnapshot {
  readonly v: typeof SCHEMA_VERSION;
  readonly at: number;
  readonly canonical: string;
  readonly region?: NavigationSessionSlot;
  readonly destination?: NavigationSessionSlot;
  readonly category?: NavigationSessionSlot;
  readonly business?: NavigationSessionSlot;
  readonly product?: NavigationSessionSlot;
}

function hasWindow(): boolean {
  return typeof window !== "undefined" && typeof sessionStorage !== "undefined";
}

/**
 * Valida destinos internos usados al volver de autenticación. Nunca acepta
 * URLs externas, endpoints ni la propia pantalla de acceso.
 */
export function isSafeAuthReturnPath(path: string | null | undefined): path is string {
  if (!path || !path.startsWith("/") || path.startsWith("//")) return false;
  return !/^\/(?:auth|~oauth|api)(?:\/|$|\?)/.test(path);
}

const AUTH_RETURN_LABEL_KEY = "vmx.auth.next.label";
/** Copia en el dispositivo: sobrevive a confirmar el correo en otra pestaña. */
const AUTH_RETURN_DEVICE_KEY = "vmx.auth.next.device";
const AUTH_RETURN_DEVICE_TTL_MS = 2 * 60 * 60_000;

function hasLocal(): boolean {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

/** Quita el ancla (#menu) para comparar o describir la ruta. */
export function authReturnPathname(path: string): string {
  return path.split("#")[0]?.split("?")[0]?.replace(/\/+$/, "") || "/";
}

/**
 * Registra la superficie que invocó el acceso para volver tras autenticar.
 * `label` es el nombre visible («Copalli Café») para «Volver a …».
 */
export function rememberAuthReturnPath(path: string, label?: string): void {
  if (!hasWindow() || !isSafeAuthReturnPath(path)) return;
  const cleanLabel = label?.trim().slice(0, 80) || null;
  try {
    const previous = sessionStorage.getItem(AUTH_RETURN_KEY);
    sessionStorage.setItem(AUTH_RETURN_KEY, path);
    if (cleanLabel) sessionStorage.setItem(AUTH_RETURN_LABEL_KEY, cleanLabel);
    else if (previous !== path) sessionStorage.removeItem(AUTH_RETURN_LABEL_KEY);
  } catch {
    // storage bloqueado → silencioso
  }
  if (!hasLocal()) return;
  try {
    const keepLabel =
      cleanLabel ??
      (readDeviceReturn()?.path === path ? (readDeviceReturn()?.label ?? null) : null);
    localStorage.setItem(
      AUTH_RETURN_DEVICE_KEY,
      JSON.stringify({ path, label: keepLabel, at: Date.now() }),
    );
  } catch {
    // storage bloqueado → silencioso
  }
}

function readDeviceReturn(): { path: string; label: string | null } | null {
  if (!hasLocal()) return null;
  try {
    const raw = localStorage.getItem(AUTH_RETURN_DEVICE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { path?: unknown; label?: unknown; at?: unknown };
    if (typeof parsed.at !== "number" || Date.now() - parsed.at > AUTH_RETURN_DEVICE_TTL_MS) {
      localStorage.removeItem(AUTH_RETURN_DEVICE_KEY);
      return null;
    }
    if (typeof parsed.path !== "string" || !isSafeAuthReturnPath(parsed.path)) return null;
    return { path: parsed.path, label: typeof parsed.label === "string" ? parsed.label : null };
  } catch {
    return null;
  }
}

/** Consulta el retorno sin consumirlo; permite mostrar una salida en /auth. */
export function readAuthReturnPath(): string | null {
  if (!hasWindow()) return null;
  try {
    const path = sessionStorage.getItem(AUTH_RETURN_KEY);
    if (isSafeAuthReturnPath(path)) return path;
  } catch {
    // storage bloqueado → se intenta la copia del dispositivo
  }
  return readDeviceReturn()?.path ?? null;
}

/** Nombre visible del retorno guardado («Copalli Café»), si se conoce. */
export function readAuthReturnLabel(): string | null {
  if (!hasWindow()) return null;
  try {
    const path = sessionStorage.getItem(AUTH_RETURN_KEY);
    if (isSafeAuthReturnPath(path)) return sessionStorage.getItem(AUTH_RETURN_LABEL_KEY);
  } catch {
    // storage bloqueado
  }
  return readDeviceReturn()?.label ?? null;
}

/** Consume el retorno únicamente cuando la sesión ya fue autenticada. */
export function consumeAuthReturnPath(): string | null {
  const path = readAuthReturnPath();
  if (!hasWindow()) return path;
  try {
    sessionStorage.removeItem(AUTH_RETURN_KEY);
    sessionStorage.removeItem(AUTH_RETURN_LABEL_KEY);
  } catch {
    // storage bloqueado → silencioso
  }
  try {
    if (hasLocal()) localStorage.removeItem(AUTH_RETURN_DEVICE_KEY);
  } catch {
    // storage bloqueado → silencioso
  }
  return path;
}

/* ───────────── Origen de la confirmación (volver a la empresa) ───────────── */

const CHECKOUT_ORIGIN_KEY = "vmx.checkout.origins.v1";
const CHECKOUT_ORIGIN_TTL_MS = 7 * 24 * 60 * 60_000;
const CHECKOUT_ORIGIN_MAX = 12;

export interface CheckoutOrigin {
  readonly path: string;
  readonly label: string;
  /** Llave del pedido guardado en el dispositivo; se borra al quedar pagado. */
  readonly cartKey?: string;
}

type StoredOrigins = Record<string, CheckoutOrigin & { at: number }>;

function readOrigins(): StoredOrigins {
  if (!hasLocal()) return {};
  try {
    const parsed = JSON.parse(localStorage.getItem(CHECKOUT_ORIGIN_KEY) ?? "{}") as StoredOrigins;
    const now = Date.now();
    return Object.fromEntries(
      Object.entries(parsed).filter(
        ([, o]) =>
          o &&
          typeof o.at === "number" &&
          now - o.at <= CHECKOUT_ORIGIN_TTL_MS &&
          isSafeAuthReturnPath(o.path),
      ),
    );
  } catch {
    return {};
  }
}

/** La página desde la que se abrió la confirmación de un pedido o reserva. */
export function rememberCheckoutOrigin(orderId: string, origin: CheckoutOrigin): void {
  if (!hasLocal() || !isSafeAuthReturnPath(origin.path)) return;
  try {
    const all = readOrigins();
    all[orderId] = { ...origin, label: origin.label.slice(0, 80), at: Date.now() };
    const kept = Object.entries(all)
      .sort(([, a], [, b]) => b.at - a.at)
      .slice(0, CHECKOUT_ORIGIN_MAX);
    localStorage.setItem(CHECKOUT_ORIGIN_KEY, JSON.stringify(Object.fromEntries(kept)));
  } catch {
    // storage bloqueado → silencioso
  }
}

export function readCheckoutOrigin(orderId: string): CheckoutOrigin | null {
  const o = readOrigins()[orderId];
  return o ? { path: o.path, label: o.label, ...(o.cartKey ? { cartKey: o.cartKey } : {}) } : null;
}

/** Pedido pagado o confirmado: el carrito guardado de esa empresa ya no hace falta. */
export function settleCheckoutOrigin(orderId: string): void {
  const origin = readCheckoutOrigin(orderId);
  if (!origin?.cartKey || !hasLocal()) return;
  try {
    localStorage.removeItem(origin.cartKey);
  } catch {
    // storage bloqueado → silencioso
  }
}

/** Nombre visible de la página actual, tomado del título («Casa Tía Micha · …»). */
export function currentPageLabel(): string | null {
  if (typeof document === "undefined") return null;
  const first = document.title.split(/\s[·|—–-]\s/)[0]?.trim();
  return first ? first.slice(0, 80) : null;
}

/** Ruta actual completa (con búsqueda y ancla) para volver a ella. */
export function currentReturnPath(hash?: string): string {
  if (typeof window === "undefined") return "/";
  return `${window.location.pathname}${window.location.search}${hash ?? ""}`;
}

function toSlot(node: ContextNode | undefined): NavigationSessionSlot | undefined {
  if (!node || !node.slug) return undefined;
  return { slug: node.slug, label: node.label, href: node.href };
}

/**
 * Deriva un snapshot territorial a partir del contexto resuelto.
 * Devuelve `null` si no hay ancla territorial (evita persistir Home,
 * Blog, Contacto, etc. y contaminar el store con contexto vacío).
 */
export function snapshotFromContext(ctx: ResolvedContext): NavigationSessionSnapshot | null {
  const destinationNode =
    ctx.destination ?? (ctx.current.kind === "destination" ? ctx.current : undefined);
  if (!destinationNode || !destinationNode.slug) return null;

  const categoryNode = ctx.category ?? (ctx.current.kind === "category" ? ctx.current : undefined);
  const businessNode =
    ctx.ancestors.find((n) => n.kind === "business") ??
    (ctx.current.kind === "business" ? ctx.current : undefined);
  const productNode = ctx.current.kind === "product" ? ctx.current : undefined;

  return {
    v: SCHEMA_VERSION,
    at: Date.now(),
    canonical: ctx.canonical,
    region: toSlot(ctx.region),
    destination: toSlot(destinationNode),
    category: toSlot(categoryNode),
    business: toSlot(businessNode),
    product: toSlot(productNode),
  };
}

function isFresh(snapshot: NavigationSessionSnapshot): boolean {
  if (typeof snapshot.at !== "number") return false;
  return Date.now() - snapshot.at <= TTL_MS;
}

/** Lee el snapshot vigente; expirados se descartan y limpian. */
export function readNavigationSession(): NavigationSessionSnapshot | null {
  if (!hasWindow()) return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as NavigationSessionSnapshot;
    if (!parsed || parsed.v !== SCHEMA_VERSION) {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    if (!isFresh(parsed)) {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/** Escribe el snapshot, evitando writes redundantes. */
export function writeNavigationSession(snapshot: NavigationSessionSnapshot): void {
  if (!hasWindow()) return;
  try {
    const current = sessionStorage.getItem(STORAGE_KEY);
    const next = JSON.stringify(snapshot);
    if (current === next) return;
    sessionStorage.setItem(STORAGE_KEY, next);
    // storage event no dispara en la pestaña actual — notificamos
    // vía CustomEvent para permitir sincronización intra-pestaña.
    window.dispatchEvent(new CustomEvent("vll:nav:session", { detail: snapshot }));
  } catch {
    // storage lleno / bloqueado → silencioso
  }
}

/**
 * Continuidad de ubicación en app instalada (PWA).
 *
 * iOS/Android relanzan la app instalada en `start_url` ("/") cuando el
 * sistema descarta el proceso (teléfono trabado, reinicio, cambio de
 * ajustes). Para no perder la ubicación del explorador guardamos la
 * última ruta pública visitada en `localStorage` (sobrevive al
 * relanzamiento, a diferencia de `sessionStorage`) y la restauramos
 * únicamente en ese arranque en frío.
 *
 * No afecta SSR, SEO ni la navegación normal del navegador.
 */
const LAST_ROUTE_KEY = "vll:nav:last-route:v1";

/** Rutas privadas/operativas que nunca se restauran automáticamente. */
const NON_RESTORABLE =
  /^\/(?:~oauth|api|auth|cms|portal|admin|cuenta|concierge|empresa|offline)(?:\/|$)/;

export function isRestorablePath(path: string): boolean {
  if (!path.startsWith("/")) return false;
  if (path === "/") return false;
  return !NON_RESTORABLE.test(path);
}

export function writeLastRoute(path: string): void {
  if (typeof window === "undefined" || typeof localStorage === "undefined") return;
  if (!isRestorablePath(path)) return;
  try {
    localStorage.setItem(LAST_ROUTE_KEY, JSON.stringify({ path, at: Date.now() }));
  } catch {
    // storage lleno / bloqueado → silencioso
  }
}

export function readLastRoute(): string | null {
  if (typeof window === "undefined" || typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(LAST_ROUTE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { path?: string; at?: number };
    if (!parsed?.path || typeof parsed.at !== "number") return null;
    if (Date.now() - parsed.at > TTL_MS) {
      localStorage.removeItem(LAST_ROUTE_KEY);
      return null;
    }
    return isRestorablePath(parsed.path) ? parsed.path : null;
  } catch {
    return null;
  }
}

/** `true` cuando la app corre instalada (standalone), no en pestaña. */
export function isStandaloneDisplay(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const iosStandalone = (window.navigator as { standalone?: boolean }).standalone === true;
    return iosStandalone || window.matchMedia("(display-mode: standalone)").matches;
  } catch {
    return false;
  }
}

/**
 * `true` cuando la app se muestra dentro del panel de vista previa de
 * Lovable (iframe sobre un host de preview). Ese panel siempre recarga
 * en `/`, por lo que el explorador perdía su ubicación al refrescar.
 * No aplica al sitio publicado ni a la navegación normal.
 */
export function isLovablePreviewFrame(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (window.top === window.self) return false;
    const h = window.location.hostname;
    return (
      h.startsWith("id-preview--") ||
      h.startsWith("preview--") ||
      h === "lovableproject.com" ||
      h.endsWith(".lovableproject.com") ||
      h === "lovableproject-dev.com" ||
      h.endsWith(".lovableproject-dev.com") ||
      h.endsWith(".beta.lovable.dev") ||
      h === "localhost" ||
      h === "127.0.0.1"
    );
  } catch {
    return false;
  }
}

/**
 * Rastro de navegación (ruta anterior → ruta actual).
 *
 * La navegación del router es client-side, por lo que `document.referrer`
 * no refleja el paso previo. Guardamos únicamente el pathname anterior
 * para que superficies transversales (Alux, Arma tu Viaje) puedan
 * conservar el paso desde el que llegó el explorador en su ruta
 * territorial. Sin impacto SSR ni SEO.
 */
const ROUTE_TRAIL_KEY = "vll:nav:route-trail:v1";

const PLANNER_VISITED_KEY = "vll:nav:planner-visited:v1";

export function trackRouteTrail(path: string): void {
  if (!hasWindow()) return;
  // La pantalla de acceso es una transición, no un nuevo origen público.
  // Ignorarla conserva Arma tu Viaje/Alux como paso real del recorrido.
  if (path === "/auth" || path.startsWith("/auth?")) return;
  try {
    if (path === "/arma-tu-viaje" || path.startsWith("/arma-tu-viaje/")) {
      sessionStorage.setItem(PLANNER_VISITED_KEY, "1");
    }
    pushJourneyStep(path);
    const raw = sessionStorage.getItem(ROUTE_TRAIL_KEY);
    const parsed = raw ? (JSON.parse(raw) as { prev?: string; cur?: string }) : {};
    if (parsed.cur === path) return;
    sessionStorage.setItem(
      ROUTE_TRAIL_KEY,
      JSON.stringify({ prev: parsed.cur ?? null, cur: path }),
    );
  } catch {
    // storage bloqueado → silencioso
  }
}

/**
 * Indica si el visitante ya pasó por Arma tu Viaje en esta sesión.
 * Sobrevive a recargas y a la restauración de ruta del preview, donde el
 * rastro inmediato se pierde.
 */
export function hasVisitedTravelPlanner(): boolean {
  if (!hasWindow()) return false;
  try {
    return sessionStorage.getItem(PLANNER_VISITED_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * Devuelve el pathname anterior al actual. Los efectos de la página se
 * ejecutan antes que el puente global, por lo que el rastro puede no
 * haberse actualizado todavía: en ese caso `cur` ES la ruta anterior.
 */
export function readPreviousRoute(): string | null {
  if (!hasWindow()) return null;
  try {
    const raw = sessionStorage.getItem(ROUTE_TRAIL_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { prev?: string | null; cur?: string | null };
    const here = window.location.pathname;
    if (typeof parsed.cur === "string" && parsed.cur !== here) return parsed.cur;
    return typeof parsed.prev === "string" ? parsed.prev : null;
  } catch {
    return null;
  }
}

/**
 * Recorrido del explorador (journey trail).
 *
 * Rastro ordenado de las superficies transversales por las que pasó el
 * visitante en esta sesión (Arma tu Viaje, Alux, Mapa, Mi Viaje, Cuenta…).
 * Permite que cualquier superficie reconstruya "de dónde vengo" y lo
 * agregue a su ruta territorial sin inventar niveles, y que Alux disponga
 * del recorrido real por el territorio.
 *
 * · Sólo pathnames públicos conocidos (vocabulario cerrado).
 * · Sin PII, sin query strings, máximo 5 pasos.
 * · sessionStorage, SSR-safe, cero impacto SEO.
 */
const JOURNEY_KEY = "vll:nav:journey:v1";
const JOURNEY_MAX = 5;

/** Vocabulario cerrado de superficies transversales rastreables. */
const JOURNEY_STEPS: ReadonlyArray<{ path: string; label: string }> = [
  { path: "/arma-tu-viaje", label: "Arma tu Viaje" },
  { path: "/alux", label: "Alux" },
  { path: "/cuenta/mi-viaje", label: "Mi Viaje" },
  { path: "/cuenta", label: "Mi Cuenta" },
  { path: "/mapa", label: "Mapa" },
  { path: "/rutas", label: "Rutas" },
  { path: "/que-hacer", label: "Qué hacer" },
  { path: "/eventos", label: "Eventos" },
  { path: "/hoteles", label: "Hoteles" },
  { path: "/restaurantes", label: "Restaurantes" },
  { path: "/casas-de-vacaciones", label: "Casas de vacaciones" },
  { path: "/experiencias", label: "Experiencias" },
  { path: "/lugares", label: "Lugares y sitios de interés" },
  { path: "/promociones", label: "Promociones" },
  { path: "/empresas", label: "Empresas" },
];

export interface JourneyStep {
  readonly path: string;
  readonly label: string;
}

/** Describe una ruta transversal conocida; `null` si no forma parte del vocabulario. */
export function describeJourneyStep(path: string): JourneyStep | null {
  const clean = authReturnPathname(path);
  const match = JOURNEY_STEPS.find((s) => clean === s.path || clean.startsWith(`${s.path}/`));
  return match ? { path: match.path, label: match.label } : null;
}

function writeJourney(steps: readonly JourneyStep[]): void {
  try {
    sessionStorage.setItem(JOURNEY_KEY, JSON.stringify(steps.slice(-JOURNEY_MAX)));
  } catch {
    // storage bloqueado → silencioso
  }
}

/** Registra la superficie actual en el recorrido, sin duplicar ni retroceder. */
export function pushJourneyStep(path: string): void {
  if (!hasWindow()) return;
  const step = describeJourneyStep(path);
  if (!step) return;
  const trail = readJourneyTrail();
  const existing = trail.findIndex((s) => s.path === step.path);
  // Si vuelve a un paso ya recorrido, el recorrido se trunca ahí (sin bucles).
  const next = existing >= 0 ? trail.slice(0, existing + 1) : [...trail, step];
  writeJourney(next);
}

/** Recorrido vigente del explorador en esta sesión. */
export function readJourneyTrail(): JourneyStep[] {
  if (!hasWindow()) return [];
  try {
    const raw = sessionStorage.getItem(JOURNEY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as JourneyStep[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((s) => s && typeof s.path === "string" && typeof s.label === "string");
  } catch {
    return [];
  }
}

/**
 * Pasos previos del recorrido para componer una ruta territorial: excluye
 * la superficie actual y todo lo posterior a ella.
 */
export function readJourneyPrefix(currentPath: string): JourneyStep[] {
  const current = describeJourneyStep(currentPath);
  const trail = readJourneyTrail();
  if (!current) return trail;
  const idx = trail.findIndex((s) => s.path === current.path);
  return idx >= 0 ? trail.slice(0, idx) : trail;
}

export function clearNavigationSession(): void {
  if (!hasWindow()) return;
  try {
    sessionStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent("vll:nav:session", { detail: null }));
  } catch {
    // noop
  }
}

/**
 * Hook SSR-safe. En servidor devuelve `null`. En cliente sincroniza
 * con `sessionStorage` reaccionando a:
 *  · `storage` (cambios cross-tab)
 *  · `vll:nav:session` (cambios intra-pestaña, disparado por el bridge)
 */
export function useNavigationSession(): NavigationSessionSnapshot | null {
  const [snapshot, setSnapshot] = useState<NavigationSessionSnapshot | null>(null);
  useEffect(() => {
    setSnapshot(readNavigationSession());
    function refresh() {
      setSnapshot(readNavigationSession());
    }
    window.addEventListener("storage", refresh);
    window.addEventListener("vll:nav:session", refresh as EventListener);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("vll:nav:session", refresh as EventListener);
    };
  }, []);
  return snapshot;
}

/** URL scope first; live session can only fill the currently open entity. */
export function useActiveDestination(): string | null {
  const location = useRouterState({ select: (state) => state.location });
  const session = useNavigationSession();
  const explicit = destinationFromLocation(location.pathname, location.search);
  if (explicit) return explicit;
  const detail = /^\/(?:producto|eventos|rutas)\/[^/]+\/?$/.test(location.pathname);
  if (!detail || !session) return null;
  const sameEntity =
    session.canonical === location.pathname ||
    location.pathname === `/producto/${session.product?.slug}`;
  return sameEntity ? (session.destination?.slug ?? null) : null;
}
