import { ExperiencePremiumSurface } from "@/components/experience-premium/ExperiencePremiumSurface";
import { buildExperienceVMFromProduct } from "@/components/experience-premium/experience-premium-vm";
import { TourismAluxPanel } from "@/components/alux/TourismAluxPanel";
/**
 * /producto/$slug — Ficha pública SSR de un producto (US-R3 · Sub-ola 2.3a).
 *
 * Lectura read-only vía `getMarketplaceProductBySlug`. `head()` emite
 * título, descripción, canonical, og:image (portada) y JSON-LD
 * Product completo (image, offers.price, offers.availability, brand
 * derivada de la empresa oferente).
 *
 * La ruta carga además la Plantilla Madre `__tpl_product__` publicada.
 * Si por cualquier razón la composición no existe, cae al fallback
 * `<ProductSurface />` monolítico — el usuario NUNCA ve pantalla vacía.
 */
import { createFileRoute, notFound } from "@tanstack/react-router";
import { PublicShell } from "@/components/discovery";
import { buildPublicHead } from "@/lib/discovery/seo";
import { SITE } from "@/config/site";
import {
  getMarketplaceProductBySlug,
  type MarketplaceProductDetail,
} from "@/lib/catalog/marketplace-reads.functions";
import { getPublishedCompositionBySlug } from "@/lib/experience-builder/public-reads.functions";
import { CompositionRenderer } from "@/lib/experience-builder/composition-renderer";
import { bindProductRoute } from "@/lib/experience-builder/canonical-entity-binding";
import { usesPremiumProductSurface } from "@/lib/experience-builder/canonical-entity-resolver";
import {
  ProductSurface,
  ProductSurfaceContractBoundary,
  ProductSurfaceProvider,
} from "@/components/surfaces/ProductSurface";
import { getOmxdsSurfaceContractsFlag } from "@/lib/omxds/surfaces/surface-contracts-flag.server";
import {
  ContextEngineProvider,
  defineRouteContext,
  type RouteContextDeclaration,
} from "@/lib/context-engine";
import { resolveCanonicalPath } from "@/lib/navigation";
import { DISCOVERY_ORIGIN } from "@/lib/discovery/seo";
import { friendlyError } from "@/lib/ui/friendly-error";

function humanizeSlug(slug: string): string {
  return slug
    .split("-")
    .map((s) => (s ? s[0].toUpperCase() + s.slice(1) : s))
    .join(" ");
}

/**
 * H-02 · I6 — Declaración de contexto de la ficha de producto.
 *
 * · `inherit: ["region","destination","category"]` enriquece el
 *   breadcrumb cuando el usuario llega desde una categoría o destino.
 * · `kindDefaults` reconstruye el breadcrumb territorial oficial
 *   ("Inicio › Destino › Categoría › Empresa › Producto") en el
 *   acceso directo cuando la empresa tiene destino y categoría
 *   publicados. Sólo cae al breadcrumb legacy con "Marketplace"
 *   cuando la empresa aún no está asignada territorialmente.
 * · `canonical` = URL territorial si existe; si no, ruta legacy.
 */
function buildProductContext(p: MarketplaceProductDetail): RouteContextDeclaration {
  const destSlug = p.business.destination_slug;
  const catSlug = p.business.category_slug;
  const hasTerritorial = Boolean(destSlug && catSlug);
  const canonical = hasTerritorial
    ? resolveCanonicalPath({
        kind: "product",
        slug: p.slug,
        business: p.business.slug,
        category: catSlug,
        destination: destSlug,
      })
    : `/producto/${p.slug}`;
  const businessHref = hasTerritorial
    ? resolveCanonicalPath({
        kind: "business",
        slug: p.business.slug,
        category: catSlug,
        destination: destSlug,
      })
    : `/marketplace/${p.business.slug}`;
  const entityAncestors = hasTerritorial
    ? [
        { kind: "region" as const, slug: "oriente-maya", label: "Oriente Maya", href: "/oriente-maya" },
        {
          kind: "destination" as const,
          slug: destSlug,
          label: humanizeSlug(destSlug),
          href: resolveCanonicalPath({ kind: "destination", slug: destSlug }),
        },
        {
          kind: "category" as const,
          slug: catSlug,
          label: humanizeSlug(catSlug),
          href: resolveCanonicalPath({
            kind: "category",
            slug: catSlug,
            destination: destSlug,
          }),
        },
        {
          kind: "business" as const,
          slug: p.business.slug,
          label: p.business.display_name,
          href: businessHref,
        },
      ]
    : [
        { kind: "marketplace" as const, label: "Catálogo", href: "/oriente-maya" },
        {
          kind: "business" as const,
          slug: p.business.slug,
          label: p.business.display_name,
          href: `/marketplace/${p.business.slug}`,
        },
      ];
  return defineRouteContext({
    current: {
      kind: "product",
      slug: p.slug,
      label: p.name,
      href: canonical,
    },
    ancestors: entityAncestors,
    inherit: [],
    canonical,
  });
}

