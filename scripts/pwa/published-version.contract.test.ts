import { describe, expect, it } from "vitest";
import { publishedEntryFromSw, shouldReloadToPublished } from "../../src/pwa/register-sw";

const SW = 'e.precacheAndRoute([{url:"assets/index-wv5RvJiD.css",revision:null},{url:"assets/index-C6Lb6u54.js",revision:null}])';

describe("versión publicada", () => {
  it("lee el archivo principal publicado desde sw.js", () => {
    expect(publishedEntryFromSw(SW)).toBe("/assets/index-C6Lb6u54.js");
    expect(publishedEntryFromSw("sin precache")).toBeNull();
  });
  it("recarga cuando la pantalla es de una versión distinta a la publicada", () => {
    expect(shouldReloadToPublished("/assets/index-OLD1.js", "/assets/index-NEW2.js", null)).toBe(true);
  });
  it("no recarga si ya es la versión publicada", () => {
    expect(shouldReloadToPublished("/assets/index-NEW2.js", "/assets/index-NEW2.js", null)).toBe(false);
  });
  it("no vuelve a recargar enseguida por la misma versión (sin bucles)", () => {
    const mark = { entry: "/assets/index-NEW2.js", count: 1, at: 1_000_000 };
    expect(shouldReloadToPublished("/assets/index-OLD1.js", "/assets/index-NEW2.js", mark, 1_060_000)).toBe(false);
  });
  it("reintenta tras 2 minutos y se detiene al tercer intento", () => {
    const later = 1_000_000 + 2 * 60_000;
    const one = { entry: "/assets/index-NEW2.js", count: 1, at: 1_000_000 };
    const three = { entry: "/assets/index-NEW2.js", count: 3, at: 1_000_000 };
    expect(shouldReloadToPublished("/assets/index-OLD1.js", "/assets/index-NEW2.js", one, later)).toBe(true);
    expect(shouldReloadToPublished("/assets/index-OLD1.js", "/assets/index-NEW2.js", three, later)).toBe(false);
  });
  it("no recarga sin datos para comparar", () => {
    expect(shouldReloadToPublished(null, "/assets/index-NEW2.js", null)).toBe(false);
    expect(shouldReloadToPublished("/assets/index-OLD1.js", null, null)).toBe(false);
  });
});
