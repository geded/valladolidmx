import { describe, expect, it } from "vitest";
import { pageIsFromOlderVersion } from "../../src/pwa/register-sw";

describe("copia vieja de la app instalada", () => {
  it("recarga cuando la pantalla usa un archivo principal que ya no es de la versión activa", () => {
    expect(pageIsFromOlderVersion("/assets/index-OLD1.js", ["/assets/index-NEW2.js"])).toBe(true);
  });
  it("no recarga cuando la pantalla ya es de la versión activa", () => {
    expect(pageIsFromOlderVersion("/assets/index-NEW2.js", ["/assets/index-NEW2.js"])).toBe(false);
  });
  it("no recarga sin datos suficientes para comparar", () => {
    expect(pageIsFromOlderVersion(null, ["/assets/index-NEW2.js"])).toBe(false);
    expect(pageIsFromOlderVersion("/assets/index-OLD1.js", [])).toBe(false);
  });
});
