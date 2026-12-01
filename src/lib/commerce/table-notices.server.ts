/** Per-reservation synchronous sends. UNC stores receipts, never an email queue. */
import type { SupabaseClient } from "@supabase/supabase-js";
import { SITE } from "@/config/site";
import { formatTableDate, formatTableTime } from "./table-booking";
import {
  dueTableNotices,
  tableNoticeAudience,
  tableNoticeKey,
  tableStatusNeedsExternalNotice,
  TABLE_NOTICE_STATUS_LABELS,
  type TableNoticeAudience,
  type TableNoticeKind,
  type TableNoticeReservation,
} from "./table-notice-rules";

export interface NoticeRow extends TableNoticeReservation {
  guest_name: string;
  guest_email: string | null;
  guest_phone: string | null;
  user_id: string | null;
  manage_token: string;
}
export const TABLE_NOTICE_COLUMNS =
  "id,business_id,folio,starts_at,created_at,updated_at,status_changed_at,status,party_size,table_id,source,guest_name,guest_email,guest_phone,user_id,manage_token";
interface Recipient {
  userId: string | null;
  email: string | null;
  phone: string | null;
  name: string;
  audience: TableNoticeAudience;
}
export interface TableNoticeResult {
  email: "sent" | "skipped" | "failed";
  whatsapp: "accepted" | "unavailable" | "unknown" | "skipped";
}
const TERMINAL = ["sent", "skipped"];

async function fingerprint(value: string): Promise<string> {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value.toLowerCase().trim()),
  );
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}
async function receipt(sb: SupabaseClient, eventId: string, channel: string) {
  const { data, error } = await sb
    .from("notification_deliveries")
    .select("id,status,payload_ref,attempt_count")
    .eq("event_id", eventId)
    .eq("channel", channel)
    .order("created_at", { ascending: false })
    .limit(1);
  if (error) throw error;
  return data?.[0] ?? null;
}
async function recordReceipt(
  sb: SupabaseClient,
  eventId: string,
  channel: string,
  to: Recipient,
  status: string,
  errorCode: string | null = null,
  extra: Record<string, unknown> = {},
) {
  const previous = await receipt(sb, eventId, channel);
  const value = {
    event_id: eventId,
    event_type: "Restaurant.Booking.Delivery",
    category: "transactional",
    channel,
    recipient_user_id: to.userId,
    audience: to.audience,
    status,
    last_error: errorCode,
    payload_ref: extra,
    attempt_count: (previous?.attempt_count ?? 0) + 1,
    delivered_at: status === "sent" ? new Date().toISOString() : null,
  };
  const result = previous
    ? await sb.from("notification_deliveries").update(value).eq("id", previous.id)
    : await sb.from("notification_deliveries").insert(value);
  if (result.error) throw result.error;
}

export async function readTableNotice(
  sb: SupabaseClient,
  id: string,
  manageToken?: string,
): Promise<NoticeRow | null> {
  let q = sb.from("restaurant_reservations").select(TABLE_NOTICE_COLUMNS).eq("id", id);
  if (manageToken) q = q.eq("manage_token", manageToken);
  const { data, error } = await q.maybeSingle();
  if (error) throw error;
  return data as NoticeRow | null;
}

