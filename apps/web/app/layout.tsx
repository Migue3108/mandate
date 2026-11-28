import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { PollarShell } from "@/components/PollarShell";
import { TreasuryProvider } from "@/components/TreasuryProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mandate | Panel CFO de Tesorería",
  description:
    "Panel móvil y web para supervisar presupuestos, pagos de agentes y aprobaciones en USDC.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>
        <PollarShell>
          <TreasuryProvider>
            <AppShell>{children}</AppShell>
          </TreasuryProvider>
        </PollarShell>
      </body>
    </html>
  );
}
