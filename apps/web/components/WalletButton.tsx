"use client";

import { usePollar } from "@pollar/react";
import { POLLAR_ENABLED } from "@/components/PollarShell";

function shorten(address: string): string {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

function PollarWalletButton() {
  const { wallet, wallets, isAuthenticated, openLoginModal, logout } =
    usePollar();

  const solanaWallet =
    wallets?.find((w) => w.chain === "SOLANA") ??
    (wallet && (wallet as { chain?: string }).chain === "SOLANA" ? wallet : null);

  if (isAuthenticated && (solanaWallet || wallet)) {
    const addr = solanaWallet?.address ?? wallet?.address ?? "";
    const isExternal = solanaWallet?.custody === "external";
    return (
      <button
        type="button"
        onClick={logout}
        className="btn-glass inline-flex min-h-9 items-center gap-2 px-3 py-1.5 text-xs font-medium text-white"
        aria-label={`Wallet conectada ${addr}. Pulsa para cerrar sesión`}
        title="Cerrar sesión de wallet"
      >
        <span
          className={`h-2 w-2 rounded-full ${
            isExternal ? "bg-[#55E9AB]" : "bg-[#9945FF]"
          }`}
          aria-hidden="true"
        />
        <span className="font-mono">{shorten(addr)}</span>
        <span className="text-white/70">· Salir</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={openLoginModal}
      aria-label="Conectar wallet Phantom mediante Pollar SIWS"
      className="btn-pill-white inline-flex min-h-9 shrink-0 items-center gap-2 py-1.5 pr-1.5 pl-3 text-xs font-semibold whitespace-nowrap sm:pl-3.5"
    >
      <span>Phantom</span>
      <span
        className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0B0A10] text-white"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 16 16"
          fill="none"
          className="h-3.5 w-3.5"
          stroke="currentColor"
          strokeWidth="1.75"
        >
          <path
            d="M4 12L12 4M12 4H5.5M12 4V10.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </button>
  );
}

export function WalletButton() {
  if (!POLLAR_ENABLED) {
    return (
      <span
        className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-[8px] border border-white/15 bg-white/[0.06] px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-white/85 sm:px-3"
        title="Modo demostración local sin llave Pollar"
      >
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#55E9AB]" aria-hidden="true" />
        <span>Modo Demo</span>
      </span>
    );
  }
  return <PollarWalletButton />;
}
