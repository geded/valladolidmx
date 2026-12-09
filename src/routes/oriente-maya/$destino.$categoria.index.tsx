/**
 * /oriente-maya/{destino}/{categoria} — Ficha territorial de Categoría
 * en Destino (Navigation Blueprint v1.0 · Sub-ola N2.1).
 *
 * Sub-ola N2.1 · alcance intencional:
 *  - Rutas base con resolver territorial + canonical self-referencial.
 *  - Breadcrumbs y `head()` completos vía Navigation Contract (N1).
 *  - Superficie mínima coherente (listado editorial de empresas).
 *  - No se toca aún UX profunda ni composición de EB — llega en N2.2.
 *  - No se activan redirects 301 (Fase 2 de N2.3, previa validación).
 */
import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { PublicShell } from "@/components/discovery";
import { buildPublicHead, collectionPageJsonLd, placeId } from "@/lib/discovery/seo";
import { SITE } from "@/config/site";
import {
  resolveTerritorialPath,
  resolutionToNavigationContext,
} from "@/lib/navigation/territorial-resolver.functions";
import { buildBreadcrumbs, navigationContextToDeclaration } from "@/lib/navigation";
import { ContextEngineProvider } from "@/lib/context-engine";
import {
  listMarketplaceBusinesses,
  type MarketplaceBusinessCard,
} from "@/lib/catalog/marketplace-reads.functions";
import { getCategoryRelated } from "@/lib/catalog/category-related.functions";
import {
  CategorySurfaceRelatedProvider,
  type CategorySurfaceRelatedValue,
} from "@/components/surfaces/CategorySurface";
import { ExperienceRelatedCollectionBlock } from "@/components/experience-builder/blocks/experience-related-collection/ExperienceRelatedCollectionBlock";
import { ListingPremiumSurfaceFromDTO } from "@/components/listing-premium/ListingPremiumSurface";
import {
  buildPublicListing,
  configurePublicDiscoveryRails,
  listingFamilyContract,
  isListingFamilyId,
  scopedListingCatalogHref,
  type ListingFamilyId,
} from "@/lib/listings/listing-public-contract";
import { getPublicListing, getPublicBusinessCategoryListing } from "@/lib/listings/listing-public-reads.functions";
import { isExperienceCategory } from "@/lib/navigation/category-context";
import { getListingFamilyTaxonomy } from "@/lib/listings/listing-family-taxonomy.functions";
import { getPublishedCompositionBySlug } from "@/lib/experience-builder/public-reads.functions";

const CANONICAL_LISTING_FAMILIES: Partial<Record<string, ListingFamilyId>> = {
  hoteles: "hoteles",
  hospedaje: "hoteles",
  restaurantes: "restaurantes",
  gastronomia: "restaurantes",
  experiencias: "experiencias",
  "experiencias-tours": "experiencias",
  tours: "experiencias",
  eventos: "eventos",
  lugares: "lugares",
  "casas-de-vacaciones": "casas-de-vacaciones",
  "casas-vacacionales": "casas-de-vacaciones",
  "que-hacer": "que-hacer",
};

