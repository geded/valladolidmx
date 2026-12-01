import { describe, expect, test } from "bun:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { experienceDetailsFacts } from "../../src/lib/experiences/experience-details";
import { businessContextBlock, type BusinessWhatsAppContext } from "../../src/lib/crm/whatsapp/business-rules";
import { normalizeMenuItems } from "../../src/lib/menu/menu-model";
import { retrieveConverseCandidates } from "../../src/lib/alux/converse-retrieval.server";
import { namedCatalogDestinationIds } from "../../src/lib/alux/converse-priority";

const metadata = { experience_details: {
  includes: ["Guía local", "Entrada al cenote"], excludes: ["Transporte"],
  languages: ["Español", "Inglés"], accessibility: ["Acceso con rampa"],
  meeting_point: "Recepción del cenote", what_to_bring: ["Traje de baño"],
  free_cancellation_hours: 24,
  itinerary: [{ title: "Recorrido guiado", minutes: 60 }],
} };

describe("Información editorial de experiencias compartida con Alux", () => {
  test("consulta las inclusiones y distingue el transporte excluido", () => {
    const facts = experienceDetailsFacts(metadata, "qué incluye y qué no incluye");
    expect(facts).toContain("Incluye (detalle): Guía local");
    expect(facts).toContain("No incluye (detalle): Transporte");
  });
  test("prioriza el punto de encuentro ante información general", () => {
    expect(experienceDetailsFacts(metadata, "punto de encuentro")[0]).toBe("Punto de encuentro: Recepción del cenote");
  });
  test("no oculta las exclusiones detrás de una lista larga de inclusiones", () => {
    const facts = experienceDetailsFacts({ experience_details: {
      includes: Array.from({ length: 15 }, (_, i) => `Servicio ${i}`), excludes: ["Transporte"],
    } }, "Qué no incluye");
    expect(facts[0]).toBe("No incluye (detalle): Transporte");
  });
  test("prioriza idiomas también en una pregunta en inglés", () => {
    expect(experienceDetailsFacts(metadata, "guide language").slice(0, 2)).toEqual(["Idioma del guía: Español", "Idioma del guía: Inglés"]);
  });
  test("conserva los 60 minutos de una parada editorial", () => {
    expect(experienceDetailsFacts(metadata, "ruta del recorrido")[0]).toBe("Paso: Recorrido guiado · 60 min");
  });
  test("no inventa datos ante metadata inválida o vacía", () => {
    expect(experienceDetailsFacts(null, "cancelación")).toEqual([]);
    expect(experienceDetailsFacts({ experience_details: { includes: 7 } }, "incluye")).toEqual([]);
  });
  test("no ofrece cancelación gratuita si la empresa declara no reembolsable", () => {
    const facts = experienceDetailsFacts({ experience_details: { free_cancellation_hours: 24, non_refundable: true } }, "cancelación");
    expect(facts).toEqual(["No admite cancelaciones ni reembolsos una vez pagada"]);
  });
});

const business = (over: Partial<BusinessWhatsAppContext> = {}): BusinessWhatsAppContext => ({
  businessId: "business-1", name: "Copalli Café", category: "Cafetería", destinationName: "Valladolid",
  tagline: null, description: null, address: null, mapsUrl: null, publicUrl: null,
  products: [], hours: [], faqs: [], ...over,
});
const presentation = { greeting: null, tone: "cercano" as const, highlights: null };

describe("Carta de la empresa en su contexto WhatsApp", () => {
  test("una bebida al final de la carta llega a los datos por su nombre y precio", () => {
    const menu = normalizeMenuItems([
      ...Array.from({ length: 73 }, (_, i) => ({ section: "Café", name: `Café ${i}`, priceAmount: 40 })),
      { section: "Bebidas frías", name: "Matcha frío", priceAmount: 85 },
    ]);
    const block = businessContextBlock(business({ menu }), presentation, "Quiero matcha frío");
    expect(menu.length).toBe(74);
    expect(block).toContain("Matcha frío · Precio: $85 MXN");
    expect(block.indexOf("Matcha frío")).toBeLessThan(block.indexOf("Café 0 ·"));
  });
  test("no entrega opciones desactivadas aunque se pregunten por su nombre", () => {
    const menu = normalizeMenuItems([{ section: "Café", name: "Latte agotado", priceAmount: 70, isAvailable: false }]);
    expect(businessContextBlock(business({ menu }), presentation, "Latte agotado")).not.toContain("Latte agotado");
  });
  test("no inventa precio y no mezcla la carta de otra empresa", () => {
    const menu = normalizeMenuItems([{ section: "Café", name: "Latte", priceAmount: null }]);
    const block = businessContextBlock(business({ menu }), presentation, "latte");
    expect(block).toContain("Café: Latte · sin precio publicado");
    expect(block).not.toContain("$0");
    expect(block).not.toContain("Yerbabuena");
  });
  test("el WhatsApp de empresa también recibe los detalles publicados de su producto", () => {
    const block = businessContextBlock(business({ products: [{
      name: "Recorrido", type: "experiencia", tagline: null, description: null,
      priceAmount: 600, priceCurrency: "MXN", directSaleCents: null,
      directSaleCurrency: null, durationMinutes: 120, experienceMetadata: metadata,
    }] }), presentation, "punto de encuentro");
    expect(block).toContain("Punto de encuentro: Recepción del cenote");
  });
});