export const Route = createFileRoute("/producto/$slug")({
  loader: async ({ params }) => {
    const product = await getMarketplaceProductBySlug({ data: { slug: params.slug } });
    if (!product) throw notFound();
    const [composition, surfaceContractsEnabled] = await Promise.all([
      getPublishedCompositionBySlug({
        data: { slug: "__tpl_product__" },
      }).catch(() => null),
      getOmxdsSurfaceContractsFlag().catch(() => false),
    ]);
    // G8-R1-C2 · Resolutor canónico (experiencia · tour · producto genérico).
    const canonicalBinding = bindProductRoute({
      productId: product.id,
      productType: product.product_type,
    });
    return { product, composition, surfaceContractsEnabled, canonicalBinding };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [] };
    const p: MarketplaceProductDetail = loaderData.product;
    const title = `${p.name} · ${p.business.display_name} — ${SITE.name}`;
    const description =
      p.tagline ||
      p.description.slice(0, 160) ||
      `${p.name} en ${p.business.display_name}, publicado en ${SITE.name}.`;
    const cover = p.cover_url ?? undefined;
    const offers: Record<string, unknown> = {
      "@type": "Offer",
      priceCurrency: p.price_currency || "MXN",
      availability: p.requires_availability
        ? "https://schema.org/PreOrder"
        : "https://schema.org/InStock",
      url: `${SITE.url}/producto/${p.slug}`,
    };
    if (p.price_amount !== null) offers.price = Number(p.price_amount);

    const jsonLd: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: p.name,
      description,
      sku: p.slug,
      url: `${SITE.url}/producto/${p.slug}`,
      brand: {
        "@type": "Organization",
        name: p.business.display_name,
        url: `${SITE.url}/marketplace/${p.business.slug}`,
      },
      offers,
    };
    if (cover) jsonLd.image = cover;
    if (p.reviews.length > 0) {
      const avg = p.reviews.reduce((s, r) => s + Number(r.rating || 0), 0) / p.reviews.length;
      jsonLd.aggregateRating = {
        "@type": "AggregateRating",
        ratingValue: Math.round(avg * 10) / 10,
        reviewCount: p.reviews.length,
      };
    }

    const head = buildPublicHead({
      title,
      description,
      path: `/producto/${p.slug}`,
      ogType: "product",
      ogImage: cover,
      jsonLd: [jsonLd],
    });

    // Sub-ola N2.3 · Fase 1 — Canonicalización territorial.
    // Cuando la empresa oferente tiene destino y categoría publicados,
    // el canonical y el `og:url` apuntan a la URL territorial oficial.
    // La ruta legacy sigue 200 OK; NO se emite ningún 301 en esta fase.
    const destSlug = p.business.destination_slug;
    const catSlug = p.business.category_slug;
    if (destSlug && catSlug) {
      const territorialPath = resolveCanonicalPath({
        kind: "product",
        slug: p.slug,
        business: p.business.slug,
        category: catSlug,
        destination: destSlug,
      });
      const territorialUrl = `${DISCOVERY_ORIGIN}${territorialPath}`;
      for (const link of head.links) {
        if (link.rel === "canonical") link.href = territorialUrl;
      }
      for (const m of head.meta) {
        if (m.property === "og:url") m.content = territorialUrl;
      }
    }
    return head;
  },
  component: MarketplaceProductPage,
  errorComponent: ({ error }) => (
    <PublicShell
      title="Producto no disponible"
      crumbs={[{ label: "Catálogo", to: "/oriente-maya" }, { label: "—" }]}
    >
      <p className="text-sm text-muted-foreground">
        {friendlyError(error)}
      </p>
    </PublicShell>
  ),
  notFoundComponent: () => (
    <PublicShell
      title="Producto no encontrado"
      crumbs={[{ label: "Catálogo", to: "/oriente-maya" }, { label: "—" }]}
    >
      <p className="text-sm text-muted-foreground">No publicamos ese producto todavía.</p>
    </PublicShell>
  ),
});

function MarketplaceProductPage() {
  const { product, composition, surfaceContractsEnabled, canonicalBinding } = Route.useLoaderData();
  const declaration = buildProductContext(product);
  /* Ficha canónica de Experiencia: familia `experience` / `tour` del
     resolutor canónico ⇒ superficie oficial de Experiencia. El resto de
     productos conserva íntegra su ruta de render actual. */
  const isExperience =
    canonicalBinding.family === "experience" ||
    canonicalBinding.family === "tour" ||
    usesPremiumProductSurface(product.product_type);
  if (isExperience) {
    const vm = buildExperienceVMFromProduct(product);
    return (
      <ContextEngineProvider declaration={declaration}>
        <PublicShell useContextCrumbs compactCrumbsOnMobile>
          <ExperiencePremiumSurface
            vm={vm}
            aluxSlot={
              <TourismAluxPanel
                title="¿Esta experiencia encaja en tu viaje?"
                description="Alux la compara con tu contexto y la guarda en Mi Viaje."
                task={`Ayúdame a decidir si la experiencia "${vm.name}" encaja en mi viaje por el Oriente Maya.`}
                prompts={["Con niños", "Medio día", "Cerca del centro", "Naturaleza"]}
                selection={{ entityRef: `product:${product.id}`, title: vm.name }}
              />
            }
          />
        </PublicShell>
      </ContextEngineProvider>
    );
  }
  return (
    <ContextEngineProvider declaration={declaration}>
      <ProductSurfaceProvider product={product}>
        <ProductSurfaceContractBoundary
          enabled={surfaceContractsEnabled || canonicalBinding.surface === "premium"}
          product={product}
          legacy={
            composition ? <CompositionRenderer tree={composition.snapshot} /> : <ProductSurface />
          }
        />
      </ProductSurfaceProvider>
    </ContextEngineProvider>
  );
}
