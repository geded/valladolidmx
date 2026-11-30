/** Shared interpretation of the admin-controlled payment options. */
export const PAYMENT_METHODS_KEY = "payments.methods";
export type PaymentMode = "cash_only" | "cash_and_card" | "card_only";
export interface PaymentMethods {
  cash: boolean;
  card: boolean;
  transfer?: boolean;
}

export function methodsForMode(mode: PaymentMode): PaymentMethods {
  return { cash: mode !== "card_only", card: mode !== "cash_only" };
}

export function readPaymentMethods(value: unknown): PaymentMethods {
  // A missing row preserves today's cash flow without turning on Stripe.
  if (value === undefined) return methodsForMode("cash_only");
  if (value === null || typeof value !== "object") return { cash: false, card: false };
  const row = value as Record<string, unknown>;
  return {
    cash: row["cash"] === true,
    card: row["card"] === true,
    ...(row["transfer"] === true ? { transfer: true } : {}),
  };
}

export function availablePaymentMethods(methods: PaymentMethods, providerReady: boolean) {
  return { cash: methods.cash, card: methods.card && providerReady };
}

export function assertPaymentMethodAllowed(
  method: "cash" | "card",
  methods: PaymentMethods,
  providerReady: boolean,
) {
  if (!availablePaymentMethods(methods, providerReady)[method]) {
    throw new Error(
      method === "cash"
        ? "El pago en efectivo no está habilitado. Elige otra forma de pago."
        : "El pago con tarjeta en línea no está disponible. Elige otra forma de pago o inténtalo más tarde.",
    );
  }
}