type Row = Record<string, unknown>;
function catalogClient(status: string, additional: Record<string, Row[]> = {}) {
  const queries: string[] = [];
  const tables: Record<string, Row[]> = {
    destinations: [{ id: "destination-1", slug: "valladolid", name: "Valladolid", status: "published", deleted_at: null }],
    businesses: [{ id: "business-1", slug: "cenote", display_name: "Cenote", status: "published", deleted_at: null,
      destination_id: "destination-1", source_review_state: "approved", business_categories: { slug: "experiencias", name: "Experiencias" } }],
    products: [{ id: "product-1", slug: "recorrido", name: "Recorrido", status, deleted_at: null, business_id: "business-1",
      product_type: "experiencia", duration_minutes: 120, direct_sale_enabled: false, metadata }],
  };
  for (const [table, rows] of Object.entries(additional)) tables[table] = [...(tables[table] ?? []), ...rows];
  const from = (table: string) => {
    let rows = [...(tables[table] ?? [])];
    const chain = {
      select(columns: string) { queries.push(`${table}:${columns}`); return chain; },
      eq(key: string, value: unknown) { rows = rows.filter((r) => r[key] === value); return chain; },
      neq(key: string, value: unknown) { rows = rows.filter((r) => r[key] !== value); return chain; },
      is(key: string, value: unknown) { rows = rows.filter((r) => (r[key] ?? null) === value); return chain; },
      in(key: string, values: unknown[]) { rows = rows.filter((r) => values.includes(r[key])); return chain; },
      order() { return chain; }, or() { return chain; }, contains() { return chain; },
      limit(n: number) { rows = rows.slice(0, n); return chain; },
      range(start: number, end: number) { rows = rows.slice(start, end + 1); return chain; },
      maybeSingle() { return Promise.resolve({ data: rows[0] ?? null, error: null }); },
      then(resolve: (value: { data: Row[]; error: null }) => unknown) { return Promise.resolve({ data: rows, error: null }).then(resolve); },
    };
    return chain;
  };
  return { client: { from, rpc: async () => ({ data: [], error: null }) } as unknown as SupabaseClient, queries };
}

describe("Recuperación pública completa del producto", () => {
  test("una empresa nombrada en otro destino entra sin sustituir el destino abierto", async () => {
    const { client } = catalogClient("published", {
      destinations: [{ id: "destination-2", slug: "izamal", name: "Izamal", status: "published", deleted_at: null }],
      businesses: [{ id: "business-2", slug: "kinich", display_name: "Kinich", status: "published", deleted_at: null,
        destination_id: "destination-2", source_review_state: "approved", business_categories: { slug: "restaurantes", name: "Restaurantes" } }],
    });
    const result = await retrieveConverseCandidates(client, { destinationSlug: "valladolid", searchText: "Quiero ir a Kinich" });
    expect(result.destination?.slug).toBe("valladolid");
    const kinich = result.candidates.find((c) => c.entityId === "business-2");
    expect(kinich?.destinationSlug).toBe("izamal");
    expect(kinich?.scope).toBe("nearby");
  });
  test("encuentra el destino de la empresa nombrada sin una página territorial abierta", async () => {
    const { client } = catalogClient("published");
    const result = await retrieveConverseCandidates(client, { destinationSlug: null, searchText: "Quiero visitar Cenote" });
    expect(result.destination?.slug).toBe("valladolid");
    expect(result.candidates.some((c) => c.entityId === "business-1")).toBe(true);
  });
  test("no inventa un territorio para una empresa que no está publicada", async () => {
    const { client } = catalogClient("published");
    const result = await retrieveConverseCandidates(client, { destinationSlug: null, searchText: "Empresa desconocida" });
    expect(result.destination).toBeNull();
  });
  test("los detalles guardados llegan a los hechos de Alux y no se marca accesibilidad como ausente", async () => {
    const { client, queries } = catalogClient("published");
    const result = await retrieveConverseCandidates(client, { destinationSlug: "valladolid", searchText: "punto de encuentro" });
    const product = result.candidates.find((c) => c.entityId === "product-1");
    expect(product?.facts.some((f) => f.text === "Punto de encuentro: Recepción del cenote")).toBe(true);
    expect(product?.unavailable).not.toContain("accesibilidad");
    const detailReads = queries.filter((q) => q.startsWith("products:") && q.includes("description"));
    expect(detailReads.length).toBeGreaterThan(0);
    expect(detailReads.every((q) => q.includes("metadata"))).toBe(true);
  });
  test("los nuevos datos no vuelven recomendable un producto en borrador", async () => {
    const { client } = catalogClient("draft");
    const result = await retrieveConverseCandidates(client, { destinationSlug: "valladolid", searchText: "punto de encuentro" });
    expect(result.candidates.some((c) => c.entityId === "product-1")).toBe(false);
  });
});

describe("Identificación territorial por nombre publicado", () => {
  test("identifica productos distintos entre destinos", () => {
    expect(namedCatalogDestinationIds("Quiero Recorrido guiado y Cena maya", [
      { name: "Recorrido guiado", destinationId: "valladolid" },
      { name: "Cena maya", destinationId: "izamal" },
    ])).toEqual(["valladolid", "izamal"]);
  });
  test("no adivina el destino de un nombre duplicado", () => {
    expect(namedCatalogDestinationIds("Visitar Aurora", [
      { name: "Aurora", destinationId: "valladolid" },
      { name: "Aurora", destinationId: "izamal" },
    ])).toEqual([]);
  });
  test("no confunde parte de una palabra con una empresa", () => {
    expect(namedCatalogDestinationIds("Copallito", [{ name: "Copalli Café", destinationId: "valladolid" }])).toEqual([]);
  });
});