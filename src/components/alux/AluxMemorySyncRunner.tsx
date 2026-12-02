/**
 * G8-R1-E-R3 · Fusión anónimo → cuenta y continuidad multidispositivo.
 *
 * Al iniciar sesión:
 *  1. Recupera el RESUMEN permitido de la cuenta y lo aplica a la memoria
 *     de la pestaña (continuidad en un dispositivo nuevo).
 *  2. Publica el resumen local acreditando POSESIÓN del navegador con un
 *     secreto aleatorio (sólo viaja su hash). Operación idempotente.
 *
 * Al cerrar sesión limpia el resumen remoto de memoria: la sesión siguiente
 * en el mismo navegador no ve la memoria de la cuenta anterior.
 *
 * No renderiza UI. No reescribe eventos append-only. No sincroniza historial
 * detallado ni ubicación precisa.
 */
import { useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import {
  ALUX_MEMORY_TTL_MS,
  applyRemoteMemorySummary,
  getAluxPossessionSecret,
  getAluxSignalSummary,
  readAluxMemory,
  clearAluxMemory,
  subscribeAluxMemory,
  setAluxPersonalization,
  bindAluxMemoryAccount,
} from "@/lib/alux/memory-store";
import { toMemorySummary } from "@/lib/alux/memory-summary";
import { useServerFn } from "@tanstack/react-start";
import { getTravelerMemoryProjection, syncTravelerMemoryProjection } from "@/lib/alux/memory-projection.functions";

export function AluxMemorySyncRunner() {
  const { user, loading } = useAuth();
  const syncedFor = useRef<string | null>(null);
  const previousAccount = useRef<string | null>(null);
  const fetchProjection = useServerFn(getTravelerMemoryProjection);
  const syncProjection = useServerFn(syncTravelerMemoryProjection);

  useEffect(() => {
    if (loading) return;
    bindAluxMemoryAccount(user?.id ?? null);
    if (!user?.id) {
      if (previousAccount.current) clearAluxMemory();
      previousAccount.current = null;
      syncedFor.current = null;
      applyRemoteMemorySummary(null);
      return;
    }
    if (syncedFor.current === user.id) return;
    if (previousAccount.current && previousAccount.current !== user.id) {
      applyRemoteMemorySummary(null);
      clearAluxMemory();
    }
    syncedFor.current = user.id;
    previousAccount.current = user.id;

    let cancelled = false;
    let ready = false;
    let inFlight = false;
    let pending = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let lastFingerprint = "";
    const save = async () => {
      if (cancelled || !ready) return;
      if (inFlight) { pending = true; return; }
      const memory = readAluxMemory();
      const summary = toMemorySummary({ signals: getAluxSignalSummary(), ttlMs: ALUX_MEMORY_TTL_MS });
      const fingerprint = JSON.stringify({ ...summary, updatedAt: 0, personalization: memory.personalization });
      if (fingerprint === lastFingerprint) return;
      inFlight = true;
      try {
        const secret = getAluxPossessionSecret();
        const saved = await syncProjection({ data: { summary, personalization: memory.personalization, ...(secret ? { possessionSecret: secret } : {}) } });
        if (!cancelled && saved.ok) lastFingerprint = fingerprint;
      } catch { /* offline: the next signal or visibility change retries */ }
      finally {
        inFlight = false;
        if (pending && !cancelled) { pending = false; void save(); }
      }
    };
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { void save(); }, 1500);
    };
    const unsubscribe = subscribeAluxMemory(schedule);
    const onVisible = () => { if (document.visibilityState === "visible") schedule(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", schedule);
    void (async () => {
      try {
        const remote = await fetchProjection();
        if (cancelled) return;
        if (remote?.summary) applyRemoteMemorySummary(remote.summary);
        if (remote.personalization === "paused") setAluxPersonalization("paused");

      } catch {
        /* la memoria local sigue operando; la nube es complemento */
      }
      finally { ready = true; if (!cancelled) void save(); }
    })();

    return () => {
      cancelled = true;
      syncedFor.current = null;
      clearTimeout(timer);
      unsubscribe();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", schedule);
    };
  }, [user?.id, loading, fetchProjection, syncProjection]);

  return null;
}
