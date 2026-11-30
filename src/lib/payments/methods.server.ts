import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { PAYMENT_METHODS_KEY, readPaymentMethods } from "./method-rules";

export async function readConfiguredPaymentMethods(client: SupabaseClient<Database>) {
  const { data, error } = await client
    .from("platform_settings")
    .select("value")
    .eq("key", PAYMENT_METHODS_KEY)
    .maybeSingle();
  if (error) throw new Error("No se pudieron consultar las formas de pago. Inténtalo de nuevo.");
  return readPaymentMethods(data ? data.value : undefined);
}

export function isCardProviderReady() {
  return (
    (process.env["PAYMENTS_PROVIDER"] ?? "stripe").toLowerCase() === "stripe" &&
    (process.env["PAYMENTS_ENABLED"] ?? "").toLowerCase() !== "false" &&
    Boolean(process.env["STRIPE_SECRET_KEY"]) &&
    Boolean(process.env["STRIPE_WEBHOOK_SECRET"])
  );
}
