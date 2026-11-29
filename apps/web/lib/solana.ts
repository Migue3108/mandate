export type SolanaCluster = "localnet" | "devnet" | "mainnet-beta";

export const DEFAULT_SOLANA_RPC_URL = "https://api.devnet.solana.com";
const LOCALNET_EXPLORER_URL = "http://localhost:8899";

export interface SolanaNetworkInfo {
  cluster: SolanaCluster;
  label: string;
  rpcUrl: string;
  isLocalnet: boolean;
}

export function resolveSolanaNetwork(rpcUrl?: string | null): SolanaNetworkInfo {
  const normalized = (rpcUrl?.trim() || DEFAULT_SOLANA_RPC_URL).replace(/\/+$/, "");
  const lower = normalized.toLowerCase();

  if (
    lower.includes("localhost") ||
    lower.includes("127.0.0.1") ||
    lower.includes("0.0.0.0")
  ) {
    return {
      cluster: "localnet",
      label: "Solana localnet",
      rpcUrl: normalized,
      isLocalnet: true,
    };
  }

  if (lower.includes("mainnet")) {
    return {
      cluster: "mainnet-beta",
      label: "Solana mainnet",
      rpcUrl: normalized,
      isLocalnet: false,
    };
  }

  return {
    cluster: "devnet",
    label: "Solana devnet",
    rpcUrl: normalized,
    isLocalnet: false,
  };
}

const BASE58_RE = /^[1-9A-HJ-NP-Za-km-z]+$/;

export function isBase58Address(value?: string | null): boolean {
  return Boolean(value && value.length >= 32 && value.length <= 44 && BASE58_RE.test(value));
}

export function isBase58Signature(value?: string | null): boolean {
  return Boolean(value && value.length >= 64 && value.length <= 96 && BASE58_RE.test(value));
}

export function getExplorerClusterQuery(rpcUrl?: string | null): string {
  const network = resolveSolanaNetwork(rpcUrl);
  if (network.isLocalnet) {
    const customUrl = network.rpcUrl.startsWith("http")
      ? network.rpcUrl
      : LOCALNET_EXPLORER_URL;
    return `?cluster=custom&customUrl=${customUrl}`;
  }
  if (network.cluster === "devnet") {
    return "?cluster=devnet";
  }
  return "";
}

export function getPaymentExplorerUrl(
  payment: { id: string; txSignatureMock?: string },
  rpcUrl?: string | null,
): { url: string; kind: "tx" | "address"; isLiveTarget: boolean } {
  const query = getExplorerClusterQuery(rpcUrl);

  if (isBase58Signature(payment.txSignatureMock)) {
    return {
      url: `https://explorer.solana.com/tx/${payment.txSignatureMock}${query}`,
      kind: "tx",
      isLiveTarget: true,
    };
  }

  if (isBase58Address(payment.id)) {
    return {
      url: `https://explorer.solana.com/address/${payment.id}${query}`,
      kind: "address",
      isLiveTarget: true,
    };
  }

  const fallbackTarget = payment.txSignatureMock ?? payment.id;
  return {
    url: `https://explorer.solana.com/tx/${encodeURIComponent(fallbackTarget)}${query}`,
    kind: "tx",
    isLiveTarget: false,
  };
}
