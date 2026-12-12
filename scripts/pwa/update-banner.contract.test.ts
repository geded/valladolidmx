import { describe, expect, it } from "vitest";
import {
  initialUpdateBannerState,
  updateBannerReducer,
  type UpdateBannerState,
} from "../../src/pwa/update-banner-state";

const visible: UpdateBannerState = { available: true, applying: false };
const applying: UpdateBannerState = { available: true, applying: true };

describe("aviso de nueva versión", () => {
  it("permanece oculto hasta que existe una versión disponible", () => {
    expect(initialUpdateBannerState).toEqual({ available: false, applying: false });
    expect(updateBannerReducer(initialUpdateBannerState, { type: "available" })).toEqual(visible);
  });

  it("muestra progreso al solicitar la actualización", () => {
    expect(updateBannerReducer(visible, { type: "started" })).toEqual(applying);
  });

  it("se cierra si la app ya está al día y no había nada que activar", () => {
    expect(updateBannerReducer(applying, { type: "settled", activated: false })).toEqual(
      initialUpdateBannerState,
    );
  });

  it("conserva el progreso mientras la activación aceptada espera la recarga", () => {
    expect(updateBannerReducer(applying, { type: "settled", activated: true })).toEqual(applying);
  });

  it("se cierra cuando la nueva versión ya fue aplicada", () => {
    expect(updateBannerReducer(applying, { type: "applied" })).toEqual(initialUpdateBannerState);
  });

  it("vuelve a habilitar la acción si la activación falla o se detiene", () => {
    expect(updateBannerReducer(applying, { type: "retry" })).toEqual(visible);
  });

  it("una versión nueva restablece el botón aunque el intento anterior quedó detenido", () => {
    expect(updateBannerReducer(applying, { type: "available" })).toEqual(visible);
  });
});