async function contextFor(sb: SupabaseClient, r: NoticeRow) {
  const [biz, settings, members, contacts, location] = await Promise.all([
    sb.from("businesses").select("display_name").eq("id", r.business_id).single(),
    sb
      .from("restaurant_booking_settings")
      .select("policies,floor_plan")
      .eq("business_id", r.business_id)
      .maybeSingle(),
    sb
      .from("business_users")
      .select("user_id")
      .eq("business_id", r.business_id)
      .eq("status", "active")
      .in("role", ["owner", "manager", "editor"])
      .limit(100),
    sb
      .from("business_contacts")
      .select("contact_type,value")
      .eq("business_id", r.business_id)
      .in("contact_type", ["email", "whatsapp"])
      .is("deleted_at", null)
      .order("created_at")
      .limit(20),
    sb
      .from("business_locations")
      .select("label,address_line1")
      .eq("business_id", r.business_id)
      .eq("is_primary", true)
      .is("deleted_at", null)
      .limit(1),
  ]);
  for (const result of [biz, settings, members, contacts, location])
    if (result.error) throw result.error;
  const ids = [...new Set((members.data ?? []).map((u) => u.user_id as string))];
  const profiles = ids.length
    ? await sb.from("profiles").select("user_id,email,display_name").in("user_id", ids)
    : { data: [], error: null };
  if (profiles.error) throw profiles.error;
  const team: Recipient[] = (profiles.data ?? []).map((p) => ({
    userId: p.user_id,
    email: p.email,
    phone: null,
    name: p.display_name ?? "equipo",
    audience: "business",
  }));
  const contactEmail = contacts.data?.find((c) => c.contact_type === "email")?.value ?? null;
  if (contactEmail && !team.some((t) => t.email?.toLowerCase() === contactEmail.toLowerCase()))
    team.push({
      userId: null,
      email: contactEmail,
      phone: null,
      name: "equipo",
      audience: "business",
    });
  const contactPhone = contacts.data?.find((c) => c.contact_type === "whatsapp")?.value ?? null;
  if (contactPhone) {
    if (team[0]) team[0].phone = contactPhone;
    else
      team.push({
        userId: null,
        email: null,
        phone: contactPhone,
        name: "equipo",
        audience: "business",
      });
  }
  const plan = settings.data?.floor_plan;
  const tables: Array<{ id?: string; label?: string; zone?: string }> = Array.isArray(plan)
    ? plan
    : Array.isArray(plan?.tables)
      ? plan.tables
      : [];
  const table = tables.find((t) => t.id === r.table_id);
  const guest: Recipient = {
    userId: r.user_id,
    email: r.guest_email,
    phone: r.guest_phone,
    name: r.guest_name,
    audience: "traveler",
  };
  if (!guest.email && r.user_id) {
    const { data, error } = await sb
      .from("profiles")
      .select("email")
      .eq("user_id", r.user_id)
      .maybeSingle();
    if (error) throw error;
    guest.email = data?.email ?? null;
  }
  return {
    restaurant: biz.data?.display_name ?? "Restaurante",
    policies: settings.data?.policies ?? "",
    tableLabel: table?.label,
    zone: table?.zone,
    address: location.data?.[0]?.address_line1 ?? location.data?.[0]?.label ?? "",
    team,
    guest,
  };
}

async function adminRecipients(sb: SupabaseClient): Promise<Recipient[]> {
  const { data: roles, error } = await sb
    .from("user_roles")
    .select("user_id")
    .in("role", ["admin", "super_admin"])
    .limit(100);
  if (error) throw error;
  const ids = [...new Set((roles ?? []).map((r) => r.user_id as string))];
  const [profiles, setting] = await Promise.all([
    ids.length
      ? sb.from("profiles").select("user_id,email,display_name").in("user_id", ids)
      : Promise.resolve({ data: [], error: null }),
    sb
      .from("platform_settings")
      .select("value")
      .eq("key", "notifications.internal_email")
      .maybeSingle(),
  ]);
  if (profiles.error || setting.error) throw profiles.error ?? setting.error;
  const recipients: Recipient[] = (profiles.data ?? []).map((p) => ({
    userId: p.user_id,
    email: p.email,
    phone: null,
    name: p.display_name ?? "Administración",
    audience: "admin",
  }));
  const email = typeof setting.data?.value === "string" ? setting.data.value : null;
  if (email && !recipients.some((r) => r.email?.toLowerCase() === email.toLowerCase()))
    recipients.push({
      userId: null,
      email,
      phone: null,
      name: "Administración",
      audience: "admin",
    });
  return recipients;
}
function noticeText(kind: TableNoticeKind, audience: TableNoticeAudience) {
  if (kind === "attention")
    return "La solicitud lleva al menos 15 minutos esperando confirmación. Revisa con el restaurante si puede recibir al cliente.";
  if (kind === "business30m")
    return "En 30 minutos está prevista esta reservación. Prepara la mesa y revisa las notas de la agenda.";
  if (kind === "traveler24h")
    return "Tu reservación es mañana. Revisa la hora, ubicación y políticas antes de llegar.";
  if (kind === "traveler2h")
    return "Tu reservación está próxima. Revisa la hora y cómo llegar al restaurante.";
  return audience === "traveler"
    ? "Consulta el estado actualizado y los detalles de tu reservación."
    : "Hay una reservación nueva o un cambio. Revisa el detalle en la agenda.";
}

