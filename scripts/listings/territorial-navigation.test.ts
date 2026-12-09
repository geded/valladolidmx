import { describe, expect, it } from "vitest";
import { destinationSearch, isExperienceCategory, withDestinationContext, destinationFromLocation } from "@/lib/navigation/category-context";
import { resolveContext, resolvedContextKey } from "@/lib/context-engine/resolver";
import {
  buildPublicListing,
  experiencesCatalogHref,
  isCenotePlace,
  mergeListingCards,
  scopedListingCatalogHref,
} from "@/lib/listings/listing-public-contract";
import type { MarketplaceBusinessCard } from "@/lib/catalog/marketplace-reads.functions";
import type { PublicPlaceCard } from "@/lib/places/place-public-contract";
import type { TourismCardVM } from "@/components/experience-builder/tourism-card/TourismCard";

const business = (id: string, destination_slug = "valladolid"): MarketplaceBusinessCard => ({
  id, slug: id, display_name: id, tagline: null, destination_slug, category_slug: "cenotes", verified: false, cover_url: null,
} as MarketplaceBusinessCard);
const place = (id: string, destination_slug = "valladolid", type_slug = "cenote"): PublicPlaceCard => ({
  id, slug: id, name: id, short_description: null, type_slug, type_label: "Cenote", attraction_family: "tangible", destination_slug, destination_name: destination_slug,
  zone_name: null, zone_slug: null, latitude: null, longitude: null, admission_kind: null, price_from: null, price_to: null, price_currency: null, visit_duration_minutes: null, best_time_to_visit: null, amenities: [], accessibility: [], categories: [], cover_url: null, filter_attributes: {},
});
const product = (id: string, destinationSlug: string) => ({ id, name: id, entityKind: "experience", href: `/producto/${id}`, destinationSlug } as TourismCardVM & { destinationSlug: string });

