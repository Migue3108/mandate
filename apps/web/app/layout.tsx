import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { PollarShell } from "@/components/PollarShell";
import { TreasuryProvider } from "@/components/TreasuryProvider";
import { DEFAULT_SOLANA_RPC_URL } from "@/lib/solana";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mandate | Panel CFO de Tesorería",
  description:
    "Panel móvil y web para supervisar presupuestos, pagos de agentes y aprobaciones en USDC.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const solanaRpcUrl =
    process.env.SOLANA_RPC_URL ??
    process.env.NEXT_PUBLIC_SOLANA_RPC ??
    DEFAULT_SOLANA_RPC_URL;

  return (
    <html lang="es">
      <body>
        <PollarShell>
          <TreasuryProvider rpcUrl={solanaRpcUrl}>
            <AppShell>{children}</AppShell>
          </TreasuryProvider>
        </PollarShell>
      </body>
    </html>
  );
}
