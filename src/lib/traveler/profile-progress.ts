import { z } from "zod";
import type { PersonalProfile } from "./profile-personal.functions";
import type { TravelerProfile } from "./traveler-account.functions";

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => {
    const parsed = new Date(`${v}T00:00:00Z`);
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === v;
  });

export const profileAnswerSchema = z.discriminatedUnion("step", [
  z.object({ step: z.literal("name"), value: z.string().trim().min(2).max(120) }).strict(),
  z
    .object({
      step: z.literal("phone"),
      value: z
        .string()
        .trim()
        .regex(/^\+[1-9][0-9]{7,14}$/),
      whatsappConsent: z.boolean(),
    })
    .strict(),
  z.object({ step: z.literal("country"), value: z.string().trim().min(2).max(60) }).strict(),
  z
    .object({ step: z.literal("dates"), start: date, end: date })
    .strict()
    .refine((v) => v.end >= v.start, { message: "date_order" }),
  z
    .object({ step: z.literal("budget"), value: z.enum(["economico", "medio", "premium", "lujo"]) })
    .strict(),
  z
    .object({
      step: z.literal("interests"),
      value: z.array(z.string().trim().min(2).max(60)).min(1).max(16),
    })
    .strict(),
  z.object({ step: z.literal("party"), value: z.number().int().min(1).max(50) }).strict(),
  z
    .object({
      step: z.literal("style"),
      value: z.enum([
        "relax",
        "aventura",
        "cultura",
        "gastronomia",
        "naturaleza",
        "familiar",
        "negocios",
        "romantico",
      ]),
    })
    .strict(),
]);
export type ProfileAnswer = z.infer<typeof profileAnswerSchema>;
export type ProfileStep = ProfileAnswer["step"];

export function nextProfileStep(
  personal: PersonalProfile,
  travel: TravelerProfile | null,
  skipped: readonly ProfileStep[] = [],
): ProfileStep | null {
  const missing: [ProfileStep, boolean][] = [
    ["name", !personal.first_name],
    ["phone", !personal.phone || !personal.whatsapp_contact_consent],
    ["country", !personal.country],
    [
      "dates",
      !/^\d{4}-\d{2}-\d{2} · \d{4}-\d{2}-\d{2}$/.test(travel?.trip_context.travel_window ?? ""),
    ],
    ["budget", !travel?.budget_range],
    ["interests", !travel?.interests.length],
    ["party", !travel?.trip_context.party_size],
    ["style", !travel?.travel_style],
  ];
  return missing.find(([step, needsAnswer]) => needsAnswer && !skipped.includes(step))?.[0] ?? null;
}

/** Only the answered field changes; contextual fields keep their existing siblings. */
export function travelAnswerPatch(answer: ProfileAnswer, context: Record<string, unknown>) {
  switch (answer.step) {
    case "dates":
      return { trip_context: { ...context, travel_window: `${answer.start} · ${answer.end}` } };
    case "party":
      return { trip_context: { ...context, party_size: answer.value } };
    case "budget":
      return { budget_range: answer.value };
    case "interests":
      return { interests: [...new Set(answer.value)] };
    case "style":
      return { travel_style: answer.value };
    default:
      return {};
  }
}
