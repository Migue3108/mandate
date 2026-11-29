"use client";

import { PollarProvider, type PollarConfig } from "@pollar/react";
import { solanaWalletStandardAdapters } from "@pollar/solana-wallet-standard-adapter";
import type { ReactNode } from "react";

const POLLAR_API_KEY = process.env.NEXT_PUBLIC_POLLAR_API_KEY;

// Wallet Standard discovery (Phantom, Solflare, Backpack...). SSR-safe: returns [] on the server.
const solanaAdapters = solanaWalletStandardAdapters();

const appConfig: PollarConfig = {
  application: { name: "Mandate", network: "testnet", chains: ["SOLANA"] },
  styles: { theme: "light", accentColor: "#0f172a" },
};

export const POLLAR_ENABLED = Boolean(POLLAR_API_KEY && POLLAR_API_KEY !== "pub_testnet_");

/** Wraps the app in PollarProvider; without an API key the UI stays in mock mode. */
export function PollarShell({ children }: { children: ReactNode }) {
  if (!POLLAR_ENABLED || !POLLAR_API_KEY) return <>{children}</>;
  return (
    <PollarProvider
      client={{ apiKey: POLLAR_API_KEY, walletAdapters: solanaAdapters }}
      appConfig={appConfig}
    >
      {children}
    </PollarProvider>
  );
}