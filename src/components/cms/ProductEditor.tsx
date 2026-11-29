/**
 * ProductEditor — Envuelve `EntityEditor` cargando el combo de empresas
 * y añadiendo paneles de portada, galería y características turísticas
 * (Lote 3E: mismo editor de atributos que el Portal Empresa, con autoridad
 * editorial de admin/editor) al pie del formulario.
 */
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { EntityEditor } from "@/components/cms/EntityEditor";
import { ProductAttributesPanel } from "@/components/cms/ProductAttributesPanel";
import { ProductMediaPanels } from "@/components/cms/ProductMediaPanels";
import { ProductLocationPanel } from "@/components/cms/ProductLocationPanel";
import { RelatedOverridesPanel } from "@/components/cms/RelatedOverridesPanel";
import { SeoLandingAction } from "@/components/cms/SeoLandingAction";
import { PRODUCT_FIELDS } from "@/lib/cms/editor-fields";
import { listBusinessesForProductSelect } from "@/lib/cms/products-media.functions";

interface Props {
  id?: string;
  backTo?: "/cms/productos" | "/cms/experiencias";
  defaultProductType?: "experiencia";
}

export function ProductEditor({ id, backTo = "/cms/productos", defaultProductType }: Props) {
  const bizFn = useServerFn(listBusinessesForProductSelect);
  const businesses = useQuery({
    queryKey: ["cms", "businesses", "select"],
    queryFn: () => bizFn(),
  });

  const fields = useMemo(() => {
    return PRODUCT_FIELDS.map((f) =>
      f.name === "business_id"
        ? {
            ...f,
            options: (businesses.data ?? []).map((b) => ({
              value: b.id,
              label: b.display_name,
            })),
          }
        : f,
    );
  }, [businesses.data]);

  return (
    <EntityEditor
      table="products"
      id={id}
      title="Producto"
      backTo={backTo}
      listQueryKey={backTo === "/cms/experiencias" ? "commerce-experiences" : "products"}
      fields={fields}
      {...(!id && defaultProductType
        ? { defaults: { product_type: defaultProductType, price_currency: "MXN" } }
        : {})}
      renderExtras={({ id: entityId }) =>
        entityId ? (
          <>
            <ProductMediaPanels productId={entityId} />
            <ProductLocationPanel productId={entityId} />
            <ProductAttributesPanel productId={entityId} />
            <RelatedOverridesPanel entityType="product" entityId={entityId} />
            <SeoLandingAction entityType="product" entityId={entityId} />
          </>
        ) : null
      }
    />
  );
}
