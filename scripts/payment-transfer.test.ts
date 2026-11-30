import { describe, expect, it } from "vitest";
import { readPaymentMethods } from "../src/lib/payments/method-rules";
import {
  assertTransferProof,
  emptyTransferBank,
  isTransferBankReady,
  readTransferBank,
  MAX_TRANSFER_PROOF_BYTES,
} from "../src/lib/payments/transfer-rules";

describe("Transfers require configured banking and a real private proof file", () => {
  it("transfer is off unless explicitly activated", () => {
    expect(readPaymentMethods(undefined).transfer).not.toBe(true);
    expect(readPaymentMethods({ cash: true, card: false, transfer: true }).transfer).toBe(true);
  });
  it("missing bank data never makes transfers ready", () => {
    expect(isTransferBankReady(emptyTransferBank)).toBe(false);
    expect(
      isTransferBankReady(
        readTransferBank({ bank: "Banco de prueba", holder: "Titular de prueba", clabe: "123" }),
      ),
    ).toBe(false);
  });
  it("accepts configured bank fields without inventing an account", () => {
    expect(
      isTransferBankReady(
        readTransferBank({
          bank: "Banco de prueba",
          holder: "Titular de prueba",
          clabe: "000000000000000000",
        }),
      ),
    ).toBe(true);
  });
  it("accepts PDF, JPEG and PNG contents, not just extensions", () => {
    expect(() =>
      assertTransferProof(new Uint8Array([37, 80, 68, 70, 45]), "application/pdf"),
    ).not.toThrow();
    expect(() => assertTransferProof(new Uint8Array([255, 216, 255]), "image/jpeg")).not.toThrow();
    expect(() =>
      assertTransferProof(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), "image/png"),
    ).not.toThrow();
  });
  it("rejects a script disguised as a PDF", () => {
    expect(() =>
      assertTransferProof(new TextEncoder().encode("<script>bad</script>"), "application/pdf"),
    ).toThrow();
  });
  it("rejects an oversized proof", () => {
    const bytes = new Uint8Array(MAX_TRANSFER_PROOF_BYTES + 1);
    bytes.set([37, 80, 68, 70, 45]);
    expect(() => assertTransferProof(bytes, "application/pdf")).toThrow();
  });
});
