export type UpdateBannerState = { available: boolean; applying: boolean };
export type UpdateBannerAction =
  | { type: "available" }
  | { type: "started" }
  | { type: "settled"; activated: boolean }
  | { type: "applied" }
  | { type: "retry" };

export const initialUpdateBannerState: UpdateBannerState = { available: false, applying: false };

export function updateBannerReducer(
  state: UpdateBannerState,
  action: UpdateBannerAction,
): UpdateBannerState {
  switch (action.type) {
    case "available":
      return { available: true, applying: false };
    case "started":
      return state.available ? { available: true, applying: true } : state;
    case "settled":
      // Sin worker en espera, la versión visible ya está al día: no dejar un
      // «Actualizando…» permanente cuando no había nada que activar.
      return action.activated ? state : initialUpdateBannerState;
    case "applied":
      // La recarga controlada sigue en register-sw; el aviso ya cumplió su fin.
      return initialUpdateBannerState;
    case "retry":
      return state.available ? { available: true, applying: false } : state;
  }
}
