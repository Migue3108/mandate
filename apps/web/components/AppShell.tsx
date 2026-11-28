"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useTreasury } from "@/components/TreasuryProvider";
import { WalletButton } from "@/components/WalletButton";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const {
    pendingCount,
    isOnchain,
    isLoadingTreasury,
    solanaNetwork,
    resetMockData,
  } = useTreasury();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isDashboard = pathname === "/";
  const isApprove = pathname === "/aprobar";
  const isVendor = pathname === "/proveedor";
  const isHowItWorks = pathname === "/como-funciona";
  const isVideoSlide = pathname?.startsWith("/video");

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    }
    if (mobileMenuOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  if (isVideoSlide) {
    return <>{children}</>;
  }

  const navItems = [
    {
      href: "/",
      label: "Panel CFO",
      shortLabel: "Panel",
      active: isDashboard,
      badge: null,
    },
    {
      href: "/aprobar",
      label: "Aprobar pagos",
      shortLabel: "Aprobar",
      active: isApprove,
      badge: pendingCount > 0 ? pendingCount : null,
    },
    {
      href: "/proveedor",
      label: "Proveedor",
      shortLabel: "Proveedor",
      active: isVendor,
      badge: null,
    },
    {
      href: "/como-funciona",
      label: "Cómo funciona",
      shortLabel: "Flujo",
      active: isHowItWorks,
      badge: null,
    },
  ];

  return (
    <div className="relative min-h-screen bg-[#0B0A10] text-white">
      {/* Skip to main content for keyboard accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#55E9AB] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#0B0A10]"
      >
        Saltar al contenido principal
      </a>

      {/* Decorative ambient glows */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[420px] overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-40 left-1/4 h-96 w-96 rounded-full bg-[#9945FF]/15 blur-[130px]" />
        <div className="absolute -top-32 right-1/4 h-80 w-80 rounded-full bg-[#55E9AB]/10 blur-[120px]" />
      </div>

      {/* Fixed 56px Header with glass blur */}
      <header className="fixed inset-x-0 top-0 z-40 h-14 border-b border-white/10 bg-[#0B0A10]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="group flex shrink-0 items-center gap-2 rounded-lg py-1 pr-1 focus-visible:outline-2 focus-visible:outline-[#55E9AB]"
              aria-label="Mandate — Ir al Panel CFO"
            >
              <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-white/20 bg-gradient-to-br from-[#9945FF] via-[#6e35d9] to-[#55E9AB] text-sm font-bold text-[#0B0A10] shadow-[0_0_20px_rgba(153,69,255,0.4)]">
                M
              </span>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-medium tracking-[-0.03em] text-white">
                    Mandate
                  </span>
                  <span className="hidden rounded border border-white/15 bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] font-medium text-white/75 xl:inline-block">
                    Built on Solana
                  </span>
                </div>
                <p className="hidden text-[11px] leading-none text-white/70 sm:block">
                  Tesorería para Agentes IA
                </p>
              </div>
            </Link>

            <span
              title={`RPC: ${solanaNetwork.rpcUrl}`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-2 py-1 text-[11px] font-medium whitespace-nowrap text-white/85 sm:px-2.5"
            >
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  isOnchain
                    ? "animate-pulse bg-[#55E9AB] shadow-[0_0_8px_#55E9AB]"
                    : "bg-[#9945FF]"
                }`}
                aria-hidden="true"
              />
              <span className="sm:hidden">
                {solanaNetwork.isLocalnet ? "Localnet" : "Devnet"}
              </span>
              <span className="hidden sm:inline">
                {solanaNetwork.label}
              </span>
              <span className="hidden text-[10px] text-white/70 md:inline">
                · {isOnchain ? "On-chain" : "Simulado"}
              </span>
            </span>
          </div>

          {/* Desktop Navigation */}
          <nav
            aria-label="Navegación principal"
            className="hidden items-center gap-1 lg:flex"
          >
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={item.active ? "page" : undefined}
                className={`inline-flex min-h-9 items-center gap-2 rounded-[8px] px-3.5 py-1.5 text-xs font-medium transition-all ${
                  item.active
                    ? "border border-white/20 bg-white/[0.12] text-white shadow-[0_0_20px_rgba(153,69,255,0.2)]"
                    : "border border-transparent text-white/70 hover:border-white/10 hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                <span>{item.label}</span>
                {item.badge !== null ? (
                  <span
                    className="rounded-full bg-[#55E9AB] px-1.5 py-0.5 font-mono text-[11px] font-bold leading-none text-[#0B0A10]"
                    aria-label={`${item.badge} pendientes`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            ))}
          </nav>

          {/* Actions & Mobile Menu Trigger */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={resetMockData}
              disabled={isLoadingTreasury}
              aria-label={
                isOnchain
                  ? "Refrescar estado de tesorería on-chain"
                  : "Reiniciar datos de demostración"
              }
              className="btn-glass hidden min-h-9 items-center gap-1.5 px-3 py-1.5 text-xs font-medium sm:inline-flex"
            >
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                className={`h-3.5 w-3.5 text-[#55E9AB] ${
                  isLoadingTreasury ? "animate-spin" : ""
                }`}
                aria-hidden="true"
              >
                <path
                  d="M13.5 8a5.5 5.5 0 1 1-1.35-3.6M13.5 2.5v2.6h-2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>{isOnchain ? "Refrescar" : "Reiniciar demo"}</span>
            </button>

            <WalletButton />

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={
                mobileMenuOpen
                  ? "Cerrar menú de navegación"
                  : "Abrir menú de navegación"
              }
              className="btn-glass inline-flex h-9 w-9 items-center justify-center lg:hidden"
            >
              {mobileMenuOpen ? (
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path
                    d="M5 5l10 10M15 5L5 15"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path
                    d="M3 6h14M3 10h14M3 14h10"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Accessible Collapsible Mobile Menu Drawer */}
        {mobileMenuOpen ? (
          <div
            id="mobile-nav-drawer"
            role="dialog"
            aria-label="Menú de navegación móvil"
            className="border-b border-white/20 bg-[#0B0A10] px-4 py-4 shadow-[0_24px_48px_rgba(0,0,0,0.95)] lg:hidden"
          >
            <nav aria-label="Menú principal móvil" className="space-y-1.5">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={item.active ? "page" : undefined}
                  className={`flex min-h-11 items-center justify-between rounded-[8px] px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    item.active
                      ? "border border-[#55E9AB]/50 bg-[#17161F] text-white"
                      : "border border-white/12 bg-[#121212] text-white/85 hover:bg-[#17161F] hover:text-white"
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badge !== null ? (
                    <span className="rounded-full bg-[#55E9AB] px-2 py-0.5 font-mono text-xs font-bold text-[#0B0A10]">
                      {item.badge} pendientes
                    </span>
                  ) : null}
                </Link>
              ))}
            </nav>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
              <span className="font-mono text-xs text-white/75">
                Built on Solana · {solanaNetwork.label}
              </span>
              <button
                type="button"
                onClick={() => {
                  resetMockData();
                  setMobileMenuOpen(false);
                }}
                className="btn-glass min-h-10 shrink-0 px-3.5 py-2 text-xs font-medium whitespace-nowrap"
              >
                {isOnchain ? "Refrescar datos" : "Reiniciar demo"}
              </button>
            </div>
          </div>
        ) : null}
      </header>

      {/* Main Content (pt-20 clears fixed 56px header) */}
      <main
        id="main-content"
        className="mx-auto max-w-7xl px-3.5 pt-20 pb-28 sm:px-6 md:pt-22 md:pb-16"
      >
        {children}
      </main>

      {/* Subtle Footer (Desktop) */}
      <footer className="hidden border-t border-white/10 bg-[#0B0A10]/90 py-6 text-xs text-white/70 md:block">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6">
          <div className="flex items-center gap-3">
            <span className="font-medium text-white">Mandate</span>
            <span className="text-white/30">·</span>
            <span>Tesorería corporativa on-chain para agentes de IA</span>
          </div>
          <div className="flex items-center gap-3 font-mono text-[11px] text-white/75">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#55E9AB]" aria-hidden="true" />
              Built on Solana
            </span>
            <span>Anchor Vault PDA · Pollar SIWS &amp; MCP</span>
          </div>
        </div>
      </footer>

      {/* Fixed Bottom Mobile Bar for One-Thumb CFO Access (min 44px touch targets) */}
      <nav
        aria-label="Accesos rápidos móviles"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-white/15 bg-[#0B0A10]/95 px-2 py-2 backdrop-blur-xl lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4 gap-1.5">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              aria-current={item.active ? "page" : undefined}
              className={`flex min-h-[44px] items-center justify-center gap-1 rounded-[8px] px-1.5 text-center text-[11px] font-medium transition-colors ${
                item.active
                  ? "border border-[#55E9AB]/50 bg-white/[0.12] text-white"
                  : "border border-white/10 bg-white/[0.04] text-white/75 hover:bg-white/[0.08] hover:text-white"
              }`}
            >
              <span className="truncate">{item.shortLabel}</span>
              {item.badge !== null ? (
                <span className="shrink-0 rounded-full bg-[#55E9AB] px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-[#0B0A10]">
                  {item.badge}
                </span>
              ) : null}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