export const Route = createFileRoute("/oriente-maya/$destino/$categoria/")({
  beforeLoad: ({ params }) => {
    if (isExperienceCategory(params.categoria)) throw redirect({ to: "/experiencias", search: { destino: params.destino }, statusCode: 301 });
  },
  loader: async ({ params }) => {
    const resolution = await resolveTerritorialPath({
      data: { destino: params.destino, categoria: params.categoria },
    });
    if (resolution.reason === "destination_not_found") throw notFound();
    if (resolution.reason === "category_not_found") {
      // Estas familias no dependen de una categoría empresarial para existir.
      // Redirección temporal: una futura categoría CMS puede recuperar la URL.
      if (params.categoria === "que-hacer" || params.categoria === "eventos") {
        throw redirect({
          href: scopedListingCatalogHref(params.categoria, params.destino),
          code: 302,
        });
      }
      throw notFound();
    }
    // Listado de empresas por dest+cat (filtrado defensivo cliente,
    // fuente única de verdad ya validada por el resolver).
    const [businesses, familyTaxonomy] = await Promise.all([
      listMarketplaceBusinesses().catch(() => [] as MarketplaceBusinessCard[]),
      getListingFamilyTaxonomy().catch(() => ({ available: false as const, taxonomy: {} })),
    ]);
    const items: MarketplaceBusinessCard[] = businesses.filter(
      (b: MarketplaceBusinessCard) =>
        b.destination_slug === params.destino && b.category_slug === params.categoria,
    );
    // E2 · US-E2.3 — Related Collection para superficie Categoría.
    // Fallback silencioso: el bloque se oculta si no hay datos.
    const cmsFamily = Object.entries(familyTaxonomy.taxonomy).find(
      ([candidate, slugs]) =>
        isListingFamilyId(candidate) && slugs?.includes(params.categoria.toLowerCase()),
    )?.[0];
    const resolvedFamily: ListingFamilyId | null = familyTaxonomy.available
      ? isListingFamilyId(cmsFamily)
        ? cmsFamily
        : null
      : (CANONICAL_LISTING_FAMILIES[params.categoria] ?? null);
    // Autoridad única: toda categoría empresarial publicada usa la plantilla
    // Premium aprobada. Sin familia declarada en CMS, se resuelve con la
    // familia genérica de empresas; nunca se degrada a un render anterior.
    const family: ListingFamilyId = resolvedFamily ?? "empresas";
    const isGenericBusinessFamily = family === "empresas";
    const premiumListingPromise =
      params.categoria === "cenotes"
        ? getPublicBusinessCategoryListing({ data: { categorySlug: params.categoria, categoryLabel: resolution.category?.label ?? params.categoria, destino: params.destino } })
        : listingFamilyContract(family).source === "businesses"
        ? Promise.resolve(
            buildPublicListing({
              family,
              destino: params.destino,
              businesses,
              categorySlugs: [params.categoria],
            }),
          )
        : getPublicListing({ data: { family, destino: params.destino } }).catch(() => null);
    const [relatedRaw, premiumListingRaw, queHacerComposition] = await Promise.all([
      getCategoryRelated({
        data: {
          destinationSlug: params.destino,
          categorySlug: params.categoria,
        },
      }).catch(() => null),
      premiumListingPromise,
      family === "que-hacer"
        ? getPublishedCompositionBySlug({ data: { slug: "que-hacer" } }).catch(() => null)
        : Promise.resolve(null),
    ]);
    const railNode = queHacerComposition?.snapshot.root.children.find(
      (candidate) => candidate.type === "vmx.listing.premium-g5" && !candidate.hidden,
    );
    const premiumListing = premiumListingRaw
      ? configurePublicDiscoveryRails(premiumListingRaw, railNode?.config.discovery_rails)
      : null;
    // Las tarjetas de "Sigue descubriendo" deben usar la MISMA portada
    // acreditada del CMS que el listado Premium. La lectura relacionada
    // no la trae, así que se reutiliza la portada ya resuelta por la
    // lectura canónica de empresas. Sin portada acreditada, fail-closed.
    const coverBySlug = new Map(
      businesses.map((b: MarketplaceBusinessCard) => [b.slug, b.cover_url ?? null]),
    );
    const withCover = (list: MarketplaceBusinessCard[]) =>
      list.map((b) => ({ ...b, cover_url: b.cover_url ?? coverBySlug.get(b.slug) ?? null }));
    const related = relatedRaw
      ? {
          otherCategoriesInDestination: withCover(relatedRaw.otherCategoriesInDestination),
          sameCategoryOtherDestinations: withCover(relatedRaw.sameCategoryOtherDestinations),
        }
      : null;
    return { resolution, items, related, premiumListing, isGenericBusinessFamily };
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) return { meta: [], links: [], scripts: [] };
    const { resolution } = loaderData;
    const dest = resolution.destination?.label ?? params.destino;
    const cat = resolution.category?.label ?? params.categoria;
    const path = `/oriente-maya/${params.destino}/${params.categoria}`;
    const items = (loaderData.items ?? []).map((b) => ({
      name: b.display_name,
      path: `/oriente-maya/${params.destino}/${params.categoria}/${b.slug}`,
    }));
    return buildPublicHead({
      title: `${cat} en ${dest} — Oriente Maya · ${SITE.name}`,
      description: `Descubre ${cat.toLowerCase()} en ${dest}, Oriente Maya de Yucatán. Selección editorial de ${SITE.name}.`,
      path,
      ogType: "website",
      breadcrumbs: [
        { label: "Inicio", path: "/" },
        { label: "Oriente Maya", path: "/oriente-maya" },
        { label: dest, path: `/oriente-maya/${params.destino}` },
        { label: cat, path },
      ],
      jsonLd: [
        collectionPageJsonLd({
          name: `${cat} en ${dest}`,
          description: `Selección editorial de ${cat.toLowerCase()} en ${dest}, Oriente Maya de Yucatán.`,
          path,
          aboutPlaceId: placeId(`/oriente-maya/${params.destino}`),
          items,
        }),
      ],
    });
  },
  component: CategoriaEnDestinoPage,
  notFoundComponent: () => (
    <PublicShell
      title="Categoría no disponible"
      crumbs={[{ label: "Oriente Maya", to: "/oriente-maya" }, { label: "—" }]}
    >
      <p className="text-sm text-muted-foreground">
        Aún no publicamos esta categoría en este destino.
      </p>
    </PublicShell>
  ),
});

