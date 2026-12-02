import { createFileRoute } from "@tanstack/react-router";
import { PublicShell } from "@/components/discovery";
import { buildPublicHead } from "@/lib/discovery/seo";
import { SITE } from "@/config/site";
import { getExperiencesListing } from "@/lib/experiences/experience-public-reads.functions";
import {
  categoryAncestors,
  destinationSearch,
  withDestinationContext,
} from "@/lib/navigation/category-context";
import {
  publishedDestinationsQueryOptions,
  useDestinationLabel,
} from "@/lib/destinations/destination-labels";
import { defineRouteContext, type RouteContextDeclaration } from "@/lib/context-engine";
import { ExperiencesListingSurface } from "@/components/experience-premium/ExperiencesListingSurface";
import { getPublishedCompositionBySlug } from "@/lib/experience-builder/public-reads.functions";
import {
  experienceCatalogConfig,
  experienceCatalogHero,
} from "@/lib/experiences/experience-catalog-hero";
import {
  experienceFacetSearch,
  readExperienceFacetSelection,
} from "@/lib/experiences/experience-attributes";

/**
 * H-02 · I5 — Declaración de contexto (patrón I4).
 * El filtro editorial `?tema=` NO participa en el contexto jerárquico
 * (no es una entidad territorial ni una categoría). Sigue reflejándose
 * únicamente en el breadcrumb legacy como etiqueta hoja.
 */
function buildExperienciasContext(
  destino: string | undefined,
  destinationLabel: (slug: string) => string,
): RouteContextDeclaration {
  const explicitAncestors = categoryAncestors(destino, destinationLabel);
  return defineRouteContext({
    current: {
      kind: "category",
      slug: "experiencias",
      label: "Experiencias",
      href: withDestinationContext("/experiencias", destino),
    },
    ancestors: explicitAncestors,
    inherit: [],
    canonical: "/experiencias",
  });
}

export const Route = createFileRoute("/experiencias")({
  validateSearch: (search: Record<string, unknown>) => ({
    ...destinationSearch(search),
    ...(typeof search.tema === "string" ? { tema: search.tema } : {}),
    ...experienceFacetSearch(readExperienceFacetSelection(search.filtros)),
  }),
  loaderDeps: ({ search }) => ({ destino: search.destino }),
  loader: async ({ deps, context }) => {
    // Lote 3B — Nombres de destino reales disponibles en SSR.
    await context.queryClient.ensureQueryData(publishedDestinationsQueryOptions).catch(() => []);
    const [listing, composition] = await Promise.all([
      getExperiencesListing({ data: { destino: deps.destino ?? null } }),
      getPublishedCompositionBySlug({ data: { slug: "experiencias" } }),
    ]);
    return {
      ...listing,
      catalogHero: experienceCatalogHero(experienceCatalogConfig(composition?.snapshot)),
    };
  },
  head: () =>
    buildPublicHead({
      title: `Experiencias · ${SITE.name}`,
      description:
        "Vivencias auténticas con comunidades, cocineros y guías locales del Oriente Maya.",
      path: "/experiencias",
    }),
  component: ExperienciasRoute,
});

function ExperienciasRoute() {
  const destinationLabel = useDestinationLabel();
  const { dto, axes, valueLabels, catalogHero } = Route.useLoaderData();
  const { destino, tema } = Route.useSearch();
  const humanTema = tema ? tema.replace(/-/g, " ") : null;
  const contextDeclaration = buildExperienciasContext(destino, destinationLabel);
  const legacyCrumbs = [
    { label: "Experiencias", to: "/experiencias" },
    ...(destino ? [{ label: destinationLabel(destino) }] : []),
    ...(humanTema && !destino ? [{ label: humanTema }] : []),
  ];
  const titleOverride = !destino && humanTema ? `Experiencias · ${humanTema}` : null;
  const heroDto = titleOverride ? { ...dto, hero: { ...dto.hero, title: titleOverride } } : dto;
  return (
    <PublicShell
      crumbs={legacyCrumbs}
      contextDeclaration={contextDeclaration}
      useContextCrumbs={!humanTema || !!destino}
      compactCrumbsOnMobile
    >
      <ExperiencesListingSurface
        dto={heroDto}
        theme={tema ?? null}
        attributeAxes={axes}
        attributeValueLabels={valueLabels}
        heroMedia={catalogHero.media}
        heroCredit={catalogHero.credit}
      />
    </PublicShell>
  );
}
