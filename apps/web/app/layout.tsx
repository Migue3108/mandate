import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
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
        <TreasuryProvider>
          <AppShell>{children}</AppShell>
        </TreasuryProvider>
      </body>
    </html>
  );
}
