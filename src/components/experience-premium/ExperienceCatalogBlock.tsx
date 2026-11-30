import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getExperiencesListing } from "@/lib/experiences/experience-public-reads.functions";
import { experienceCatalogHero } from "@/lib/experiences/experience-catalog-hero";
import { ExperiencesListingSurface } from "./ExperiencesListingSurface";

/** Existing listing block adapter: the canvas and preview render the actual public catalog. */
export function ExperienceCatalogBlock({ config }: { config: Record<string, unknown> }) {
  const read = useServerFn(getExperiencesListing);
  const query = useQuery({
    queryKey: ["experiences-catalog", "published"],
    queryFn: () => read({ data: {} }),
    staleTime: 60_000,
  });
  if (!query.data)
    return (
      <p className="py-8 text-sm text-muted-foreground">
        {query.isError
          ? "No pudimos abrir el catálogo. Revisa tu conexión."
          : "Cargando experiencias…"}
      </p>
    );
  const hero = experienceCatalogHero(config);
  return (
    <ExperiencesListingSurface
      dto={query.data.dto}
      attributeAxes={query.data.axes}
      attributeValueLabels={query.data.valueLabels}
      heroMedia={hero.media}
      heroCredit={hero.credit}
    />
  );
}
