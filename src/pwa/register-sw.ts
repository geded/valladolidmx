/**
 * register-sw.ts — Adenda 15.10.6.1 · Service Worker Base + Installability
 *
 * Wrapper único y guardado para registrar el Service Worker generado por
 * vite-plugin-pwa (generateSW). Cumple la PWA skill:
 *  - Jamás registra en dev, iframe, preview Lovable, o cuando `?sw=off`.
 *  - Desregistra SWs huérfanos en esos contextos (kill-switch).
 *  - Sólo registra `/sw.js` en producción real (build + dominio público).
 *  - Actualización segura y automática: la nueva versión toma control y
 *    recarga una sola vez para no mezclar HTML con assets de otro build.
 *  - Emite eventos de observabilidad (install, activate, update, error).
 *
 * Principios de gobernanza 15.10.6:
 *  - Offline is Progressive: cualquier fallo en el registro es no crítico.
 *  - Security Before Offline: no se cachean sesiones, tokens ni rutas
 *    autenticadas; configurado en vite.config.ts.
 *  - Update Safety: usuario nunca queda atrapado en versión vieja.
 *  - Observability First: cada paso emite un `pwa:*` CustomEvent.
 */

import { hasUnsavedWork, requestDraftFlush, UNSAVED_WORK_EVENT } from "@/pwa/unsaved-work";

export const SW_PATH = "/sw.js" as const;

type PwaEvent =
  | "skipped"
  | "registered"
  | "installed"
  | "activated"
  | "updated"
  | "controlling"
  | "error"
  | "update-available"
  | "update-applied"
  | "update-deferred"
  | "unregistered";

function emit(event: PwaEvent, detail?: Record<string, unknown>): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new CustomEvent(`pwa:${event}`, { detail }));
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.info(`[pwa] ${event}`, detail ?? {});
    }
  } catch {
    /* noop */
  }
}

function isForbiddenContext(reason?: { value: string }): boolean {
  if (typeof window === "undefined") return true;
  if (!("serviceWorker" in navigator)) {
    if (reason) reason.value = "unsupported";
    return true;
  }
  if (!import.meta.env.PROD) {
    if (reason) reason.value = "dev";
    return true;
  }
  if (window.top !== window.self) {
    if (reason) reason.value = "iframe";
    return true;
  }
  const { hostname, search } = window.location;
  if (search.includes("sw=off")) {
    if (reason) reason.value = "kill-switch";
    return true;
  }
  const blocked =
    hostname.startsWith("id-preview--") ||
    hostname.startsWith("preview--") ||
    hostname === "lovableproject.com" ||
    hostname.endsWith(".lovableproject.com") ||
    hostname === "lovableproject-dev.com" ||
    hostname.endsWith(".lovableproject-dev.com") ||
    hostname === "beta.lovable.dev" ||
    hostname.endsWith(".beta.lovable.dev");
  if (blocked && reason) reason.value = "lovable-preview";
  return blocked;
}

async function unregisterStale(): Promise<void> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    const toRemove = regs.filter((r) =>
      (r.active?.scriptURL ?? r.installing?.scriptURL ?? r.waiting?.scriptURL ?? "").endsWith(
        SW_PATH,
      ),
    );
    if (toRemove.length === 0) return;
    await Promise.allSettled(toRemove.map((r) => r.unregister()));
    emit("unregistered", { count: toRemove.length });
  } catch (err) {
    emit("error", { phase: "unregister", message: (err as Error)?.message });
  }
}

const RELOAD_MARK = "vmx:sw-update-reload";
/** Evita bucles: una sola recarga automática por versión cada 30 s. */
function reloadedRecently(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_MARK) ?? 0);
    if (Date.now() - last < 30_000) return true;
    sessionStorage.setItem(RELOAD_MARK, String(Date.now()));
  } catch {
    /* sin almacenamiento: se permite la recarga */
  }
  return false;
}

/**
 * Copia vieja tras una actualización: el iPhone a veces activa la versión
 * nueva sin avisar a la pantalla abierta (no llega `controllerchange`), y la
 * app sigue mostrando la copia anterior hasta reinstalarla. La pantalla
 * compara su propio archivo principal con el que guarda la versión activa;
 * si es de una versión anterior, recarga una sola vez por versión.
 */
const ENTRY_RE = /^\/assets\/index-[\w-]+\.js$/;
const HEALED_MARK = "vmx:sw-stale-copy-healed";

