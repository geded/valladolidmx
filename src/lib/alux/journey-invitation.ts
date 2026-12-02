/**
 * Invitación a actuar según el recorrido (2026-12-02).
 * Contrasta lo explorado (memoria de Alux) con lo realmente elegido
 * (Mi Viaje o viaje sin cuenta). Nunca convierte visitas en elecciones:
 * sólo propone; el viajero decide.
 */
export type JourneyInvitationKind = "propose_from_visits" | "ask_what_is_missing";

export interface JourneyInvitation {
  kind: JourneyInvitationKind;
  message: string;
  /** Pregunta que se envía a Alux sólo si el viajero la toca. */
  prompt: string;
  inviteSignup: boolean;
}

export const JOURNEY_MIN_VIEWS = 3;

export function journeyInvitation(input: {
  viewedCount: number;
  territoryCount: number;
  selectedCount: number;
  isAuthed: boolean;
  paused: boolean;
}): JourneyInvitation | null {
  const { viewedCount, territoryCount, selectedCount, isAuthed, paused } = input;
  if (paused || viewedCount < JOURNEY_MIN_VIEWS) return null;
  const where = territoryCount > 1 ? ` en ${territoryCount} destinos` : "";
  const seen = `Has visto ${viewedCount} lugares${where}`;
  if (selectedCount === 0) {
    return {
      kind: "ask_what_is_missing",
      message: `${seen} y aún no eliges nada para tu viaje. ¿Qué te falta para decidir? También puedo proponerte un recorrido con lo que viste.`,
      prompt:
        "Propónme un recorrido con los lugares que he visto. No agregues nada a mi viaje sin preguntarme y dime qué me falta saber para decidir.",
      inviteSignup: !isAuthed,
    };
  }
  if (viewedCount >= selectedCount + JOURNEY_MIN_VIEWS) {
    return {
      kind: "propose_from_visits",
      message: `${seen} y tienes ${selectedCount} en tu viaje. ¿Te propongo un recorrido que combine lo que viste?`,
      prompt:
        "Propónme un recorrido que combine lo que tengo en mi viaje con los lugares que he visto. Pregúntame antes de agregar algo.",
      inviteSignup: !isAuthed,
    };
  }
  return null;
}

const DISMISS_KEY = "alux_journey_invite_dismissed_v1";
export function journeyInviteDismissed(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.sessionStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}
export function dismissJourneyInvite(): void {
  try {
    window.sessionStorage.setItem(DISMISS_KEY, "1");
  } catch {
    /* noop */
  }
}
