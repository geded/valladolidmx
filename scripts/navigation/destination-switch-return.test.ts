import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  readDestinationSwitchOrigin,
  readDestinationSwitchReminder,
  rememberDestinationSwitchOrigin,
} from "@/lib/navigation/session-context";

const dinner = {
  destination: "valladolid",
  category: "cenotes",
  business: "zazil-tunich",
  product: "cena-romantica-en-cenote",
};

describe("regreso del selector territorial", () => {
  beforeEach(() => {
    const values = new Map<string, string>();
    vi.stubGlobal("window", {});
    vi.stubGlobal("sessionStorage", {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("recupera Cena Romántica al volver a Valladolid tras salir desde El Cuyo", () => {
    rememberDestinationSwitchOrigin(dinner);
    rememberDestinationSwitchOrigin({ destination: "el-cuyo" });
    expect(readDestinationSwitchOrigin("valladolid")).toEqual(dinner);
  });
  it("no atribuye la experiencia de Valladolid a El Cuyo", () => {
    rememberDestinationSwitchOrigin(dinner);
    expect(readDestinationSwitchOrigin("el-cuyo")).toBeNull();
  });
  it("recuerda la experiencia de Valladolid desde el destino visitado", () => {
    rememberDestinationSwitchOrigin(dinner, "Cena Romántica en Cenote");
    rememberDestinationSwitchOrigin({ destination: "el-cuyo" }, "El Cuyo");
    expect(readDestinationSwitchReminder("el-cuyo")).toEqual({
      from: dinner,
      label: "Cena Romántica en Cenote",
    });
    expect(readDestinationSwitchReminder("valladolid")).toBeNull();
  });
  it("actualiza el origen cuando el viajero sale desde otra ficha del mismo destino", () => {
    rememberDestinationSwitchOrigin(dinner);
    rememberDestinationSwitchOrigin({
      destination: "valladolid",
      category: "restaurantes",
      business: "copalli-cafe",
    });
    expect(readDestinationSwitchOrigin("valladolid")?.business).toBe("copalli-cafe");
    expect(readDestinationSwitchOrigin("valladolid")?.product).toBeUndefined();
  });
  it("descarta referencias tras treinta minutos", () => {
    vi.useFakeTimers();
    rememberDestinationSwitchOrigin(dinner);
    vi.advanceTimersByTime(30 * 60_000 + 1);
    expect(readDestinationSwitchOrigin("valladolid")).toBeNull();
  });
  it("ignora referencias corruptas sin impedir navegar", () => {
    sessionStorage.setItem("vll:nav:switch-origins:v1", "invalid");
    expect(readDestinationSwitchOrigin("valladolid")).toBeNull();
    expect(() => rememberDestinationSwitchOrigin(dinner)).not.toThrow();
  });
});