export function pageIsFromOlderVersion(pageEntry: string | null, liveEntries: string[]): boolean {
  if (!pageEntry || liveEntries.length === 0) return false;
  return !liveEntries.includes(pageEntry);
}

function currentPageEntry(): string | null {
  const scripts = document.querySelectorAll<HTMLScriptElement>('script[type="module"][src]');
  for (const el of Array.from(scripts)) {
    try {
      const path = new URL(el.src, window.location.href).pathname;
      if (ENTRY_RE.test(path)) return path;
    } catch {
      /* sigue */
    }
  }
  return null;
}

async function activeVersionEntries(): Promise<string[]> {
  if (typeof caches === "undefined") return [];
  const names = await caches.keys();
  const precache = names.find((n) => n.includes("precache"));
  if (!precache) return [];
  const keys = await (await caches.open(precache)).keys();
  return keys.map((r) => new URL(r.url).pathname).filter((p) => ENTRY_RE.test(p));
}

async function healStaleCopy(reg: ServiceWorkerRegistration): Promise<void> {
  try {
    if (reg.installing || reg.waiting || reg.active?.state !== "activated") return;
    if (!navigator.serviceWorker.controller || navigator.onLine === false) return;
    if (hasUnsavedWork()) return;
    const live = await activeVersionEntries();
    if (!pageIsFromOlderVersion(currentPageEntry(), live)) return;
    const version = live.slice().sort().join(",");
    if (sessionStorage.getItem(HEALED_MARK) === version) return;
    sessionStorage.setItem(HEALED_MARK, version);
    emit("update-applied", { reason: "stale-copy" });
    window.location.reload();
  } catch {
    /* no crítico: se reintenta al volver a la app */
  }
}

let registrationPromise: Promise<void> | null = null;
let currentRegistration: ServiceWorkerRegistration | null = null;
let waitingWorker: ServiceWorker | null = null;
let updateApplying = false;

/** Devuelve el registro activo del SW principal (o null). */
export function getServiceWorkerRegistration(): ServiceWorkerRegistration | null {
  return currentRegistration;
}

/** Devuelve el worker en estado `waiting` (nueva versión lista). */
export function getWaitingServiceWorker(): ServiceWorker | null {
  return waitingWorker;
}

function setWaiting(worker: ServiceWorker | null): void {
  waitingWorker = worker;
  if (worker) emit("update-available", { state: worker.state });
}

/**
 * Activación automática de una versión nueva. Activarla recarga la página;
 * si un editor tiene cambios sin guardar en el CMS, se pospone: el aviso
 * «Nueva versión disponible» queda visible y la versión se aplica sola en
 * cuanto ya no haya cambios pendientes y la app pase a segundo plano.
 */
let deferredWorker: ServiceWorker | null = null;
let deferListenersArmed = false;

function tryApplyDeferred(): void {
  if (!deferredWorker || hasUnsavedWork()) return;
  if (typeof document !== "undefined" && document.visibilityState !== "hidden") return;
  const worker = deferredWorker;
  deferredWorker = null;
  activateWorker(worker);
}

function autoActivateWorker(worker: ServiceWorker): void {
  if (!hasUnsavedWork()) {
    activateWorker(worker);
    return;
  }
  deferredWorker = worker;
  emit("update-deferred", { reason: "unsaved-work" });
  if (deferListenersArmed || typeof window === "undefined") return;
  deferListenersArmed = true;
  document.addEventListener("visibilitychange", tryApplyDeferred);
  window.addEventListener(UNSAVED_WORK_EVENT, tryApplyDeferred);
}

function activateWorker(worker: ServiceWorker): void {
  updateApplying = true;
  try {
    worker.postMessage({ type: "SKIP_WAITING" });
  } catch (err) {
    updateApplying = false;
    emit("error", { phase: "apply-update", message: (err as Error)?.message });
  }
}

