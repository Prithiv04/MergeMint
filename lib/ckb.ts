export const SHANNONS_PER_CKB = BigInt("100000000");
export const MAX_CKB_BOUNTY = BigInt("100000000"); // 100M CKB cap
export const MAX_SHANNONS_BOUNTY = MAX_CKB_BOUNTY * SHANNONS_PER_CKB;
const ZERO = BigInt(0);

const CKB_DECIMAL_PATTERN = /^\d+(?:\.\d{1,8})?$/;
const SHANNONS_INT_PATTERN = /^\d+$/;

export class CkbAmountError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CkbAmountError";
  }
}

/**
 * Converts a user-facing decimal CKB string (up to 8 decimal places) into an
 * exact canonical integer string of Shannons using BigInt arithmetic.
 */
export function parseCkbToShannons(input: string): string {
  if (typeof input !== "string") {
    throw new CkbAmountError("CKB amount must be a decimal string.");
  }
  const trimmed = input.trim();
  if (!trimmed || !CKB_DECIMAL_PATTERN.test(trimmed)) {
    throw new CkbAmountError(
      "CKB amount must be a positive decimal with up to 8 decimal places."
    );
  }

  const [wholePart, fracPart = ""] = trimmed.split(".");
  const whole = BigInt(wholePart);
  const frac = BigInt(fracPart.padEnd(8, "0"));
  const shannons = whole * SHANNONS_PER_CKB + frac;

  if (shannons <= ZERO) {
    throw new CkbAmountError("CKB amount must be greater than zero.");
  }
  if (shannons > MAX_SHANNONS_BOUNTY) {
    throw new CkbAmountError(
      `CKB amount exceeds maximum supported bounty (${MAX_CKB_BOUNTY.toString()} CKB).`
    );
  }

  return shannons.toString();
}

/**
 * Validates a canonical integer Shannons string.
 */
export function assertValidShannons(value: string): string {
  if (typeof value !== "string" || !SHANNONS_INT_PATTERN.test(value.trim())) {
    throw new CkbAmountError("Shannons amount must be a positive integer string.");
  }
  const parsed = BigInt(value.trim());
  if (parsed <= ZERO || parsed > MAX_SHANNONS_BOUNTY) {
    throw new CkbAmountError("Shannons amount is out of supported range.");
  }
  return parsed.toString();
}

/**
 * Formats an exact integer Shannons amount into a normalized decimal CKB string.
 */
export function shannonsToCkbString(shannons: string | bigint): string {
  const n = typeof shannons === "bigint" ? shannons : BigInt(assertValidShannons(shannons));
  const whole = n / SHANNONS_PER_CKB;
  const frac = n % SHANNONS_PER_CKB;
  if (frac === ZERO) return whole.toString();
  const fracStr = frac.toString().padStart(8, "0").replace(/0+$/, "");
  return `${whole.toString()}.${fracStr}`;
}

export function formatCkbFromShannons(shannons: string | bigint): string {
  return `${shannonsToCkbString(shannons)} CKB`;
}

export function shannonsToHex(shannons: string | bigint): string {
  const n = typeof shannons === "bigint" ? shannons : BigInt(assertValidShannons(shannons));
  return `0x${n.toString(16)}`;
}