async function publishInternal(
  sb: SupabaseClient,
  eventId: string,
  to: Recipient,
  r: NoticeRow,
  kind: TableNoticeKind,
  altText: string,
  url: string,
) {
  if (!to.userId) return;
  const eventType =
    kind === "attention"
      ? "Restaurant.Booking.Attention"
      : kind === "status"
        ? "Restaurant.Booking.Updated"
        : "Restaurant.Booking.Reminder";
  const payload = {
    reservation_id: r.id,
    business_id: r.business_id,
    folio: r.folio,
    url,
    alt_text: altText,
  };
  const { error } = await sb.rpc("unc_publish_in_app", {
    _event_id: eventId,
    _event_type: eventType,
    _recipient_user_id: to.userId,
    _audience: to.audience,
    _category: "transactional",
    _payload_ref: payload,
  });
  if (error) throw error;
  const { error: pushError } = await sb.from("notification_deliveries").upsert(
    {
      event_id: eventId,
      event_type: eventType,
      channel: "push",
      category: "transactional",
      recipient_user_id: to.userId,
      audience: to.audience,
      status: "pending",
      payload_ref: { ...payload, ...(kind !== "attention" ? { expires_at: r.starts_at } : {}) },
    },
    { onConflict: "event_id,channel,recipient_user_id", ignoreDuplicates: true },
  );
  if (pushError) throw pushError;
}

async function alertDeliveryFailure(sb: SupabaseClient, r: NoticeRow, failureKey: string) {
  for (const to of await adminRecipients(sb)) {
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Merida" }).format(
      new Date(r.starts_at),
    );
    const url = `/portal/reservaciones-mesa?businessId=${r.business_id}&date=${day}&reservation=${r.id}`;
    await publishInternal(
      sb,
      `${failureKey}:attention:${to.userId ?? "email"}`,
      to,
      r,
      "attention",
      `No se pudo enviar un aviso de ${r.folio}. Revisa los avisos y contacta al cliente por otro medio.`,
      url,
    );
    if (!to.email) continue;
    const eventId = `${failureKey}:failure:${await fingerprint(to.email)}`;
    const previous = await receipt(sb, eventId, "email");
    if (previous && (TERMINAL.includes(previous.status) || previous.attempt_count >= 3)) continue;
    try {
      const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
      const sent = await sendTemplateEmail("table-reservation", to.email, {
        idempotencyKey: `mesa-${await fingerprint(eventId)}`,
        templateData: {
          restaurant: "Restaurante",
          folio: r.folio,
          statusLabel: "Aviso de reservación no enviado",
          when: `${formatTableDate(r.starts_at)}, ${formatTableTime(r.starts_at)}`,
          partySize: r.party_size,
          noticeText:
            "Un aviso no pudo enviarse. Revisa la reservación y contacta al cliente por otro medio.",
          forTeam: true,
          actionUrl: `${SITE.url}${url}`,
        },
      });
      await recordReceipt(
        sb,
        eventId,
        "email",
        to,
        sent.sent ? "sent" : "skipped",
        sent.sent ? null : "recipient_suppressed",
        { reservation_id: r.id, url },
      );
    } catch {
      await recordReceipt(sb, eventId, "email", to, "failed", "email_not_sent", {
        reservation_id: r.id,
        url,
      });
    }
  }
}