export function registerServiceWorker(): Promise<void> {
  if (registrationPromise) return registrationPromise;
  registrationPromise = (async () => {
    const reason = { value: "" };
    if (isForbiddenContext(reason)) {
      emit("skipped", { reason: reason.value });
      await unregisterStale();
      return;
    }
    try {
      // Con `skipWaiting` la versión nueva toma control sola, sin pasar por
      // SKIP_WAITING; si ya había una versión controlando, ese cambio es una
      // actualización y la pantalla debe recargarse para mostrarla.
      const hadController = Boolean(navigator.serviceWorker.controller);
      const reg = await navigator.serviceWorker.register(SW_PATH, { scope: "/" });
      currentRegistration = reg;
      emit("registered", { scope: reg.scope });

      if (reg.installing) trackInstalling(reg.installing);
      if (reg.waiting && navigator.serviceWorker.controller) {
        setWaiting(reg.waiting);
        autoActivateWorker(reg.waiting);
      }
      reg.addEventListener("updatefound", () => {
        if (reg.installing) trackInstalling(reg.installing);
      });
      // `register()` no vuelve a revisar si ya existía un registro: al abrir
      // la app instalada se pregunta de inmediato por la versión publicada
      // (sw.js pesa ~5 KB y nunca se guarda en caché) en vez de esperar a que
      // el teléfono decida revisarlo. También al volver desde segundo plano.
      const updateThenHeal = () =>
        void reg
          .update()
          .catch(() => undefined)
          .then(() => healStaleCopy(reg));
      if (hadController) updateThenHeal();
      else void healStaleCopy(reg);
      window.addEventListener("pageshow", (e) => {
        if ((e as PageTransitionEvent).persisted) updateThenHeal();
      });
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") void healStaleCopy(reg);
      });

      navigator.serviceWorker.addEventListener("controllerchange", () => {
        emit("controlling");
        if (updateApplying || hadController) {
          if (!updateApplying && hasUnsavedWork()) {
            emit("update-deferred", { reason: "unsaved-work" });
            const reloadWhenSafe = () => {
              if (hasUnsavedWork() || document.visibilityState !== "hidden") return;
              window.location.reload();
            };
            document.addEventListener("visibilitychange", reloadWhenSafe);
            window.addEventListener(UNSAVED_WORK_EVENT, reloadWhenSafe);
            return;
          }
          if (reloadedRecently()) return;
          emit("update-applied");
          // Recarga controlada: única vía oficial de activar la nueva versión
          // sin dejar la sesión en estado mixto (Version Consistency).
          window.location.reload();
        }
      });
    } catch (err) {
      emit("error", { phase: "register", message: (err as Error)?.message });
    }
  })();
  return registrationPromise;
}

function trackInstalling(worker: ServiceWorker): void {
  worker.addEventListener("statechange", () => {
    if (worker.state === "installed") {
      if (navigator.serviceWorker.controller) {
        emit("updated");
        setWaiting(worker);
        autoActivateWorker(worker);
      } else {
        emit("installed");
      }
    } else if (worker.state === "activated") {
      emit("activated");
      // Respaldo si el teléfono no avisa del cambio de versión a la pantalla.
      if (currentRegistration) {
        const reg = currentRegistration;
        window.setTimeout(() => void healStaleCopy(reg), 2_000);
      }
    } else if (worker.state === "redundant") {
      emit("error", { phase: "install", message: "redundant" });
    }
  });
}

/**
 * Aplica la actualización pendiente enviando `SKIP_WAITING` al worker en
 * espera. Es el único mecanismo oficial de activación de una nueva
 * versión (Single Update Lifecycle · 15.10.6.5). La recarga ocurre en
 * `controllerchange` para garantizar consistencia entre HTML, assets,
 * Service Worker y recursos cacheados (Version Consistency).
 */
export async function applyPendingUpdate(): Promise<boolean> {
  const reason = { value: "" };
  if (isForbiddenContext(reason)) {
    emit("skipped", { reason: reason.value });
    return false;
  }
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return false;
  const reg = currentRegistration ?? (await navigator.serviceWorker.getRegistration());
  const target = waitingWorker ?? reg?.waiting ?? null;
  if (!target) return false;
  // Lo que el editor esté escribiendo queda respaldado antes de recargar.
  requestDraftFlush();
  deferredWorker = null;
  updateApplying = true;
  activateWorker(target);
  return updateApplying;
}

/**
 * Fuerza una comprobación de nueva versión (sin activarla). Útil para
 * chequeos periódicos o al recuperar visibilidad de la pestaña.
 */
export async function checkForUpdate(): Promise<boolean> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return false;
  const reg = currentRegistration ?? (await navigator.serviceWorker.getRegistration());
  if (!reg) return false;
  try {
    await reg.update();
    return true;
  } catch (err) {
    emit("error", { phase: "check-update", message: (err as Error)?.message });
    return false;
  }
}
