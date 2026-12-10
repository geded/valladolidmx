import { describe, expect, it } from "vitest";
import { buildSeoLandingSurfaceVM } from "@/lib/experience-builder/seo-landing/seo-landing-surface-vm";
import type { CompositionTree } from "@/lib/experience-builder/composition-tree";

function treeWithMap(mapConfig: Record<string, unknown>): CompositionTree {
  return {
    root: {
      children: [
        {
          id: "landing-test-hero",
          type: "vmx.experience.hero",
          version: "1.0.0",
          config: { title: "Zazil Tunich" },
        },
        {
          id: "landing-test-map",
          type: "vmx.experience.map",
          version: "1.0.0",
          config: mapConfig,
        },
      ],
    },
  };
}

describe("la sección Dónde está conserva su mapa", () => {
  it("usa las coordenadas reales de Zazil Tunich aunque el bloque también tenga una foto", () => {
    const vm = buildSeoLandingSurfaceVM(
      treeWithMap({
        heading: "Dónde está",
        address: "Carretera Yalcobá–Cuncunul km 4, Yalcobá",
        latitude: 20.8415917219258,
        longitude: -88.0109170846558,
        mediaUrl: "/api/public/studio-media/foto-del-cenote.jpg",
        mediaAlt: "Cámara del cenote",
      }),
    );

    expect(vm?.territory?.location).toEqual({
      lat: 20.8415917219258,
      lng: -88.0109170846558,
    });
    expect(vm?.territory?.coordinates).toBe("20.8416, -88.0109");
  });

  it("no inventa un mapa cuando faltan coordenadas", () => {
    const vm = buildSeoLandingSurfaceVM(
      treeWithMap({ address: "Yalcobá, Valladolid", mediaUrl: "/foto.jpg", mediaAlt: "Entorno" }),
    );

    expect(vm?.territory?.location).toBeNull();
    expect(vm?.territory?.media?.url).toBe("/foto.jpg");
  });
});