function CategoriaEnDestinoPage() {
  const { resolution, related, premiumListing, isGenericBusinessFamily } = Route.useLoaderData();
  const { destino, categoria } = Route.useParams();
  const ctx = resolutionToNavigationContext(resolution, destino);
  // `BreadcrumbTerritorial` renderiza el ícono/Home por sí mismo, así
  // que evitamos duplicarlo pidiéndole a `buildBreadcrumbs` que lo omita.
  const crumbs = buildBreadcrumbs(ctx, { includeHome: false }).map((c) => ({
    label: c.label,
    to: c.href,
  }));
  const destLabel = resolution.destination?.label ?? destino;
  const catLabel = resolution.category?.label ?? categoria;

  const declaration = navigationContextToDeclaration(ctx);
  const categoryValue: CategorySurfaceRelatedValue = {
    destinationSlug: destino,
    categorySlug: categoria,
    destinationLabel: destLabel,
    categoryLabel: catLabel,
    related,
  };
  const hasRelated = Boolean(
    related &&
    (related.otherCategoriesInDestination.length > 0 ||
      related.sameCategoryOtherDestinations.length > 0),
  );

  return (
    <ContextEngineProvider declaration={declaration}>
      <CategorySurfaceRelatedProvider value={categoryValue}>
        <PublicShell crumbs={crumbs} compactCrumbsOnMobile>
          {premiumListing ? (
            <ListingPremiumSurfaceFromDTO
              dto={premiumListing}
              titleOverride={`${catLabel} en ${destLabel}`}
              subtitleOverride={`Selección editorial de ${catLabel.toLowerCase()} en ${destLabel}, Oriente Maya de Yucatán.`}
              lockedDestinationLabel={destLabel}
              showAddToTrip
              showFavorite
              profileOverride={
                isGenericBusinessFamily
                  ? {
                      breadcrumb: catLabel,
                      resultsTitle: `${catLabel} en ${destLabel}`,
                      itemLabel: catLabel.toLowerCase(),
                      searchPlaceholder: `Buscar ${catLabel.toLowerCase()} por nombre o zona`,
                      nearbyTitle: `Más opciones en ${destLabel}`,
                      mapTitle: `${catLabel} en el mapa de ${destLabel}`,
                      filters: ["Zona", "Tipo", "Etiquetas"],
                    }
                  : undefined
              }
            />
          ) : null}
          {hasRelated ? (
            <section id="descubre" className="mt-12">
              <ExperienceRelatedCollectionBlock
                config={{
                  source: "category",
                  entityKind: "business",
                  variant: "grid",
                  columns: 3,
                  heading: "Sigue descubriendo",
                  subheading: `Más ideas para tu viaje por ${destLabel} y el Oriente Maya.`,
                  capabilities: {
                    showRationale: false,
                    showKindBadge: false,
                  },
                  groups: [
                    {
                      id: "otras-categorias-destino",
                      entityKind: "business",
                      heading: `Otras categorías en ${destLabel}`,
                      items: [],
                    },
                    {
                      id: "misma-categoria-otros-destinos",
                      entityKind: "business",
                      heading: `${catLabel} en otros destinos del Oriente Maya`,
                      items: [],
                    },
                  ],
                }}
              />
            </section>
          ) : null}
          {/* Las tarjetas navegan al perfil de empresa, igual que en Hoteles:
              no existe vista rápida que intercepte la navegación canónica. */}
        </PublicShell>
      </CategorySurfaceRelatedProvider>
    </ContextEngineProvider>
  );
}
