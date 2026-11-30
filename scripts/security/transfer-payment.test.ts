import { describe, expect, it, mock } from "bun:test";

mock.module("@tanstack/react-start", () => ({
  createServerFn: () => {
    const builder = {
      middleware: () => builder,
      inputValidator: () => builder,
      handler: (handler: unknown) => handler,
    };
    return builder;
  },
}));
mock.module("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
mock.module("@/lib/payments/methods.server", () => ({
  readConfiguredPaymentMethods: async () => ({ cash: true, card: false, transfer: true }),
}));
const { reviewTransferProof, uploadTransferProof } =
  await import("../../src/lib/payments/transfer.functions");
type Handler = (input: {
  data: Record<string, unknown>;
  context: Record<string, unknown>;
}) => Promise<unknown>;
const orderId = "00000000-0000-4000-8000-000000000001";
const proofId = "00000000-0000-4000-8000-000000000002";

describe("Transfer review permissions and effects", () => {
  it("the traveler cannot approve their own uploaded proof", async () => {
    const calls: string[] = [];
    await expect(
      (reviewTransferProof as unknown as Handler)({
        data: { orderId, proofId, accept: true, note: "" },
        context: {
          userId: "traveler",
          supabase: {
            rpc: async (name: string) => {
              calls.push(name);
              return { data: false, error: null };
            },
          },
        },
      }),
    ).rejects.toThrow();
    expect(calls.filter((name) => name === "concierge_review_transfer_proof")).toHaveLength(0);
  });
  it("rejection keeps payment pending and never confirms inventory", async () => {
    const calls: string[] = [];
    const result = await (reviewTransferProof as unknown as Handler)({
      data: { orderId, proofId, accept: false, note: "No se encontró el abono" },
      context: {
        userId: "admin",
        supabase: {
          rpc: async (name: string) => {
            calls.push(name);
            return {
              data: name === "has_role" ? true : { status: "awaiting_payment", changed: true },
              error: null,
            };
          },
        },
      },
    });
    expect(result).toEqual({ status: "awaiting_payment", changed: true });
    expect(calls.includes("commerce_order_holds_confirm")).toBe(false);
  });
  it("a replayed accepted proof does not confirm inventory again", async () => {
    const calls: string[] = [];
    const result = await (reviewTransferProof as unknown as Handler)({
      data: { orderId, proofId, accept: true, note: "" },
      context: {
        userId: "admin",
        supabase: {
          rpc: async (name: string) => {
            calls.push(name);
            return {
              data: name === "has_role" ? true : { status: "paid", changed: false },
              error: null,
            };
          },
        },
      },
    });
    expect(result).toEqual({ status: "paid", changed: false });
    expect(calls.includes("commerce_order_holds_confirm")).toBe(false);
  });
  it("an unrelated account cannot upload to another traveler's order", async () => {
    await expect(
      (uploadTransferProof as unknown as Handler)({
        data: { orderId, name: "proof.pdf", mime: "application/pdf", base64: "JVBERi0=" },
        context: {
          userId: "other",
          supabase: {
            from: () => {
              const chain = {
                select: () => chain,
                eq: () => chain,
                maybeSingle: async () => ({
                  data: { id: orderId, user_id: "traveler", status: "awaiting_payment" },
                  error: null,
                }),
              };
              return chain;
            },
          },
        },
      }),
    ).rejects.toThrow("No se encontró tu reservación.");
  });
});
