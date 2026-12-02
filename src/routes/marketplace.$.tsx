/**
 * /marketplace/* — Splat 301 hacia el hub territorial.
 *
 * US-E3.3 · Retiro de código legacy. Antes existían rutas dedicadas
 * (`/marketplace/buscar`, `/marketplace/:slug`); ahora un único splat
 * resuelve todos los backlinks históricos:
 *  - Si el primer segmento coincide con una empresa publicada con
 *    destino/categoría, redirige 301 a su ruta canónica territorial.
 *  - En cualquier otro caso redirige 301 a `/oriente-maya`.
 */
import { createFileRoute, redirect } from "@tanstack/react-router";
import { getMarketplaceBusinessBySlug } from "@/lib/catalog/marketplace-reads.functions";
import { resolveCanonicalPath } from "@/lib/navigation";
import { destinationSearch, isExperienceCategory, withDestinationContext } from "@/lib/navigation/category-context";
import { experiencesCatalogHref } from "@/lib/listings/listing-public-contract";
import { resolvePublicBusinessCategory } from "@/lib/listings/listing-public-reads.functions";

export const Route = createFileRoute("/marketplace/$")({
  validateSearch: (search: Record<string, unknown>) => ({ ...destinationSearch(search), ...(typeof search.categoria === "string" && /^[a-z0-9-]+$/.test(search.categoria) ? { categoria: search.categoria } : {}) }),
  beforeLoad: async ({ params, search }) => {
    const splat = params._splat ?? "";
    const first = splat.split("/")[0] ?? "";
    if (first === "buscar" && search.categoria) {
      if (isExperienceCategory(search.categoria)) throw redirect({ href: experiencesCatalogHref(search.destino), code: 301 });
      const category = await resolvePublicBusinessCategory({ data: { categorySlug: search.categoria } });
      if (category) throw redirect({ href: search.destino ? `/oriente-maya/${search.destino}/${category.slug}` : `/oriente-maya/categoria/${category.slug}`, code: 301 });
    }
    if (first && first !== "buscar") {
      const business = await getMarketplaceBusinessBySlug({
        data: { slug: first },
      }).catch(() => null);
      if (business?.destination_slug && business?.category_slug) {
        throw redirect({
          href: resolveCanonicalPath({
            kind: "business",
            slug: business.slug,
            category: business.category_slug,
            destination: business.destination_slug,
          }),
          code: 301,
        });
      }
    }
    throw redirect({ href: withDestinationContext("/oriente-maya", search.destino), code: 301 });
  },
  component: () => null,
});
