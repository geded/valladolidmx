import { createFileRoute } from "@tanstack/react-router";
import { ProductEditor } from "@/components/cms/ProductEditor";

export const Route = createFileRoute("/_authenticated/cms/productos/nueva")({
  validateSearch: (search: Record<string, unknown>): { from?: "experiencias" } =>
    search.from === "experiencias" ? { from: "experiencias" } : {},
  head: () => ({
    meta: [
      { title: "Nuevo producto · CMS Studio" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: NewProductPage,
});

function NewProductPage() {
  const { from } = Route.useSearch();
  return from === "experiencias" ? (
    <ProductEditor backTo="/cms/experiencias" defaultProductType="experiencia" />
  ) : (
    <ProductEditor />
  );
}