/** All addresses, private links, table and policies come from the persisted reservation. */
export async function sendReservationNotices(
  sb: SupabaseClient,
  r: NoticeRow,
  kind: TableNoticeKind = "status",
): Promise<TableNoticeResult> {
  const result: TableNoticeResult = { email: "skipped", whatsapp: "skipped" };
  if (kind === "status" && !tableStatusNeedsExternalNotice(r.status)) return result;
  const ctx = await contextFor(sb, r);
  const audience = tableNoticeAudience(kind);
  const targets =
    audience === "admin"
      ? await adminRecipients(sb)
      : audience === "traveler"
        ? [ctx.guest]
        : audience === "business"
          ? ctx.team
          : [ctx.guest, ...ctx.team];
  const { data: lines, error: lineError } = await sb
    .from("crm_whatsapp_lines")
    .select("instance_name")
    .is("owner_business_id", null)
    .eq("status", "connected")
    .like("instance_name", "vmx-%")
    .limit(1);
  if (lineError) throw lineError;
  const instance = lines?.[0]?.instance_name as string | undefined;
  const when = `${formatTableDate(r.starts_at)}, ${formatTableTime(r.starts_at)}`;
  const statusLabel =
    kind === "attention"
      ? "Solicitud de mesa sin atender"
      : kind !== "status"
        ? "Recordatorio de reservación"
        : (TABLE_NOTICE_STATUS_LABELS[r.status] ?? "Actualización de reservación");
  const seenEmails = new Set<string>();
  for (const to of targets) {
    const baseKey = tableNoticeKey(r, kind);
    const identity = await fingerprint(to.email ?? to.userId ?? to.phone ?? to.audience);
    const eventId = `${baseKey}:${to.audience}:${identity}`;
    const localDate = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Merida" }).format(
      new Date(r.starts_at),
    );
    const url =
      to.audience === "traveler"
        ? `/reservacion-mesa/${r.manage_token}`
        : `/portal/reservaciones-mesa?businessId=${r.business_id}&date=${localDate}&reservation=${r.id}`;
    // Status internal/push is already published transactionally by the reservation RPC.
    if (kind !== "status")
      await publishInternal(
        sb,
        eventId,
        to,
        r,
        kind,
        `${ctx.restaurant} · ${r.folio} · ${when} · ${r.party_size} personas`,
        url,
      );
    if (to.email && !seenEmails.has(to.email.toLowerCase())) {
      seenEmails.add(to.email.toLowerCase());
      const previous = await receipt(sb, eventId, "email");
      if (previous?.status === "sent" && to.audience === "traveler") result.email = "sent";
      const retryAt = Date.parse(String(previous?.payload_ref?.retry_after ?? ""));
      if (
        !previous ||
        (!TERMINAL.includes(previous.status) &&
          previous.attempt_count < 3 &&
          !(retryAt > Date.now()))
      ) {
        try {
          const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
          const sent = await sendTemplateEmail("table-reservation", to.email, {
            idempotencyKey: `mesa-${await fingerprint(eventId)}`,
            templateData: {
              recipientName: to.name,
              restaurant: ctx.restaurant,
              folio: r.folio,
              statusLabel,
              when,
              partySize: r.party_size,
              tableLabel: ctx.tableLabel,
              zone: ctx.zone,
              address: ctx.address,
              policies: ctx.policies,
              noticeText: noticeText(kind, to.audience),
              actionUrl: `${SITE.url}${url}`,
              forTeam: to.audience !== "traveler",
            },
          });
          await recordReceipt(
            sb,
            eventId,
            "email",
            to,
            sent.sent ? "sent" : "skipped",
            sent.sent ? null : "recipient_suppressed",
            { reservation_id: r.id, url },
          );
          if (to.audience === "traveler") result.email = sent.sent ? "sent" : "skipped";
        } catch (e) {
          const failure = e as { code?: string; retryAfterSeconds?: number };
          const code =
            failure.code === "recipient_suppressed" ? "recipient_suppressed" : "email_not_sent";
          await recordReceipt(sb, eventId, "email", to, "failed", code, {
            reservation_id: r.id,
            url,
            retry_after: new Date(
              Date.now() + Math.max(failure.retryAfterSeconds ?? 300, 60) * 1000,
            ).toISOString(),
          });
          if (to.audience === "traveler") result.email = "failed";
          await alertDeliveryFailure(sb, r, eventId);
        }
      }
    }
    if (!to.phone || kind !== "status") continue;
    if (!instance) {
      if (to.audience === "traveler") result.whatsapp = "unavailable";
      continue;
    }
    const { normalizeWhatsApp } = await import("@/lib/crm/prospect-rules");
    const phone = normalizeWhatsApp(to.phone);
    if (!phone) continue;
    const whatsKey = `${baseKey}:whatsapp:${await fingerprint(phone)}`;
    const { data: claim, error } = await sb.rpc("restaurant_claim_contact_notice", {
      _event_id: whatsKey,
      _user_id: to.userId,
      _audience: to.audience,
      _payload: { reservation_id: r.id, url },
    });
    if (error) throw error;
    if (!claim) {
      const previous = await receipt(sb, whatsKey, "webhook");
      if (to.audience === "traveler")
        result.whatsapp = previous?.status === "sent" ? "accepted" : "unknown";
      continue;
    }
    try {
      const { evolutionChannel } = await import("@/lib/crm/channel/evolution.server");
      const sent = await evolutionChannel.sendText(
        instance,
        phone.replace(/^\+/, ""),
        `${statusLabel} · ${ctx.restaurant}\n${r.guest_name} · ${r.party_size} personas\n${when}\nFolio ${r.folio}\n${ctx.tableLabel ?? "Mesa pendiente de asignar"}${ctx.zone ? ` · ${ctx.zone}` : ""}\n${SITE.url}${url}\nValladolid.mx`,
      );
      await recordReceipt(
        sb,
        whatsKey,
        "webhook",
        to,
        sent.id ? "sent" : "pending",
        sent.id ? null : "acceptance_unknown",
        {
          reservation_id: r.id,
          provider_id: sent.id,
          delivery_state: sent.id ? "accepted" : "unknown",
          url,
        },
      );
      if (to.audience === "traveler") result.whatsapp = sent.id ? "accepted" : "unknown";
    } catch {
      // The provider may have accepted a timed-out request: never blindly resend it.
      await recordReceipt(sb, whatsKey, "webhook", to, "pending", "acceptance_unknown", {
        reservation_id: r.id,
        delivery_state: "unknown",
        url,
      });
      if (to.audience === "traveler") result.whatsapp = "unknown";
      await alertDeliveryFailure(sb, r, whatsKey);
    }
  }
  const { dispatchPendingPush } = await import("@/lib/notifications/push-dispatch.server");
  await dispatchPendingPush({ limit: 100, eventPrefix: "Restaurant.Booking." });
  return result;
}

