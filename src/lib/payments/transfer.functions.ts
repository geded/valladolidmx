import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  assertTransferProof,
  isTransferBankReady,
  MAX_TRANSFER_PROOF_BYTES,
  readTransferBank,
  TRANSFER_BANK_KEY,
} from "./transfer-rules";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

async function mayReview(client: SupabaseClient<Database>, userId: string) {
  const roles = await Promise.all(
    (["admin", "super_admin", "concierge", "concierge_lead"] as const).map((role) =>
      client.rpc("has_role", { _user_id: userId, _role: role }),
    ),
  );
  return roles.some((r) => !r.error && r.data === true);
}

export const getTransferPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ orderId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const { data: order, error } = await context.supabase
      .from("concierge_orders")
      .select("id,user_id,status,payment_provider,folio,total_amount,currency")
      .eq("id", data.orderId)
      .maybeSingle();
    const canReview = await mayReview(context.supabase, context.userId);
    if (error || !order || (order.user_id !== context.userId && !canReview))
      throw new Error("No se encontró tu reservación.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: bankRow, error: bankError } = await supabaseAdmin
      .from("platform_settings")
      .select("value")
      .eq("key", TRANSFER_BANK_KEY)
      .maybeSingle();
    if (bankError) throw new Error("No se pudieron consultar los datos de transferencia.");
    const bank = readTransferBank(bankRow?.value);
    const { data: proofs, error: proofError } = await context.supabase
      .from("concierge_order_events")
      .select("id,payload,created_at")
      .eq("order_id", data.orderId)
      .eq("event_type", "transfer_proof_submitted")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(1);
    if (proofError) throw new Error("No se pudo consultar el comprobante.");
    const proof = proofs?.[0];
    const payload = proof?.payload as { path?: string; name?: string } | null;
    let review: { accepted?: boolean; note?: string } | null = null;
    let url: string | null = null;
    if (proof && payload?.path) {
      const { data: reviews, error: reviewError } = await context.supabase
        .from("concierge_order_events")
        .select("payload")
        .eq("order_id", data.orderId)
        .eq("event_type", "transfer_proof_reviewed")
        .contains("payload", { proof_id: proof.id })
        .order("created_at", { ascending: false })
        .limit(1);
      if (reviewError) throw new Error("No se pudo consultar la revisión del pago.");
      review = (reviews?.[0]?.payload as { accepted?: boolean; note?: string } | null) ?? null;
      if (payload.path.startsWith(`payment-proofs/${order.user_id}/${order.id}/`)) {
        const signed = await supabaseAdmin.storage
          .from("documents")
          .createSignedUrl(payload.path, 300);
        url = signed.data?.signedUrl ?? null;
      }
    }
    return {
      bank,
      bankReady: isTransferBankReady(bank),
      canReview,
      orderStatus: order.status,
      folio: order.folio,
      amount: order.total_amount,
      currency: order.currency,
      proof: proof
        ? {
            id: proof.id,
            name: payload?.name ?? "Comprobante",
            url,
            at: proof.created_at,
            status: review
              ? review.accepted
                ? ("approved" as const)
                : ("rejected" as const)
              : ("pending" as const),
            note: review?.note ?? null,
          }
        : null,
    };
  });

export const uploadTransferProof = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        orderId: z.string().uuid(),
        name: z.string().min(1).max(150),
        mime: z.enum(["application/pdf", "image/jpeg", "image/png"]),
        base64: z.string().max(Math.ceil(MAX_TRANSFER_PROOF_BYTES / 3) * 4),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { readConfiguredPaymentMethods } = await import("./methods.server");
    if (!(await readConfiguredPaymentMethods(context.supabase)).transfer)
      throw new Error("La transferencia no está habilitada.");
    const { data: order, error } = await context.supabase
      .from("concierge_orders")
      .select("id,user_id,status")
      .eq("id", data.orderId)
      .maybeSingle();
    if (error || !order || order.user_id !== context.userId)
      throw new Error("No se encontró tu reservación.");
    if (!["draft", "awaiting_payment"].includes(order.status))
      throw new Error("La reserva no admite otro comprobante.");
    let bytes: Uint8Array;
    try {
      bytes = Uint8Array.from(atob(data.base64), (c) => c.charCodeAt(0));
    } catch {
      throw new Error("No se pudo leer el comprobante. Selecciona el archivo de nuevo.");
    }
    assertTransferProof(bytes, data.mime);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const bank = await supabaseAdmin
      .from("platform_settings")
      .select("value")
      .eq("key", TRANSFER_BANK_KEY)
      .maybeSingle();
    if (bank.error || !isTransferBankReady(readTransferBank(bank.data?.value)))
      throw new Error("Los datos bancarios aún no están listos.");
    const ext = data.mime === "application/pdf" ? "pdf" : data.mime === "image/png" ? "png" : "jpg";
    const path = `payment-proofs/${context.userId}/${order.id}/${crypto.randomUUID()}.${ext}`;
    const uploaded = await supabaseAdmin.storage
      .from("documents")
      .upload(path, bytes, { contentType: data.mime, upsert: false });
    if (uploaded.error) throw new Error("No se pudo guardar el comprobante. Inténtalo de nuevo.");
    const rpc = supabaseAdmin.rpc as unknown as (
      name: string,
      args: Record<string, unknown>,
    ) => Promise<{ data: unknown; error: { message: string } | null }>;
    const result = await rpc("concierge_submit_transfer_proof", {
      _order_id: order.id,
      _actor: context.userId,
      _path: path,
      _name: data.name,
      _mime: data.mime,
    });
    if (result.error) {
      await supabaseAdmin.storage.from("documents").remove([path]);
      throw new Error(result.error.message);
    }
    return { proofId: z.string().uuid().parse(result.data) };
  });

export const reviewTransferProof = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        orderId: z.string().uuid(),
        proofId: z.string().uuid(),
        accept: z.boolean(),
        note: z.string().max(500),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    if (!(await mayReview(context.supabase, context.userId)))
      throw new Error("No tienes permiso para aceptar pagos.");
    const rpc = context.supabase.rpc as unknown as (
      name: string,
      args: Record<string, unknown>,
    ) => Promise<{ data: unknown; error: { message: string } | null }>;
    const result = await rpc("concierge_review_transfer_proof", {
      _order_id: data.orderId,
      _proof_id: data.proofId,
      _accept: data.accept,
      _note: data.note,
    });
    if (result.error) throw new Error(result.error.message);
    const receipt = result.data as { status: string; changed: boolean };
    if (data.accept && receipt.changed && receipt.status === "paid") {
      await context.supabase.rpc("commerce_order_holds_confirm", { _order_id: data.orderId });
      try {
        const { sendBookingTravelerEmail } = await import("@/lib/commerce/booking-emails.server");
        await sendBookingTravelerEmail(data.orderId, "paid");
      } catch {
        /* The confirmed payment remains recorded if its notice fails. */
      }
    }
    return receipt;
  });
