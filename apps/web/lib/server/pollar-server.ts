import "server-only";
import { RelayerError } from "@/lib/server/relayer";

/**
 * Pollar Server API client (server-only). The secret key never leaves this
 * module: it is read from `POLLAR_SECRET_KEY` and sent in `x-pollar-api-key`.
 * Reference: pollar-docs/docs/(latest)/sdk-reference/server-api.md
 */
const SERVER_API_BASE = "https://server.api.pollar.xyz/v3";
const REQUEST_TIMEOUT_MS = 6_000;
const CACHE_TTL_MS = 30_000;

export type PollarWalletSource = "sdk" | "external" | "app";

interface WalletRow {
  public_key?: unknown;
}

interface WalletsContent {
  appWallets?: WalletRow[];
  sdkWallets?: WalletRow[];
  externalWallets?: WalletRow[];
}

type WalletIndex = Map<string, PollarWalletSource>;

let cache: { at: number; index: WalletIndex } | null = null;

function indexRows(
  index: WalletIndex,
  rows: WalletRow[] | undefined,
  source: PollarWalletSource,
) {
  for (const row of Array.isArray(rows) ? rows : []) {
    if (typeof row.public_key === "string") index.set(row.public_key, source);
  }
}

/** GET /v3/wallets -> { content: { appWallets, sdkWallets, externalWallets } } */
async function fetchWalletIndex(): Promise<WalletIndex> {
  const key = process.env.POLLAR_SECRET_KEY?.trim();
  if (!key) throw new RelayerError(503, "Server API de Pollar no configurada");

  let res: Response;
  try {
    res = await fetch(`${SERVER_API_BASE}/wallets`, {
      headers: { "x-pollar-api-key": key, accept: "application/json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch {
    throw new RelayerError(502, "No se pudo contactar a Pollar");
  }
  if (!res.ok) throw new RelayerError(502, "Pollar rechazó la consulta");

  const body = (await res.json().catch(() => null)) as {
    content?: WalletsContent;
    success?: boolean;
  } | null;
  if (!body?.success || !body.content) {
    throw new RelayerError(502, "Respuesta inválida de Pollar");
  }
  const index: WalletIndex = new Map();
  indexRows(index, body.content.sdkWallets, "sdk");
  indexRows(index, body.content.externalWallets, "external");
  indexRows(index, body.content.appWallets, "app");
  return index;
}

/** Returns where the wallet is known to the Pollar app, or null if it is not one of its wallets. */
export async function lookupAppWallet(
  address: string,
): Promise<PollarWalletSource | null> {
  const now = Date.now();
  if (!cache || now - cache.at > CACHE_TTL_MS) {
    cache = { at: now, index: await fetchWalletIndex() };
  }
  return cache.index.get(address) ?? null;
}