describe("continuidad de catálogos territoriales", () => {
  it("Inicio y Oriente Maya sin filtro no heredan un destino anterior", () => {
    expect(destinationFromLocation("/", {})).toBe(null);
    expect(destinationFromLocation("/oriente-maya", {})).toBe(null);
    expect(destinationFromLocation("/oriente-maya/categoria/cenotes", {})).toBe(null);
    expect(destinationFromLocation("/oriente-maya/destinos", {})).toBe(null);
  });
  it("la ficha usa su destino real y un nuevo destino sustituye al anterior", () => {
    expect(destinationFromLocation("/oriente-maya/izamal/hoteles/hotel", { destino: "valladolid" })).toBe("izamal");
    expect(destinationFromLocation("/experiencias", { destino: "valladolid" })).toBe("valladolid");
    expect(destinationFromLocation("/experiencias", { destino: "izamal" })).toBe("izamal");
  });
  it("cada sección conserva Valladolid o Izamal sin reiniciar el recorrido", () => {
    for (const path of ["/hoteles", "/restaurantes", "/experiencias", "/eventos", "/rutas", "/lugares", "/que-hacer", "/promociones", "/casas-de-vacaciones", "/oriente-maya/categoria/cenotes"]) {
      expect(withDestinationContext(path, "valladolid")).toBe(`${path}?destino=valladolid`);
      expect(withDestinationContext(path, "izamal")).toBe(`${path}?destino=izamal`);
      expect(withDestinationContext(path, null)).toBe(path);
    }
  });
  it("entrar a Oriente Maya recupera el alcance regional", () => {
    expect(withDestinationContext("/oriente-maya", "valladolid")).toBe("/oriente-maya");
  });
  it("conserva tema, ancla, destino explícito y las entradas regionales deliberadas", () => {
    expect(withDestinationContext("/experiencias?tema=cenotes#resultados", "valladolid")).toBe("/experiencias?tema=cenotes&destino=valladolid#resultados");
    expect(withDestinationContext("/experiencias?destino=izamal", "valladolid")).toBe("/experiencias?destino=izamal");
    expect(withDestinationContext("/experiencias", "valladolid", true)).toBe("/experiencias");
    expect(withDestinationContext("//external.example/experiencias", "valladolid")).toBe("//external.example/experiencias");
  });
  it("el contexto declarado de una entidad nunca es sustituido por Izamal previo", () => {
    const result = resolveContext({ declaration: { current: { kind: "product", slug: "recorrido", label: "Recorrido", href: "/producto/recorrido" }, canonical: "/producto/recorrido", ancestors: [ { kind: "destination", slug: "valladolid", label: "Valladolid", href: "/oriente-maya/valladolid" }, { kind: "business", slug: "zazil-tunich", label: "Zazil Tunich", href: "/oriente-maya/valladolid/cenotes/zazil-tunich" } ], inherit: [] }, previous: { from: { kind: "category", slug: "hoteles", label: "Hoteles", href: "/hoteles?destino=izamal" }, ancestors: [{ kind: "destination", slug: "izamal", label: "Izamal", href: "/oriente-maya/izamal" }], at: Date.now() } });
    expect(result.context.destination?.slug).toBe("valladolid");
    expect(result.context.parent?.slug).toBe("zazil-tunich");
  });
  it("Alux y menú reciben el cambio de destino aunque la página siga siendo Experiencias", () => {
    const context = (slug: string) => resolveContext({ declaration: { current: { kind: "category", slug: "experiencias", label: "Experiencias", href: "/experiencias" }, canonical: "/experiencias", ancestors: [{ kind: "destination", slug, label: slug, href: `/oriente-maya/${slug}` }], inherit: [] } }).context;
    expect(context("valladolid").canonical).toBe(context("izamal").canonical);
    expect(resolvedContextKey(context("valladolid"))).not.toBe(resolvedContextKey(context("izamal")));
    expect(resolvedContextKey(context("valladolid"))).toBe(resolvedContextKey(context("valladolid")));
  });
  it("admite destino y el enlace anterior destination sin ignorar Valladolid", () => {
    expect(destinationSearch({ destino: "valladolid" })).toEqual({ destino: "valladolid" });
    expect(destinationSearch({ destination: "valladolid" })).toEqual({ destino: "valladolid" });
    expect(destinationSearch({ destino: "izamal", destination: "valladolid" })).toEqual({ destino: "izamal" });
    expect(destinationSearch({ destino: "../auth" })).toEqual({});
  });
  it("las tres entradas anteriores de experiencias usan el catálogo reservable", () => {
    expect(["experiencias", "experiencias-tours", "tours"].map(isExperienceCategory)).toEqual([true, true, true]);
    expect(isExperienceCategory("cenotes")).toBe(false);
    expect(experiencesCatalogHref("valladolid")).toBe("/experiencias?destino=valladolid");
    expect(experiencesCatalogHref("chichen-itza")).toBe("/experiencias?destino=chichen-itza");
  });
  it("Qué hacer y Eventos conservan el destino activo en sus catálogos existentes", () => {
    expect(scopedListingCatalogHref("que-hacer", "valladolid")).toBe(
      "/que-hacer?destino=valladolid",
    );
    expect(scopedListingCatalogHref("eventos", "izamal")).toBe("/eventos?destino=izamal");
    expect(scopedListingCatalogHref("que-hacer")).toBe("/que-hacer");
    expect(scopedListingCatalogHref("eventos", null)).toBe("/eventos");
  });
  it("Lugares incluye los cenotes empresariales del destino sin convertir sus fichas", () => {
    const dto = buildPublicListing({ family: "lugares", destino: "valladolid", places: [place("zaci"), place("ik-kil", "chichen-itza")], businesses: [business("xcanahaltun"), business("chukum"), business("palomitas"), business("otro", "izamal")] });
    expect(dto.items.map((i) => i.id).sort()).toEqual(["chukum", "palomitas", "xcanahaltun", "zaci"]);
    expect(dto.items.find((i) => i.id === "zaci")?.href).toBe("/oriente-maya/valladolid/lugares/zaci");
    expect(dto.items.find((i) => i.id === "chukum")?.href).toBe("/oriente-maya/valladolid/cenotes/chukum");
  });
  it("Cenotes se clasifica por tipo o categoría declarados, no por nombre", () => {
    expect(isCenotePlace(place("agua"))).toBe(true);
    expect(isCenotePlace({ ...place("otro", "valladolid", "otro"), categories: [{ slug: "cenotes", name: "Cenotes" }] })).toBe(true);
    expect(isCenotePlace(place("cenote-en-el-nombre", "valladolid", "museo"))).toBe(false);
  });
  it("no repite una misma ficha pero conserva entidades distintas con el mismo nombre", () => {
    const a = product("uno", "valladolid");
    expect(mergeListingCards([a], [a, { ...product("dos", "valladolid"), name: a.name }]).map((c) => c.id)).toEqual(["uno", "dos"]);
  });
  it("Qué hacer ofrece productos reservables y excluye otras regiones del destino activo", () => {
    const dto = buildPublicListing({ family: "que-hacer", destino: "valladolid", businesses: [business("chukum"), business("lejano", "izamal")], experienceCards: [product("recorrido", "valladolid"), product("otra-experiencia", "izamal")], places: [place("zaci")] });
    expect(dto.discoveryRails?.find((r) => r.id === "experiences")?.items.map((i) => i.id)).toEqual(["recorrido"]);
    expect(dto.discoveryRails?.find((r) => r.id === "experiences")?.seeAllHref).toBe("/experiencias?destino=valladolid");
    expect(dto.discoveryRails?.find((r) => r.id === "events")?.seeAllHref).toBe("/eventos?destino=valladolid");
    expect(dto.discoveryRails?.find((r) => r.id === "places")?.items.map((i) => i.id)).toEqual(["zaci", "chukum"]);
    expect(dto.items.some((i) => i.id === "lejano" || i.id === "otra-experiencia")).toBe(false);
  });
  it("un destino sin productos no hereda las experiencias de Valladolid", () => {
    const dto = buildPublicListing({ family: "que-hacer", destino: "izamal", experienceCards: [product("recorrido", "valladolid")] });
    expect(dto.items).toEqual([]);
    expect(dto.discoveryRails?.find((r) => r.id === "experiences")?.items).toEqual([]);
  });
});