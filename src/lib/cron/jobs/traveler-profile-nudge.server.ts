/**
 * Recordatorio único (24 h tras registrarse) para completar el perfil.
 * Corre dentro del cron horario de correos del viaje; un envío por cuenta
 * (clave de idempotencia por usuario + registro en email_send_log).
 */
import type { CronSupabase } from "@/lib/cron/cron-hook-auth.server";
import { isProfileNudgeDue, nudgeLanguage, PROFILE_NUDGE_TEMPLATE } from "@/lib/traveler/profile-nudge";

export async function runTravelerProfileNudge(sb: CronSupabase) {
  const res = { sent: 0, suppressed: 0, failed: 0, skipped: 0 };
  const now = Date.now();
  const from = new Date(now - 48 * 3_600_000).toISOString();
  const to = new Date(now - 24 * 3_600_000).toISOString();
  const { data: profiles, error } = await sb
    .from("profiles")
    .select("user_id, email, display_name, first_name, phone, country, preferred_language, created_at")
    .gte("created_at", from)
    .lt("created_at", to)
    .limit(500);
  if (error || !profiles?.length) return res;
  const ids = profiles.map((p: any) => p.user_id);
  const [{ data: roles }, { data: tps }, { data: logs }] = await Promise.all([
    sb.from("user_roles").select("user_id, role").in("user_id", ids),
    sb.from("traveler_profiles").select("user_id, budget_range, interests, travel_style, trip_context, preferred_language").in("user_id", ids),
    sb.from("email_send_log").select("recipient_email").eq("template_name", PROFILE_NUDGE_TEMPLATE).in("status", ["sent", "suppressed"]),
  ]);
  const already = new Set((logs ?? []).map((l: any) => String(l.recipient_email).toLowerCase()));
  const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
  for (const p of profiles as any[]) {
    const email = String(p.email ?? "").toLowerCase().trim();
    const tp: any = (tps ?? []).find((t: any) => t.user_id === p.user_id) ?? {};
    const candidate = {
      createdAt: p.created_at,
      roles: (roles ?? []).filter((r: any) => r.user_id === p.user_id).map((r: any) => r.role),
      phone: p.phone, country: p.country, budget: tp.budget_range ?? null,
      interests: tp.interests ?? null, travelStyle: tp.travel_style ?? null, tripContext: tp.trip_context ?? null,
    };
    if (!email || already.has(email) || !isProfileNudgeDue(candidate, now)) { res.skipped++; continue; }
    const language = nudgeLanguage(tp.preferred_language ?? p.preferred_language);
    const name = String(p.first_name || p.display_name || "").trim().split(/\s+/)[0] || undefined;
    try {
      const out = await sendTemplateEmail(PROFILE_NUDGE_TEMPLATE, email, {
        templateData: { travelerName: name, language, travelWindow: typeof tp.trip_context?.travel_window === "string" && !tp.trip_context.travel_window.includes("·") ? tp.trip_context.travel_window : undefined },
        idempotencyKey: `profile-nudge-${p.user_id}`,
      });
      const status = out.sent ? "sent" : "suppressed";
      out.sent ? res.sent++ : res.suppressed++;
      await sb.from("email_send_log").insert({ message_id: crypto.randomUUID(), template_name: PROFILE_NUDGE_TEMPLATE, recipient_email: email, status });
    } catch (e) {
      res.failed++;
      console.error("profile nudge failed", e instanceof Error ? e.message : String(e));
    }
  }
  return res;
}
