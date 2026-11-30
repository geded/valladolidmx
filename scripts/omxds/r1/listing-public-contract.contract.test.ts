/**
 * G8-R1 · R1-A · Contrato público tipado de listados.
 *
 * Verifica la vía canónica única de H-R1-01: siete familias declaradas
 * (v1.1.0 · G4-PLACES incorpora `lugares`), origen productivo real,
 * fail-closed, cero fixtures y cero invención de elementos.
 */
import { describe, expect, test } from "bun:test";
import {
  LISTING_FAMILY_CONTRACTS,
  LISTING_FAMILY_IDS,
  LISTING_PUBLIC_CONTRACT_VERSION,
  buildPublicListing,
  emptyPublicListing,
  experiencesCatalogHref,
  isListingFamilyId,
  listingFamilyContract,
} from "../../../src/lib/listings/listing-public-contract";

const business = (over: Record<string, unknown> = {}) =>
  ({
    id: "b1",
    slug: "hotel-uno",
    display_name: "Hotel Uno",
    tagline: "Patio colonial",
    destination_slug: "valladolid",
    category_slug: "hoteles",
    verified: true,
    cover_url: null,
    ...over,
  }) as never;

const event = (over: Record<string, unknown> = {}) =>
  ({
    id: "e1",
    slug: "festival",
    title: "Festival",
    summary: null,
    starts_at: "2026-09-01T00:00:00.000Z",
    ends_at: null,
    venue_name: null,
    is_free: true,
    destination_slug: "valladolid",
    cover_url: null,
    ...over,
  }) as never;

const place = (over: Record<string, unknown> = {}) =>
  ({
    id: "p1",
    slug: "cenote-zaci",
    name: "Cenote Zací",
    short_description: "Cenote urbano en el corazón de Valladolid.",
    type_slug: "cenote",
    type_label: "Cenote",
    destination_slug: "valladolid",
    destination_name: "Valladolid",
    zone_name: null,
    latitude: 20.69,
    longitude: -88.2,
    admission_kind: null,
    price_from: null,
    price_to: null,
    price_currency: null,
    visit_duration_minutes: null,
    best_time_to_visit: null,
    amenities: [],
    accessibility: [],
    categories: [],
    cover_url: null,
    filter_attributes: { place_type: ["cenote"] },
    ...over,
  }) as never;

const destination = (over: Record<string, unknown> = {}) =>
  ({
    id: "d1",
    region_slug: "oriente-maya",
    slug: "valladolid",
    name: "Valladolid",
    tagline: "Historia viva",
    hero_palette: "territorio",
    image_url: "/api/public/studio-media/destinos/valladolid.jpg",
    highlights: ["Centro histórico"],
    ...over,
  }) as never;

describe("G8-R1 · R1-A · contrato de listados (casos 1-9)", () => {
  test("1 · las ocho familias autorizadas están declaradas", () => {
    expect([...LISTING_FAMILY_IDS].sort()).toEqual(
      [
        "casas-de-vacaciones",
        // Familia genérica de empresas por categoría del CMS (cenotes, artesanías…).
        "empresas",
        "eventos",
        "experiencias",
        "hoteles",
        "lugares",
        "que-hacer",
        "restaurantes",
      ].sort(),
    );
    expect(LISTING_PUBLIC_CONTRACT_VERSION).toBe("1.1.0");
  });

  test("2 · cada familia declara ruta canónica y origen productivo real", () => {
    for (const id of LISTING_FAMILY_IDS) {
      const c = LISTING_FAMILY_CONTRACTS[id];
      expect(c.route.startsWith("/")).toBe(true);
      expect(["businesses", "events", "places", "editorial"]).toContain(c.source);
      expect(c.hero.title.length).toBeGreaterThan(0);
      expect(c.emptyMessage.length).toBeGreaterThan(0);
    }
  });

  test("3 · fail-closed: familia desconocida no produce plantilla inventada", () => {
    expect(isListingFamilyId("museos")).toBe(false);
    expect(listingFamilyContract("museos").id).toBe("hoteles");
    expect(listingFamilyContract(undefined).id).toBe("hoteles");
  });

  test("4 · sin feeds no se inventa contenido", () => {
    for (const id of LISTING_FAMILY_IDS) {
      const dto = emptyPublicListing(id);
      expect(dto.items).toEqual([]);
      expect(dto.provenance).toBe("real_reads");
    }
  });

  test("5 · los negocios se filtran por categoría y destino reales", () => {
    const dto = buildPublicListing({
      family: "hoteles",
      businesses: [business(), business({ id: "b2", category_slug: "restaurantes" })],
    });
    expect(dto.items).toHaveLength(1);
    expect(dto.items[0].name).toBe("Hotel Uno");

    const filtered = buildPublicListing({
      family: "hoteles",
      destino: "izamal",
      businesses: [business()],
    });
    expect(filtered.items).toHaveLength(0);
    expect(filtered.hero.title).toBe("Hoteles en Izamal");
    expect(filtered.emptyMessage).toContain("Izamal");
  });

  test("6 · eventos y editorial proyectan sus feeds reales", () => {
    const eventos = buildPublicListing({ family: "eventos", events: [event()] });
    expect(eventos.source).toBe("events");
    expect(eventos.items).toHaveLength(1);

    const queHacer = buildPublicListing({
      family: "que-hacer",
      destinations: [destination()],
      events: [event()],
    });
    expect(queHacer.source).toBe("editorial");
    expect(queHacer.items).toHaveLength(2);
    expect(queHacer.discoveryRails?.map((rail) => rail.id)).toEqual([
      "destinations",
      "events",
      "experiences",
      "places",
    ]);
    expect(queHacer.items[0].mediaUrl).toBe("/api/public/studio-media/destinos/valladolid.jpg");
    expect(queHacer.items[0].mediaAlt).toContain("Valladolid");
    expect(queHacer.hero.title).toBe("¿Qué hacer en el Oriente Maya de Yucatán?");
  });

  test("7 · el acceso desde Valladolid abre sólo sus experiencias reservables", () => {
    expect(experiencesCatalogHref("valladolid")).toBe("/experiencias?destino=valladolid");

    const queHacer = buildPublicListing({ family: "que-hacer", destino: "valladolid" });
    const rail = queHacer.discoveryRails?.find((item) => item.id === "experiences");
    expect(rail?.seeAllHref).toBe("/experiencias?destino=valladolid");
  });

  test("8 · el enlace de experiencias codifica el destino y conserva el acceso regional", () => {
    expect(experiencesCatalogHref("Río Lagartos")).toBe(
      "/experiencias?destino=R%C3%ADo%20Lagartos",
    );
    expect(experiencesCatalogHref()).toBe("/experiencias");
  });

  test("9 · lugares proyecta el feed real de points_of_interest", () => {
    const lugares = buildPublicListing({ family: "lugares", places: [place()] });
    expect(lugares.source).toBe("places");
    expect(lugares.items).toHaveLength(1);
    expect(lugares.items[0].entityKind).toBe("place");
    expect(lugares.items[0].href).toBe("/oriente-maya/valladolid/lugares/cenote-zaci");

    const filtrado = buildPublicListing({
      family: "lugares",
      destino: "izamal",
      places: [place()],
    });
    expect(filtrado.items).toHaveLength(0);
    expect(filtrado.hero.title).toBe("Lugares y sitios de interés en Izamal");
    expect(filtrado.emptyMessage).toContain("Izamal");

    // Sin feed no se inventa contenido (fail-closed).
    expect(buildPublicListing({ family: "lugares" }).items).toEqual([]);
  });
});
