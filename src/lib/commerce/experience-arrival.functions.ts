import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { ExperienceAgendaRow } from "./experience-arrival";

const AgendaInput = z
  .object({
    businessId: z.string().uuid().optional(),
    orderId: z.string().uuid().optional(),
    day: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    search: z.string().max(100).default(""),
    offset: z.number().int().min(0).max(100000).default(0),
  })
  .refine((data) => Boolean(data.businessId || data.orderId));

export const listExperienceAgenda = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => AgendaInput.parse(raw))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase.rpc("commerce_experience_agenda", {
      ...(data.businessId ? { _business_id: data.businessId } : {}),
      ...(data.orderId ? { _order_id: data.orderId } : {}),
      ...(data.day ? { _day: data.day } : {}),
      _search: data.search,
      _offset: data.offset,
      _limit: 51,
    });
    if (error) throw new Error(error.message);
    const result = (rows ?? []) as ExperienceAgendaRow[];
    return { rows: result.slice(0, 50), hasMore: result.length > 50 };
  });

export const markExperienceArrival = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) =>
    z
      .object({
        itemId: z.string().uuid(),
        channel: z.enum(["manual", "qr"]).default("manual"),
      })
      .parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc("commerce_experience_arrive", {
      _item_id: data.itemId,
      _channel: data.channel,
    });
    if (error) throw new Error(error.message);
    return result as { arrived_at: string; already_arrived: boolean };
  });
