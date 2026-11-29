"use client";

import { PollarProvider } from "@pollar/react";
import { solanaWalletStandardAdapters } from "@pollar/solana-wallet-standard-adapter";
import type { ReactNode } from "react";

const POLLAR_API_KEY = process.env.NEXT_PUBLIC_POLLAR_API_KEY;

// Wallet Standard discovery (Phantom, Solflare, Backpack...). SSR-safe: returns [] on the server.
const solanaAdapters = solanaWalletStandardAdapters();

// NOTE: do NOT pass `appConfig` to PollarProvider. Per @pollar/react docs, a
// manual appConfig without emailEnabled/providers/embeddedWallets turns EVERY
// login method off ("the login modal renders with no way in"). Leaving it
// undefined makes the SDK fetch /applications/config (login methods, branding,
// chains) from the Pollar dashboard on mount.

export const POLLAR_ENABLED = Boolean(POLLAR_API_KEY && POLLAR_API_KEY !== "pub_testnet_");

/** Wraps the app in PollarProvider; without an API key the UI stays in mock mode. */
export function PollarShell({ children }: { children: ReactNode }) {
  if (!POLLAR_ENABLED || !POLLAR_API_KEY) return <>{children}</>;
  return (
    <PollarProvider
      client={{ apiKey: POLLAR_API_KEY, walletAdapters: solanaAdapters }}
    >
      {children}
    </PollarProvider>
  );
}