import { describe, expect, it } from "vitest";
import {
  availablePaymentMethods,
  assertPaymentMethodAllowed,
  methodsForMode,
  readPaymentMethods,
} from "../src/lib/payments/method-rules";

describe("Admin-controlled payment options", () => {
  it("cash only does not offer online credit/debit cards", () => {
    expect(availablePaymentMethods(methodsForMode("cash_only"), true)).toEqual({
      cash: true,
      card: false,
    });
  });
  it("cash and online cards offers both when Stripe is ready", () => {
    expect(availablePaymentMethods(methodsForMode("cash_and_card"), true)).toEqual({
      cash: true,
      card: true,
    });
  });
  it("online card only never offers cash", () => {
    expect(availablePaymentMethods(methodsForMode("card_only"), true)).toEqual({
      cash: false,
      card: true,
    });
  });
  it("enabling cards does not bypass missing Stripe configuration", () => {
    expect(availablePaymentMethods(methodsForMode("cash_and_card"), false)).toEqual({
      cash: true,
      card: false,
    });
    expect(() =>
      assertPaymentMethodAllowed("card", methodsForMode("cash_and_card"), false),
    ).toThrow();
  });
  it("disabled cash is rejected rather than recorded as a payment", () => {
    expect(() => assertPaymentMethodAllowed("cash", methodsForMode("card_only"), true)).toThrow();
  });
  it("disabled card is rejected even with configured Stripe", () => {
    expect(() => assertPaymentMethodAllowed("card", methodsForMode("cash_only"), true)).toThrow();
  });
  it("missing configuration preserves cash without enabling cards", () => {
    expect(readPaymentMethods(undefined)).toEqual({ cash: true, card: false });
  });
  it("malformed settings cannot enable any payment", () => {
    expect(readPaymentMethods({ cash: "true", card: 1 })).toEqual({ cash: false, card: false });
    expect(readPaymentMethods(null)).toEqual({ cash: false, card: false });
  });
});
