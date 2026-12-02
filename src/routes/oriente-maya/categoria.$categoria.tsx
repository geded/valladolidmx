/**
 * Listado regional por categoría de empresas —
 * `/oriente-maya/categoria/:categoria`.
 *
 * Usa la ÚNICA plantilla Premium territorial aprobada
 * (`ListingPremiumSurfaceFromDTO` → `TerritorialListingReviewSurface`),
 * la misma de Hoteles. No crea superficie, tarjeta ni estética nueva.
 * Alcance: toda la región Oriente Maya, con filtro por destino real del CMS.
 */
import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { PublicShell } from "@/components/discovery";
import { buildPublicHead } from "@/lib/discovery/seo";
import { SITE } from "@/config/site";
import { ListingPremiumSurfaceFromDTO } from "@/components/listing-premium/ListingPremiumSurface";
import {
  getPublicBusinessCategoryListing,
  resolvePublicBusinessCategory,
} from "@/lib/listings/listing-public-reads.functions";
import { destinationSearch, isExperienceCategory, categoryAncestors } from "@/lib/navigation/category-context";
import { defineRouteContext } from "@/lib/context-engine";

export const Route = createFileRoute("/oriente-maya/categoria/$categoria")({
  validateSearch: destinationSearch,
  loaderDeps: ({ search }) => ({ destino: search.destino }),
  beforeLoad: ({ params, search }) => {
    if (isExperienceCategory(params.categoria)) throw redirect({ to: "/experiencias", search: search.destino ? { destino: search.destino } : {}, statusCode: 301 });
  },
  loader: async ({ params, deps }) => {
    const category = await resolvePublicBusinessCategory({
      data: { categorySlug: params.categoria },
    }).catch(() => null);
    if (!category) throw notFound();
    const dto = await getPublicBusinessCategoryListing({
      data: { categorySlug: category.slug, categoryLabel: category.label, destino: deps.destino ?? null },
    });
    return { category, dto };
  },
  head: ({ loaderData, params }) => {
    const label = loaderData?.category.label ?? params.categoria;
    return buildPublicHead({
      title: `${label} del Oriente Maya · ${SITE.name}`,
      description: `Empresas de ${label.toLowerCase()} publicadas en los destinos del Oriente Maya de Yucatán.`,
      path: `/oriente-maya/categoria/${params.categoria}`,
    });
  },
  component: CategoriaRegionalPage,
});

function CategoriaRegionalPage() {
  const { category, dto } = Route.useLoaderData();
  const label = category.label;

  return (
    <PublicShell
      contextDeclaration={defineRouteContext({ current: { kind: "category", slug: category.slug, label, href: dto.route }, ancestors: categoryAncestors(dto.destinationSlug, () => dto.destinationLabel ?? ""), inherit: [], canonical: dto.route })}
      useContextCrumbs
      crumbs={[{ label: "Oriente Maya", to: "/oriente-maya" }, { label }]}
      compactCrumbsOnMobile
    >
      <ListingPremiumSurfaceFromDTO
        dto={dto}
        titleOverride={dto.hero.title}
        subtitleOverride={dto.hero.subtitle}
        showAddToTrip
        showFavorite
        profileOverride={{
          breadcrumb: label,
          resultsTitle: dto.hero.title,
          itemLabel: label.toLowerCase(),
          searchPlaceholder: `Buscar ${label.toLowerCase()} por nombre o destino`,
          nearbyTitle: `Más ${label.toLowerCase()} en la región`,
          mapTitle: `${label} en el mapa del Oriente Maya`,
          filters: ["Destino", "Tipo", "Etiquetas"],
        }}
      />
    </PublicShell>
  );
}
