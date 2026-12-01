/**
 * Detalles de confianza de una experiencia (estilo Viator/GetYourGuide/Airbnb),
 * guardados en `products.metadata.experience_details`. Fuente única para el
 * editor del CMS, la ficha pública y Alux. Todo es opcional: la ficha sólo
 * muestra lo que la empresa capturó.
 */
import { z } from "zod";

const line = z.string().trim().min(1).max(240);
const list = (max: number) => z.array(line).max(max).default([]);

export const PRICE_TIER_KEYS = ["adulto", "nino", "infante", "adulto_mayor"] as const;
export const PRICE_TIER_LABELS: Record<(typeof PRICE_TIER_KEYS)[number], string> = {
  adulto: "Adulto",
  nino: "Niño",
  infante: "Infante",
  adulto_mayor: "Adulto mayor",
};

export const ExperienceDetailsSchema = z.object({
  highlights: list(6),
  includes: list(15),
  excludes: list(15),
  itinerary: z
    .array(
      z.object({
        title: line,
        time: z.string().trim().max(40).default(""),
        minutes: z.number().int().min(0).max(1440).nullable().default(null),
        detail: z.string().trim().max(500).default(""),
      }),
    )
    .max(15)
    .default([]),
  meeting_point: z.string().trim().max(240).default(""),
  meeting_instructions: z.string().trim().max(800).default(""),
  end_point: z.string().trim().max(240).default(""),
  languages: list(8),
  accessibility: list(10),
  min_age: z.number().int().min(0).max(99).nullable().default(null),
  fitness_level: z.enum(["", "baja", "media", "alta"]).default(""),
  requirements: list(10),
  what_to_bring: list(12),
  free_cancellation_hours: z.number().int().min(0).max(720).nullable().default(null),
  /** La empresa no acepta cancelaciones ni reembolsos una vez pagada. */
  non_refundable: z.boolean().default(false),
  confirmation: z.enum(["", "instantanea", "24h"]).default(""),
  price_tiers: z
    .array(
      z.object({
        key: z.enum(PRICE_TIER_KEYS),
        age_range: z.string().trim().max(40).default(""),
        /** centavos; null = gratis */
        amount: z.number().int().min(0).max(100_000_000).nullable(),
      }),
    )
    .max(4)
    .default([]),
  faqs: z
    .array(z.object({ question: line, answer: z.string().trim().min(1).max(800) }))
    .max(12)
    .default([]),
});

export type ExperienceDetails = z.infer<typeof ExperienceDetailsSchema>;

export const EMPTY_EXPERIENCE_DETAILS: ExperienceDetails = ExperienceDetailsSchema.parse({});

/** Lee de forma tolerante el bloque guardado en metadata; datos inválidos se descartan. */
export function readExperienceDetails(metadata: unknown): ExperienceDetails {
  const raw =
    metadata && typeof metadata === "object" && !Array.isArray(metadata)
      ? (metadata as Record<string, unknown>).experience_details
      : null;
  const parsed = ExperienceDetailsSchema.safeParse(raw ?? {});
  return parsed.success ? parsed.data : EMPTY_EXPERIENCE_DETAILS;
}

export const FITNESS_LABELS = { baja: "Baja", media: "Moderada", alta: "Alta" } as const;

