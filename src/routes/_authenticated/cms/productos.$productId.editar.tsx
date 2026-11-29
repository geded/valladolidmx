import { createFileRoute } from "@tanstack/react-router";
import { ProductEditor } from "@/components/cms/ProductEditor";

export const Route = createFileRoute("/_authenticated/cms/productos/$productId/editar")({
  validateSearch: (search: Record<string, unknown>): { from?: "experiencias" } =>
    search.from === "experiencias" ? { from: "experiencias" } : {},
  head: () => ({
    meta: [
      { title: "Editar producto · CMS Studio" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: RouteComponent,
});

function RouteComponent() {
  const { productId } = Route.useParams();
  const { from } = Route.useSearch();
  return (
    <ProductEditor
      id={productId}
      {...(from === "experiencias" ? { backTo: "/cms/experiencias" as const } : {})}
    />
  );
}
