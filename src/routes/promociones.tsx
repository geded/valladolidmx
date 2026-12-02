/**
 * /promociones — Landings de campaña publicadas (Sprint 5).
 */
import { createFileRoute, Link } from "@tanstack/react-router";
import { PublicShell } from "@/components/discovery";
import { buildPublicHead } from "@/lib/discovery/seo";
import { SITE } from "@/config/site";
import { createServerFn } from "@tanstack/react-start";
import { defineRouteContext, type RouteContextDeclaration } from "@/lib/context-engine";
import { TourismListingSurface } from "@/components/surfaces/TourismListingSurface";
import { promoLandingToTourismCard } from "@/lib/experience-builder/adapters/tourism-listing-adapters";
import { PromocionesGate } from "@/components/promociones/PromocionesGate";
import { categoryAncestors, destinationSearch, withDestinationContext } from "@/lib/navigation/category-context";
import { useDestinationLabel, publishedDestinationsQueryOptions } from "@/lib/destinations/destination-labels";

/**
 * H-02 · I7 · Fila 3 — Categoría plana `promociones`.
 * Mismo contrato consolidado que `/hoteles` (I4). Sin ancestros
 * explícitos, hereda territorio si hay `previous`. SEO intacto.
 */
function buildPromocionesContext(destino: string | undefined, label: (slug: string) => string): RouteContextDeclaration {
  return defineRouteContext({
    current: { kind: "category", slug: "promociones", label: "Promociones", href: withDestinationContext("/promociones", destino) },
    ancestors: categoryAncestors(destino, label),
    inherit: [],
    canonical: "/promociones",
  });
}

interface PromoCard {
  slug: string;
  title: string;
  description: string | null;
  businessName: string | null;
  discountPercent: number | null;
  endsAt: string | null;
}

const listPromotions = createServerFn({ method: "GET" }).inputValidator((input: { destino?: unknown }) => destinationSearch(input)).handler(async ({ data: input }): Promise<PromoCard[]> => {
  const { createClient } = await import("@supabase/supabase-js");
  const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  let query = sb
    .from("promotions")
    .select("slug, title, description, discount_percent, ends_at, businesses!inner(display_name, destinations!inner(slug))")
    .eq("status", "published")
    .is("deleted_at", null)
    .order("published_at", { ascending: false })
    .limit(24);
  if (input.destino) query = query.eq("businesses.destinations.slug", input.destino);
  const { data, error } = await query;
  if (error) return [];
  return (data ?? []).map((r) => ({
    slug: r.slug as string,
    title: (r.title as string) ?? (r.slug as string),
    description: (r.description as string) ?? null,
    businessName: ((r as { businesses?: { display_name?: string } | null }).businesses
      ?.display_name ?? null) as string | null,
    discountPercent: (r as { discount_percent?: number | null }).discount_percent ?? null,
    endsAt: (r as { ends_at?: string | null }).ends_at ?? null,
  }));
});

export const Route = createFileRoute("/promociones")({
  validateSearch: destinationSearch,
  loaderDeps: ({ search }) => ({ destino: search.destino }),
  loader: async ({ deps, context }) => {
    await context.queryClient.ensureQueryData(publishedDestinationsQueryOptions);
    return { promos: await listPromotions({ data: deps.destino ? { destino: deps.destino } : {} }).catch(() => [] as PromoCard[]) };
  },
  head: () =>
    buildPublicHead({
      title: `Promociones · ${SITE.name}`,
      description:
        "Campañas y ofertas vigentes de hoteles, restaurantes y experiencias del Oriente Maya.",
      path: "/promociones",
    }),
  component: PromosRoute,
});

function PromosRoute() {
  const { destino } = Route.useSearch();
  const destinationLabel = useDestinationLabel();
  const { promos } = Route.useLoaderData();
  const cards = (promos as PromoCard[]).map(promoLandingToTourismCard);
  return (
    <PublicShell
      crumbs={[{ label: "Promociones" }]}
      contextDeclaration={buildPromocionesContext(destino, destinationLabel)}
      useContextCrumbs
    >
      <PromocionesGate promoCount={cards.length}>
        <TourismListingSurface
          hero={{
            eyebrow: "Ofertas del Oriente Maya",
            title: "Promociones",
            subtitle:
              "Campañas y ofertas vigentes de hoteles, restaurantes y experiencias del Oriente Maya. Exclusivas para viajeros con perfil público completo.",
          }}
          items={cards}
          emptyMessage="Aún no hay promociones activas."
          emptyHint={
            <>
              Explora el{" "}
              <Link to="/oriente-maya" className="text-primary hover:underline">
                Catálogo Oriente Maya
              </Link>{" "}
              para ver todas las empresas verificadas.
            </>
          }
        />
      </PromocionesGate>
    </PublicShell>
  );
}
