import assert from "node:assert/strict";
import test from "node:test";
import { Keypair } from "@solana/web3.js";
import { decodeBase58, parseRelayerSecretKey } from "./relayer-keypair.ts";

const BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

function encodeBase58(bytes) {
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) {
    zeros++;
  }
  const digits = [0];
  for (let i = zeros; i < bytes.length; i++) {
    let carry = bytes[i];
    for (let j = 0; j < digits.length; j++) {
      carry += digits[j] << 8;
      digits[j] = carry % 58;
      carry = (carry / 58) | 0;
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = (carry / 58) | 0;
    }
  }
  let out = "1".repeat(zeros);
  for (let i = digits.length - 1; i >= 0; i--) {
    if (digits.length === 1 && digits[0] === 0 && zeros === bytes.length) break;
    out += BASE58_ALPHABET[digits[i]];
  }
  return out;
}

test("parseRelayerSecretKey parses 64-byte JSON array format", () => {
  const kp = Keypair.generate();
  const jsonStr = JSON.stringify(Array.from(kp.secretKey));
  const parsed = parseRelayerSecretKey(jsonStr);
  assert.equal(parsed.publicKey.toBase58(), kp.publicKey.toBase58());
});

test("parseRelayerSecretKey parses Base58-encoded 64-byte secret key", () => {
  const kp = Keypair.generate();
  const b58Str = encodeBase58(kp.secretKey);
  const decoded = decodeBase58(b58Str);
  assert.equal(decoded.length, 64);
  const parsed = parseRelayerSecretKey(b58Str);
  assert.equal(parsed.publicKey.toBase58(), kp.publicKey.toBase58());
});

test("parseRelayerSecretKey rejects invalid JSON or wrong byte length without leaking secret", () => {
  assert.throws(
    () => parseRelayerSecretKey("[1, 2, 3]"),
    /arreglo JSON de 64 bytes/,
  );
  assert.throws(
    () => parseRelayerSecretKey("not-valid-base58-0OIl"),
    /no es JSON ni base58 válido/,
  );
});
