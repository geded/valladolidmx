import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

/** Managed callback; public prefix never substitutes for caller authentication. */
export const Route = createFileRoute("/api/public/hooks/restaurant-reservations")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const refusal = await authenticateCronRequest(request);
        if (refusal) return refusal;
        let dryRun = request.headers.get("x-cron-dry-run") === "1";
        try {
          const body: unknown = await request.json();
          if (body && typeof body === "object" && "dryRun" in body) dryRun ||= body.dryRun === true;
        } catch {
          /* the callback can also use an empty body */
        }
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { runTableReservationReminders } =
          await import("@/lib/commerce/table-notices.server");
        try {
          const counts = await runTableReservationReminders(supabaseAdmin, dryRun);
          return Response.json(
            { ok: counts.failed === 0, ...counts },
            { headers: { "Cache-Control": "no-store" } },
          );
        } catch {
          return Response.json(
            { ok: false },
            { status: 500, headers: { "Cache-Control": "no-store" } },
          );
        }
      },
    },
  },
});
