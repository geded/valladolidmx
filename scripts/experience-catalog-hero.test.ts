import { describe, expect, it } from "vitest";
import {
  experienceCatalogConfig,
  experienceCatalogHero,
} from "../src/lib/experiences/experience-catalog-hero";
import { encodeSlotMedia } from "../src/lib/media/slot-media";

describe("portada editorial del catálogo", () => {
  it("lee la portada del bloque guardado de experiencias, no de otra familia", () => {
    const config = { family: "experiencias", hero_media_url: "/api/public/studio-media/real.jpg" };
    expect(
      experienceCatalogConfig({
        root: {
          children: [
            {
              id: "hotels",
              type: "vmx.listing.premium-g5",
              version: "1.0.0",
              config: { family: "hoteles" },
            },
            { id: "experiences", type: "vmx.listing.premium-g5", version: "1.0.0", config },
          ],
        },
      }),
    ).toBe(config);
  });
  it("no publica la portada de un bloque oculto", () => {
    expect(
      experienceCatalogConfig({
        root: {
          children: [
            {
              id: "hidden",
              hidden: true,
              type: "vmx.listing.premium-g5",
              version: "1.0.0",
              config: { family: "experiencias" },
            },
          ],
        },
      }),
    ).toBeNull();
  });
  it("conserva imagen, crédito, texto alternativo y encuadre del sistema compartido", () => {
    const hero = experienceCatalogHero({
      hero_media_url: encodeSlotMedia({
        src: "/api/public/studio-media/real.jpg",
        alt: "Valladolid",
        credit: "Autora autorizada",
        nature: "documentary",
        reviewState: "approved",
        focalX: 0.25,
        focalY: 0.75,
      }),
    });
    expect(hero.media?.url).toBe("/api/public/studio-media/real.jpg");
    expect(hero.media?.alt).toBe("Valladolid");
    expect(hero.media?.focal).toEqual({ x: 0.25, y: 0.75 });
    expect(hero.credit).toBe("Autora autorizada");
  });
  it("sin portada propia mantiene la foto actual, sin una imagen inventada", () => {
    expect(experienceCatalogHero({ hero_media_url: "" }).media).toBeNull();
  });
});
