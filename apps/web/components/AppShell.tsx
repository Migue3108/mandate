"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { WalletButton } from "@/components/WalletButton";
import { useTreasury } from "@/components/TreasuryProvider";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { pendingCount, isOnchain, solanaNetwork, resetMockData } =
    useTreasury();

  const isDashboard = pathname === "/";
  const isApprove = pathname === "/aprobar";
  const isVendor = pathname === "/proveedor";
  const isHowItWorks = pathname === "/como-funciona";
  const isVideoSlide = pathname?.startsWith("/video");

  if (isVideoSlide) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-950 text-sm font-bold text-white shadow-xs">
                M
              </span>
              <div>
                <p className="text-sm font-bold leading-none tracking-tight text-slate-950">
                  Mandate
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                  Tesorería CFO
                </p>
              </div>
            </Link>
            <span
              title={`RPC: ${solanaNetwork.rpcUrl}`}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${
                solanaNetwork.isLocalnet
                  ? "bg-indigo-50 text-indigo-800 ring-indigo-600/20"
                  : "bg-emerald-50 text-emerald-800 ring-emerald-600/20"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isOnchain
                    ? "animate-pulse bg-emerald-500"
                    : "bg-amber-500"
                }`}
                aria-hidden="true"
              />
              <span>{solanaNetwork.label}</span>
              <span className="hidden text-[10px] font-medium opacity-75 sm:inline">
                · {isOnchain ? "En vivo" : "Demo"}
              </span>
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
              <Link
                href="/proveedor"
                className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                  isVendor
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                Proveedor
              </Link>
              <Link
                href="/como-funciona"
                className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                  isHowItWorks
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                Cómo funciona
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
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-3 py-2 backdrop-blur-sm md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1.5">
          <Link
            href="/"
            className={`flex min-h-11 items-center justify-center rounded-xl text-xs font-semibold transition-colors ${
              isDashboard
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            Panel CFO
          </Link>
          <Link
            href="/aprobar"
            className={`flex min-h-11 items-center justify-center gap-1 rounded-xl text-xs font-semibold transition-colors ${
              isApprove
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            <span>Aprobar</span>
            {pendingCount > 0 ? (
              <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[11px] font-bold text-slate-950">
                {pendingCount}
              </span>
            ) : null}
          </Link>
          <Link
            href="/proveedor"
            className={`flex min-h-11 items-center justify-center rounded-xl text-xs font-semibold transition-colors ${
              isVendor
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            Proveedor
          </Link>
          <Link
            href="/como-funciona"
            className={`flex min-h-11 items-center justify-center rounded-xl text-xs font-semibold transition-colors ${
              isHowItWorks
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            Cómo funciona
          </Link>
        </div>
      </nav>
    </div>
  );
}
