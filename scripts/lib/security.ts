/** Pure helpers shared by seed.ts / fund-vault.ts (no imports: testable with `node --test`). */

/**
 * Removes credentials from an RPC URL (userinfo, query string, and any path other
 * than "/") so it can be logged or committed. Provider API keys typically live in
 * the query (`?api-key=`) or the path (`/v2/<key>`).
 */
export function redactRpcUrl(raw: string): string {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return "<invalid-rpc-url>";
  }
  const isPublicSolana = /^api\.(devnet|testnet|mainnet-beta)\.solana\.com$/.test(url.hostname);
  const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (isPublicSolana || isLocal) {
    return `${url.protocol}//${url.host}`;
  }
  return `${url.protocol}//${url.host}/<redacted>`;
}

/** Fails closed when a value read from a file does not match the value derived locally. */
export function assertSameAddress(label: string, expected: string, actual: string): void {
  if (expected !== actual) {
    throw new Error(
      `${label} no coincide: esperado ${expected}, encontrado ${actual}. ` +
        "Revisa scripts/seed-output.json (posible archivo alterado)."
    );
  }
}