/** Bounded time-based reconciliation. No sends in dry-run. */
export async function runTableReservationReminders(
  sb: SupabaseClient,
  dryRun = false,
  now = Date.now(),
) {
  const counts = { reservations: 0, status: 0, reminders: 0, attention: 0, failed: 0 };
  // Recent changes plus appointments in the next 24 hours; keyset paging avoids
  // the Data API's 1,000-row cap. A failing reservation cannot starve later rows.
  const since = new Date(now - 60 * 60_000).toISOString();
  let cursor: string | null = null;
  for (let page = 0; page < 20; page++) {
    let q = sb
      .from("restaurant_reservations")
      .select(TABLE_NOTICE_COLUMNS)
      .or(
        `updated_at.gte.${since},and(starts_at.gt.${new Date(now).toISOString()},starts_at.lte.${new Date(now + 1440 * 60_000).toISOString()},status.in.(pendiente,confirmada))`,
      )
      .order("id")
      .limit(100);
    if (cursor) q = q.gt("id", cursor);
    const { data, error } = await q;
    if (error) throw error;
    const rows = (data ?? []) as NoticeRow[];
    for (const r of rows) {
      counts.reservations++;
      const kinds: TableNoticeKind[] = dueTableNotices(r, now);
      if (Date.parse(r.updated_at) >= Date.parse(since) && tableStatusNeedsExternalNotice(r.status))
        kinds.unshift("status");
      for (const kind of kinds) {
        if (kind === "status") counts.status++;
        else if (kind === "attention") counts.attention++;
        else counts.reminders++;
        if (!dryRun) {
          try {
            // Re-read before sending: a cancellation/reprogramming wins over the earlier scan.
            const fresh = await readTableNotice(sb, r.id);
            if (
              !fresh ||
              fresh.updated_at !== r.updated_at ||
              (kind !== "status" && !dueTableNotices(fresh, Date.now()).includes(kind))
            )
              continue;
            await sendReservationNotices(sb, fresh, kind);
          } catch {
            counts.failed++;
          }
        }
      }
    }
    cursor = rows.at(-1)?.id ?? null;
    if (rows.length < 100 || !cursor) break;
  }
  return counts;
}
