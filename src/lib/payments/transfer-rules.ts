export const TRANSFER_BANK_KEY = "payments.transfer_bank";
export interface TransferBankDetails {
  bank: string;
  holder: string;
  clabe: string;
}
export const emptyTransferBank: TransferBankDetails = { bank: "", holder: "", clabe: "" };
export function readTransferBank(value: unknown): TransferBankDetails {
  const row = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  return {
    bank: typeof row["bank"] === "string" ? row["bank"].trim().slice(0, 100) : "",
    holder: typeof row["holder"] === "string" ? row["holder"].trim().slice(0, 150) : "",
    clabe: typeof row["clabe"] === "string" ? row["clabe"].replace(/\s/g, "").slice(0, 18) : "",
  };
}
export function isTransferBankReady(bank: TransferBankDetails) {
  return bank.bank.length >= 2 && bank.holder.length >= 2 && /^\d{18}$/.test(bank.clabe);
}
export const MAX_TRANSFER_PROOF_BYTES = 5 * 1024 * 1024;
export function assertTransferProof(bytes: Uint8Array, mime: string) {
  const pdf =
    mime === "application/pdf" &&
    bytes[0] === 37 &&
    bytes[1] === 80 &&
    bytes[2] === 68 &&
    bytes[3] === 70 &&
    bytes[4] === 45;
  const jpg = mime === "image/jpeg" && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const png =
    mime === "image/png" && [137, 80, 78, 71, 13, 10, 26, 10].every((n, i) => bytes[i] === n);
  if (!bytes.length || bytes.length > MAX_TRANSFER_PROOF_BYTES || !(pdf || jpg || png)) {
    throw new Error("Sube un comprobante PDF, JPG o PNG de hasta 5 MB.");
  }
}
