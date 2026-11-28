"use client";

import { usePollar } from "@pollar/react";
import { POLLAR_ENABLED } from "@/components/PollarShell";

const btn =
  "rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100";

function shorten(address: string): string {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

function PollarWalletButton() {
  const { wallet, isAuthenticated, openLoginModal, logout } = usePollar();

  if (isAuthenticated && wallet) {
    return (
      <button type="button" onClick={logout} className={btn} title="Cerrar sesión">
        {shorten(wallet.address)} · Salir
      </button>
    );
  }
  // The login modal offers email login and the detected Solana wallets (Phantom) via SIWS.
  return (
    <button
      type="button"
      onClick={openLoginModal}
      className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
    >
      Conectar
    </button>
  );
}

export function WalletButton() {
  if (!POLLAR_ENABLED) {
    return (
      <span className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-500">
        Modo mock
      </span>
    );
  }
  return <PollarWalletButton />;
}