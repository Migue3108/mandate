import assert from "node:assert/strict";
import test from "node:test";
import { parseUsdcToBaseUnits, validateSendForm } from "./send-form.ts";

const VALID = "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU";
const OWN = "11111111111111111111111111111111";

const base = { destination: VALID, amount: "1.5", balance: "10.00", ownAddress: OWN };

test("accepts a valid destination and amount, returning base units", () => {
  const r = validateSendForm(base);
  assert.equal(r.ok, true);
  assert.equal(r.baseUnits, BigInt(1_500_000));
  assert.equal(r.destination, VALID);
});

test("accepts the full balance (amount == balance)", () => {
  assert.equal(validateSendForm({ ...base, amount: "10" }).ok, true);
});

test("rejects empty, malformed and wrong-length destinations", () => {
  for (const destination of ["", "abc", "0OIl" + "1".repeat(40), VALID + "1"]) {
    const r = validateSendForm({ ...base, destination });
    assert.equal(r.ok, false, destination);
    assert.ok(r.errors.destination, destination);
  }
});

test("rejects sending to oneself", () => {
  const r = validateSendForm({ ...base, destination: OWN });
  assert.equal(r.ok, false);
  assert.match(r.errors.destination, /ti mismo/);
});

test("rejects zero, negative, non-numeric and >6 decimals amounts", () => {
  for (const amount of ["", "0", "0.000000", "-1", "abc", "1e3", "1,5", "0.1234567"]) {
    const r = validateSendForm({ ...base, amount });
    assert.equal(r.ok, false, amount);
    assert.ok(r.errors.amount, amount);
  }
});

test("rejects amounts above balance and unknown balance", () => {
  const over = validateSendForm({ ...base, amount: "10.000001" });
  assert.equal(over.ok, false);
  assert.match(over.errors.amount, /excede/);
  const unknown = validateSendForm({ ...base, balance: null });
  assert.equal(unknown.ok, false);
  assert.ok(unknown.errors.amount);
});

test("reports both errors at once", () => {
  const r = validateSendForm({ ...base, destination: "x", amount: "0" });
  assert.equal(r.ok, false);
  assert.ok(r.errors.destination && r.errors.amount);
});

test("parseUsdcToBaseUnits has no float rounding", () => {
  assert.equal(parseUsdcToBaseUnits("0.1"), BigInt(100_000));
  assert.equal(parseUsdcToBaseUnits("0.000001"), BigInt(1));
  assert.equal(parseUsdcToBaseUnits("1."), null);
});
