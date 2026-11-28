import assert from "node:assert/strict";
import test from "node:test";
import { assertSameAddress, redactRpcUrl } from "./security.ts";

test("redactRpcUrl strips API keys from query, path and userinfo", () => {
  assert.equal(
    redactRpcUrl("https://devnet.helius-rpc.com/?api-key=SECRET"),
    "https://devnet.helius-rpc.com/<redacted>"
  );
  assert.equal(
    redactRpcUrl("https://solana-devnet.g.alchemy.com/v2/SECRETKEY"),
    "https://solana-devnet.g.alchemy.com/<redacted>"
  );
  assert.equal(redactRpcUrl("https://user:pw@rpc.example.com/x"), "https://rpc.example.com/<redacted>");
  assert.ok(!redactRpcUrl("https://rpc.example.com/?k=SECRET").includes("SECRET"));
});

test("redactRpcUrl keeps public clusters and localhost readable", () => {
  assert.equal(redactRpcUrl("https://api.devnet.solana.com"), "https://api.devnet.solana.com");
  assert.equal(redactRpcUrl("http://127.0.0.1:8899"), "http://127.0.0.1:8899");
  assert.equal(redactRpcUrl("not a url"), "<invalid-rpc-url>");
});

test("assertSameAddress rejects a tampered address", () => {
  assert.doesNotThrow(() => assertSameAddress("vault", "A", "A"));
  assert.throws(() => assertSameAddress("vault", "A", "B"), /vault no coincide/);
});
