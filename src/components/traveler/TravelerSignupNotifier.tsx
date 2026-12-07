/**
 * Tras iniciar sesión, avisa una vez por dispositivo al servidor. Si la
 * cuenta es un registro nuevo de viajero, la administración recibe el correo
 * «Nuevo viajero registrado» y el monitor registra el paso Anónimo →
 * Identificado. No pinta nada y nunca interrumpe la sesión.
 * Además regresa al enlace personal del CRM si quedó pendiente (Fase 3).
 */
import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useNavigate } from "@tanstack/react-router";
import { readPendingInvite } from "@/lib/crm/pending-invite";
import { useAuth } from "@/hooks/useAuth";
import { registerTravelerSignup } from "@/lib/notifications/traveler-signup-admin.functions";

const CHECKED_KEY = "vmx.signup.checked.v1";
/** Espera a que se importe el viaje armado sin cuenta antes de avisar. */
const SETTLE_MS = 8_000;

function readChecked(): string[] {
  try {
    const raw = JSON.parse(window.localStorage.getItem(CHECKED_KEY) ?? "[]") as unknown;
    return Array.isArray(raw) ? raw.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function markChecked(userId: string) {
  try {
    const next = [...readChecked().filter((id) => id !== userId), userId].slice(-10);
    window.localStorage.setItem(CHECKED_KEY, JSON.stringify(next));
  } catch {
    /* sin almacenamiento: el servidor evita correos repetidos */
  }
}

export function TravelerSignupNotifier() {
  const { user, loading } = useAuth();
  const register = useServerFn(registerTravelerSignup);
  const navigate = useNavigate();

  // CRM Prospectos · Fase 3: si confirmó su correo en otra pestaña, lo regresa
  // a su enlace personal para terminar el pase a CRM Arma tu viaje.
  useEffect(() => {
    if (loading || !user?.id || typeof window === "undefined") return;
    const token = readPendingInvite();
    if (!token || window.location.pathname.startsWith("/continuar/")) return;
    void navigate({ to: "/continuar/$token", params: { token } });
  }, [loading, navigate, user?.id]);

  useEffect(() => {
    if (loading || !user?.id || typeof window === "undefined") return;
    const userId = user.id;
    if (readChecked().includes(userId)) return;
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const result = await register({
            data: { locale: navigator.language || document.documentElement.lang || undefined },
          });
          markChecked(userId);
          if (result.isNew) {
            const { trackIdentified } = await import("@/lib/visitor-intel/session-signals");
            void trackIdentified({
              pathname: window.location.pathname,
              locale: document.documentElement.lang || undefined,
              hadSavedTrip: result.savedItems > 0,
            });
          }
        } catch {
          /* se reintenta en la siguiente visita */
        }
      })();
    }, SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [loading, register, user?.id]);

  return null;
}
