import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  CkbAmountError,
  SHANNONS_PER_CKB,
  assertValidShannons,
  formatCkbFromShannons,
  parseCkbToShannons,
  shannonsToCkbString,
  shannonsToHex,
} from "@/lib/ckb";

describe("Native CKB to Shannons conversion", () => {
  it("converts exact whole and decimal CKB amounts using BigInt", () => {
    assert.equal(SHANNONS_PER_CKB, BigInt("100000000"));
    assert.equal(parseCkbToShannons("1"), "100000000");
    assert.equal(parseCkbToShannons("5"), "500000000");
    assert.equal(parseCkbToShannons("10"), "1000000000");
    assert.equal(parseCkbToShannons("1.5"), "150000000");
    assert.equal(parseCkbToShannons("0.00000001"), "1");
    assert.equal(parseCkbToShannons("12.3456789"), "1234567890");
    assert.equal(parseCkbToShannons(" 250.00 "), "25000000000");
  });

  it("formats Shannons back to normalized CKB strings and hex", () => {
    assert.equal(shannonsToCkbString("100000000"), "1");
    assert.equal(shannonsToCkbString("150000000"), "1.5");
    assert.equal(shannonsToCkbString("1"), "0.00000001");
    assert.equal(formatCkbFromShannons("500000000"), "5 CKB");
    assert.equal(shannonsToHex("100000000"), "0x5f5e100");
  });

  it("rejects zero, negative, malformed, excess precision, and huge amounts", () => {
    const invalid = [
      "",
      "   ",
      "0",
      "0.00000000",
      "-1",
      "-0.5",
      "+10",
      "1e5",
      "10.123456789",
      "abc",
      "100000001",
    ];
    for (const val of invalid) {
      assert.throws(() => parseCkbToShannons(val), CkbAmountError);
    }
    assert.throws(() => assertValidShannons("0"), CkbAmountError);
    assert.throws(() => assertValidShannons("-10"), CkbAmountError);
    assert.throws(() => assertValidShannons("10.5"), CkbAmountError);
  });
});
