"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { WalletButton } from "@/components/WalletButton";
import { useTreasury } from "@/components/TreasuryProvider";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { pendingCount, isOnchain, resetMockData } = useTreasury();

  const isDashboard = pathname === "/";
  const isApprove = pathname === "/aprobar";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-950 text-sm font-bold text-white">
                M
              </span>
              <div>
                <p className="text-sm font-bold leading-none text-slate-900">
                  Mandate
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                  Tesorería CFO
                </p>
              </div>
            </Link>
            <span className="hidden rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600 sm:inline-flex">
              {isOnchain
                ? "Conectado a Solana Devnet"
                : "Datos mock · Sin conexión on-chain"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <nav
              aria-label="Navegación principal"
              className="hidden items-center gap-1.5 md:flex"
            >
              <Link
                href="/"
                className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                  isDashboard
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                Panel CFO
              </Link>
              <Link
                href="/aprobar"
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                  isApprove
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span>Aprobar pagos</span>
                {pendingCount > 0 ? (
                  <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-bold text-slate-950">
                    {pendingCount}
                  </span>
                ) : null}
              </Link>
            </nav>

            <button
              type="button"
              onClick={resetMockData}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              {isOnchain ? "Refrescar" : "Reiniciar demo"}
            </button>
            <WalletButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5 pb-24 sm:px-6 md:py-7 md:pb-12">
        {children}
      </main>

      {/* Navegación móvil fija inferior */}
      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-2 backdrop-blur-sm md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-2 gap-2">
          <Link
            href="/"
            className={`flex min-h-11 items-center justify-center rounded-xl text-sm font-semibold transition-colors ${
              isDashboard
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            Panel CFO
          </Link>
          <Link
            href="/aprobar"
            className={`flex min-h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-colors ${
              isApprove
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            <span>Aprobar</span>
            {pendingCount > 0 ? (
              <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-bold text-slate-950">
                {pendingCount}
              </span>
            ) : null}
          </Link>
        </div>
      </nav>
    </div>
  );
}
