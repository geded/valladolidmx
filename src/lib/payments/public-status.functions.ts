/**
 * public-status.functions.ts — Estado público (no autenticado) de la
 * plataforma de pagos. Devuelve únicamente un booleano `ready` para que
 * componentes de venta directa decidan si habilitar el botón "Comprar".
 * Nunca expone los valores de los secretos.
 */
import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { availablePaymentMethods, readPaymentMethods } from "./method-rules";

export interface PublicPaymentsStatus {
  provider: string;
  ready: boolean;
  demoMode: boolean;
  cashEnabled: boolean;
  cardEnabled: boolean;
  providerReady: boolean;
  transferEnabled: boolean;
}

export const getPaymentsReadyPublic = createServerFn({ method: "GET" }).handler(
  async (): Promise<PublicPaymentsStatus> => {
    const provider = (process.env.PAYMENTS_PROVIDER ?? "stripe").toLowerCase();
    const { isCardProviderReady } = await import("./methods.server");
    const providerReady = isCardProviderReady();
    // Modo demo: la fuente de verdad es platform_settings.payments.demo_mode
    // (administrable desde /cms/pagos). La env var actúa como fallback
    // cuando la fila aún no existe o la consulta falla.
    const envFallback = (process.env.PAYMENTS_DEMO_MODE ?? "true").toLowerCase() !== "false";
    let demoMode = envFallback;
    let methods: import("./method-rules").PaymentMethods = { cash: false, card: false };
    try {
      const url = process.env["SUPABASE_URL"];
      const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
      if (!url || !key) throw new Error("payments_configuration_unavailable");
      const supabase = createClient<Database>(url, key, {
        global: {
          fetch: (input, init) => {
            const headers = new Headers(init?.headers);
            if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`)
              headers.delete("Authorization");
            headers.set("apikey", key);
            return fetch(input, { ...init, headers });
          },
        },
        auth: {
          storage: undefined,
          persistSession: false,
          autoRefreshToken: false,
        },
      });
      const { data, error } = await supabase
        .from("platform_settings")
        .select("key,value")
        .in("key", ["payments.demo_mode", "payments.methods"]);
      if (error) throw error;
      const demo = data?.find((row) => row.key === "payments.demo_mode");
      if (typeof demo?.value === "boolean") demoMode = demo.value;
      const configured = data?.find((row) => row.key === "payments.methods");
      methods = readPaymentMethods(configured ? configured.value : undefined);
    } catch {
      // No ofrecer pagos si no se puede comprobar la configuración vigente.
    }
    const available = availablePaymentMethods(methods, providerReady);
    return {
      provider,
      ready: available.card,
      demoMode,
      cashEnabled: available.cash,
      cardEnabled: methods.card,
      providerReady,
      transferEnabled: methods.transfer === true,
    };
  },
);
