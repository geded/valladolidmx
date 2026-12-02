/**
 * Experiencias · Constantes del contrato de atributos turísticos (cliente-seguro).
 *
 * Familia del catálogo administrable (`tourism_attribute_definitions`) que
 * gobierna las experiencias y claves de los ejes con tratamiento especial en
 * la ficha y el listado. Sin datos, sin fixtures: sólo nombres de contrato.
 */
export const EXPERIENCE_ATTRIBUTE_FAMILY = "experiencias" as const;

/** Eje "Tipo de experiencia" (Lote 3E, migración aditiva). */
export const EXPERIENCE_TYPE_ATTRIBUTE_KEY = "tipo_experiencia" as const;

/** Ejes que la ficha proyecta en secciones propias en lugar de "Datos clave". */
export const EXPERIENCE_LANGUAGE_ATTRIBUTE_KEY = "idioma" as const;
export const EXPERIENCE_ACCESSIBILITY_ATTRIBUTE_KEY = "accesibilidad" as const;

/** Bounded, browser-safe URL state for the existing catalog facets. */
export function readExperienceFacetSelection(value: unknown): Record<string, string[]> {
  if (typeof value !== "string" || value.length > 4000) return {};
  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed)
        .filter(([key, values]) => key.length <= 80 && Array.isArray(values))
        .slice(0, 20)
        .map(([key, values]): [string, string[]] => [
          key,
          [
            ...new Set(
              (values as unknown[]).filter(
                (item): item is string => typeof item === "string" && item.length <= 120,
              ),
            ),
          ].slice(0, 20),
        ])
        .filter(([, values]) => values.length > 0),
    );
  } catch {
    return {};
  }
}

export function experienceFacetSearch(selection: Record<string, string[]>): { filtros?: string } {
  const clean = readExperienceFacetSelection(JSON.stringify(selection));
  return Object.keys(clean).length ? { filtros: JSON.stringify(clean) } : {};
}

function normalizedTheme(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Conecta los enlaces editoriales `?tema=` con los tipos publicados en CMS.
 * Acepta el slug exacto y familias como `cenotes` → `cenotes-y-naturaleza`;
 * si no hay coincidencia devuelve null y el listado muestra su estado vacío.
 */
export function resolveExperienceThemeCategory(
  theme: string | null | undefined,
  categoryLabels: readonly (string | null | undefined)[],
): string | null {
  const normalized = normalizedTheme((theme ?? "").trim());
  if (!normalized) return null;
  const labels = [
    ...new Set(categoryLabels.filter((label): label is string => Boolean(label?.trim()))),
  ];
  return (
    labels.find((label) => normalizedTheme(label) === normalized) ??
    labels.find((label) => normalizedTheme(label).startsWith(`${normalized}-`)) ??
    null
  );
}
