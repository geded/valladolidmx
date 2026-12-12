/**
 * UpdateBanner — Adenda 15.10.6.5 · Update Lifecycle.
 *
 * Banner no bloqueante que se muestra cuando el Service Worker principal
 * detecta una nueva versión en espera (evento `pwa:update-available`).
 * La activación es explícita del usuario (Graceful Upgrade) y ejecuta
 * `applyPendingUpdate()`, único mecanismo oficial de activación
 * (Single Update Lifecycle). Tras `SKIP_WAITING`, `controllerchange`
 * dispara una recarga controlada para preservar Version Consistency.
 *
 * Se autoexcluye en preview Lovable / iframe y respeta el kill-switch
 * `?sw=off` a través de las guardas del propio wrapper.
 */
import { useEffect, useReducer } from "react";
import { RefreshCw } from "lucide-react";
import { applyPendingUpdate } from "@/pwa/register-sw";
import { initialUpdateBannerState, updateBannerReducer } from "@/pwa/update-banner-state";

export function UpdateBanner() {
  const [state, dispatch] = useReducer(updateBannerReducer, initialUpdateBannerState);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.top !== window.self) return;
    const onAvailable = () => dispatch({ type: "available" });
    const onApplied = () => dispatch({ type: "applied" });
    const onError = (event: Event) => {
      if ((event as CustomEvent<{ phase?: string }>).detail?.phase === "apply-update") {
        dispatch({ type: "retry" });
      }
    };
    window.addEventListener("pwa:update-available", onAvailable);
    window.addEventListener("pwa:update-applied", onApplied);
    window.addEventListener("pwa:error", onError);
    return () => {
      window.removeEventListener("pwa:update-available", onAvailable);
      window.removeEventListener("pwa:update-applied", onApplied);
      window.removeEventListener("pwa:error", onError);
    };
  }, []);

  useEffect(() => {
    if (!state.applying) return;
    // Si el teléfono no completa controllerchange/recarga, permitir reintentar.
    const timeout = window.setTimeout(() => dispatch({ type: "retry" }), 12_000);
    return () => window.clearTimeout(timeout);
  }, [state.applying]);

  if (!state.available) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+4.5rem)] z-50 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] rounded-full shadow-elevated flex-wrap items-center justify-center gap-3 border border-border bg-background px-4 py-2 text-xs text-foreground"
    >
      <span className="flex items-center gap-2">
        <RefreshCw className="h-3.5 w-3.5" aria-hidden />
        Nueva versión disponible.
      </span>
      <button
        type="button"
        disabled={state.applying}
        onClick={() => {
          dispatch({ type: "started" });
          void (async () => {
            try {
              const activated = await applyPendingUpdate();
              dispatch({ type: "settled", activated });
            } catch {
              dispatch({ type: "retry" });
            }
          })();
        }}
        className="inline-flex items-center justify-center rounded-md bg-primary px-3 py-1 text-xs font-medium text-primary-foreground transition-all hover:opacity-95 active:scale-[0.98] disabled:opacity-60"
      >
        {state.applying ? "Actualizando…" : "Actualizar ahora"}
      </button>
    </div>
  );
}
