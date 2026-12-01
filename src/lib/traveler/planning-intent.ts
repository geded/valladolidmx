import { z } from "zod";

export function sanitizePlanningNote(raw: string): string {
  return raw
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/\S+@\S+/g, " ")
    .replace(/[0-9]+/g, " ")
    .replace(/[^\p{L}\s,·-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

/** Explicit traveler choices, not inferred proximity or browsing affinity. */
export const planningIntentSchema = z.object({
  marked: z.record(z.string().regex(/^[a-z0-9-]{1,60}$/), z.boolean()),
  notes: z
    .array(
      z.object({
        text: z.string().transform(sanitizePlanningNote).pipe(z.string().min(1).max(60)),
        groupId: z.enum(["compania", "interes", "estilo", "necesidades"]),
      }),
    )
    .max(3),
  declaredStage: z.enum(["planeando", "en_region"]).nullable().optional(),
});
export type PlanningIntent = z.infer<typeof planningIntentSchema>;

export function readPlanningIntent(meta: unknown): PlanningIntent | null {
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) return null;
  const parsed = planningIntentSchema.safeParse(
    (meta as Record<string, unknown>)["planning_intent"],
  );
  return parsed.success ? parsed.data : null;
}

export function selectedPlanningSlugs(
  intent: PlanningIntent | null,
  remembered: readonly string[],
): Set<string> {
  const result = new Set(remembered);
  for (const [slug, selected] of Object.entries(intent?.marked ?? {})) {
    if (selected) result.add(slug);
    else result.delete(slug);
  }
  return result;
}

/** Only an explicit declaration is authoritative; dates/GPS never set this. */
export function declaredPlanningStage(text: string): "planeando" | "en_region" | null {
  const normalized = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
  if (
    /^(ya estoy aqui|ya estoy en (la region|el territorio)|ya llegamos|estoy en el oriente maya)[.!]?$/u.test(
      normalized,
    )
  )
    return "en_region";
  if (
    /^(estoy planeando( mi viaje)?|planeando mi viaje|quiero planear mi viaje)[.!]?$/u.test(
      normalized,
    )
  )
    return "planeando";
  return null;
}

export function requestsConciergeReview(text: string): boolean {
  const normalized = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  if (/\b(no|sin)\s+(enviar|mandar|concierge|asesor)/.test(normalized)) return false;
  return (
    (/\b(concierge|asesor humano|ayuda humana)\b/.test(normalized) &&
      /\b(envi\w*|mand\w*|pas\w*|hablar|contact\w*|quiero|necesito|revis\w*)\b/.test(normalized)) ||
    /\b(envi\w*|mand\w*) (todo )?(mi viaje|mi expediente)\b/.test(normalized)
  );
}

/** No cap: every saved stop travels through the existing case-create RPC. */
export function caseItemsFromTrip(
  items: readonly {
    id: string;
    item_kind: string;
    target_id: string | null;
    notes: string | null;
    snapshot: { title?: string | null };
    day_index?: number | null;
    starts_at_local?: string | null;
  }[],
) {
  return items.map((item) => ({
    source_ref: item.id,
    title: item.snapshot?.title ?? "Nota del viaje",
    notes:
      [
        item.notes,
        item.day_index != null ? `Día ${item.day_index + 1}` : null,
        item.starts_at_local ? `Hora ${item.starts_at_local}` : null,
      ]
        .filter(Boolean)
        .join(" · ") || null,
    kind: "non_reservable" as const,
    product_id: item.item_kind === "product" ? item.target_id : null,
    business_id: item.item_kind === "business" ? item.target_id : null,
  }));
}
