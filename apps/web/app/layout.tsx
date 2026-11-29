import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { PollarShell } from "@/components/PollarShell";
import { TreasuryProvider } from "@/components/TreasuryProvider";
import { DEFAULT_SOLANA_RPC_URL } from "@/lib/solana";
import "@pollar/react/styles.css";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mandate | Tesorería On-Chain para Agentes de IA",
  description:
    "Panel financiero y móvil CFO para gobernar presupuestos, políticas on-chain, pagos de agentes de IA y aprobaciones en USDC sobre Solana.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const solanaRpcUrl =
    process.env.SOLANA_RPC_URL ??
    process.env.NEXT_PUBLIC_SOLANA_RPC ??
    DEFAULT_SOLANA_RPC_URL;

  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} dark`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#0B0A10] text-white antialiased selection:bg-[#9945FF]/40 selection:text-white"
      >
        <PollarShell>
          <TreasuryProvider rpcUrl={solanaRpcUrl}>
            <AppShell>{children}</AppShell>
          </TreasuryProvider>
        </PollarShell>
      </body>
    </html>
  );
}