/** Datos editoriales para Alux; prioriza el tema preguntado sin crear otra fuente. */
export function experienceDetailsFacts(metadata: unknown, question = ""): string[] {
  const d = readExperienceDetails(metadata);
  const q = question
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  const groups: Array<{ match: RegExp; lines: string[] }> = [
    {
      match: /exclu|no inclu|not includ/,
      lines: d.excludes.map((v) => `No incluye (detalle): ${v}`),
    },
    {
      match: /inclu|include/,
      lines: d.includes.map((v) => `Incluye (detalle): ${v}`),
    },
    {
      match: /itiner|ruta|recorr|paso|route|schedule/,
      lines: d.itinerary.map(
        (s) =>
          `Paso: ${s.title}${s.time ? ` · ${s.time}` : ""}${s.minutes !== null ? ` · ${s.minutes} min` : ""}${s.detail ? ` · ${s.detail}` : ""}`,
      ),
    },
    {
      match: /encuent|meeting|lleg|salida|pickup|termin|end point/,
      lines: [
        d.meeting_point ? `Punto de encuentro: ${d.meeting_point}` : "",
        d.meeting_instructions ? `Cómo llegar al encuentro: ${d.meeting_instructions}` : "",
        d.end_point ? `Punto final: ${d.end_point}` : "",
      ],
    },
    {
      match: /idiom|lengua|language|english|ingles|frances/,
      lines: d.languages.map((v) => `Idioma del guía: ${v}`),
    },
    {
      match: /acces|silla|wheelchair|movilidad/,
      lines: d.accessibility.map((v) => `Accesibilidad: ${v}`),
    },
    {
      match: /edad|nino|infant|child|age|requis|esfuerzo|fitness/,
      lines: [
        d.min_age !== null ? `Edad mínima: ${d.min_age} años` : "",
        d.fitness_level ? `Esfuerzo físico: ${FITNESS_LABELS[d.fitness_level]}` : "",
        ...d.requirements.map((v) => `Requisito: ${v}`),
      ],
    },
    { match: /llevar|ropa|vest|bring|wear/, lines: d.what_to_bring.map((v) => `Qué llevar: ${v}`) },
    {
      match: /cancel|reemb|refund/,
      lines: [
        d.non_refundable
          ? "No admite cancelaciones ni reembolsos una vez pagada"
          : (cancellationBadge(d.free_cancellation_hours) ?? ""),
      ],
    },
    { match: /confirma|confirmation/, lines: [confirmationLabel(d.confirmation) ?? ""] },
    { match: /destaca|especial|highlight/, lines: d.highlights.map((v) => `Destacado: ${v}`) },
  ];
  const faqTerms = q.split(/\W+/).filter((v) => v.length > 3);
  const faqs = d.faqs
    .filter((f) => {
      const text = f.question
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
      return faqTerms.some((t) => text.includes(t));
    })
    .map((f) => `Pregunta frecuente: ${f.question} · Respuesta: ${f.answer}`);
  const matched = groups.filter((g) => g.match.test(q));
  const rest = groups.filter((g) => !g.match.test(q));
  // Los detalles son fragmentos citables, no una promesa de lista exhaustiva.
  return [...faqs, ...matched.flatMap((g) => g.lines), ...rest.flatMap((g) => g.lines)]
    .filter(Boolean)
    .map((s) => s.replace(/\s+/g, " ").trim().slice(0, 600))
    .slice(0, 4);
}

export function cancellationBadge(hours: number | null): string | null {
  if (hours == null) return null;
  if (hours === 0) return "Cancelación gratuita hasta el inicio";
  if (hours % 24 === 0) {
    const d = hours / 24;
    return `Cancelación gratuita hasta ${d === 1 ? "24 h" : `${d} días`} antes`;
  }
  return `Cancelación gratuita hasta ${hours} h antes`;
}

export function confirmationLabel(value: ExperienceDetails["confirmation"]): string | null {
  if (value === "instantanea") return "Confirmación inmediata";
  if (value === "24h") return "Confirmación en menos de 24 h";
  return null;
}

/** Puntos que faltan para una ficha que genere confianza (editor). */
export function detailsGaps(d: ExperienceDetails, photoCount: number): string[] {
  const gaps: string[] = [];
  if (d.highlights.length < 3) gaps.push("Agrega al menos 3 puntos destacados");
  if (!d.includes.length) gaps.push("Indica qué incluye");
  if (!d.itinerary.length) gaps.push("Describe el itinerario paso a paso");
  if (!d.meeting_point) gaps.push("Define el punto de encuentro");
  if (!d.languages.length) gaps.push("Indica los idiomas del guía");
  if (d.free_cancellation_hours == null && !d.non_refundable)
    gaps.push("Define la cancelación gratuita");
  if (!d.confirmation) gaps.push("Indica cómo se confirma la reserva");
  if (photoCount < 5) gaps.push("Sube al menos 5 fotos aprobadas");
  return gaps;
}

export type PriceTierKey = (typeof PRICE_TIER_KEYS)[number];

/** Total en centavos para las cantidades elegidas por tipo de persona (gratis = 0). */
export function tieredTotalCents(
  tiers: ExperienceDetails["price_tiers"],
  counts: Partial<Record<PriceTierKey, number>>,
): number {
  return tiers.reduce((sum, t) => sum + (t.amount ?? 0) * Math.max(0, counts[t.key] ?? 0), 0);
}

export function tieredPeople(counts: Partial<Record<PriceTierKey, number>>): number {
  return Object.values(counts).reduce((a, b) => a + Math.max(0, b ?? 0), 0);
}
