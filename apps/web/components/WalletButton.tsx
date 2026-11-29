"use client";

import { usePollar } from "@pollar/react";
import { POLLAR_ENABLED } from "@/components/PollarShell";
import { useTreasury } from "@/components/TreasuryProvider";

function shorten(address: string): string {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

function ModeTogglePill() {
  const { isDemoMode, setDemoMode } = useTreasury();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDemoMode}
      onClick={() => setDemoMode(!isDemoMode)}
      title={
        isDemoMode
          ? "Modo Demo activo (simulación local). Pulsa para volver a Modo en vivo (Solana devnet)."
          : "Modo en vivo activo (Solana devnet). Pulsa para cambiar a Modo Demo."
      }
      className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[8px] border px-2.5 py-1.5 font-mono text-[11px] font-semibold whitespace-nowrap transition-colors sm:min-h-9 ${
        isDemoMode
          ? "border-[#FFB547]/50 bg-[#FFB547]/15 text-[#FFD085] hover:bg-[#FFB547]/25"
          : "border-[#55E9AB]/40 bg-[#55E9AB]/12 text-[#55E9AB] hover:bg-[#55E9AB]/20"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
          isDemoMode
            ? "bg-[#FFB547]"
            : "animate-pulse bg-[#55E9AB] shadow-[0_0_6px_#55E9AB]"
        }`}
        aria-hidden="true"
      />
      <span>{isDemoMode ? "Modo Demo" : "En vivo"}</span>
    </button>
  );
}

function PollarWalletButton({ label = "Conectar wallet" }: { label?: string }) {
  const { wallet, wallets, isAuthenticated, openLoginModal, logout } =
    usePollar();
  const { onchainApprover } = useTreasury();

  const solanaWallet =
    wallets?.find((w) => w.chain === "SOLANA") ??
    (wallet && (wallet as { chain?: string }).chain === "SOLANA" ? wallet : null);

  if (isAuthenticated && (solanaWallet || wallet)) {
    const addr = solanaWallet?.address ?? wallet?.address ?? "";
    const isExternal = solanaWallet?.custody === "external";
    const isCfoRole = Boolean(
      isExternal && addr && onchainApprover && addr === onchainApprover,
    );
    const roleLabel = isCfoRole ? "CFO" : "Solo lectura";

    return (
      <button
        type="button"
        onClick={logout}
        className="btn-glass inline-flex min-h-[44px] shrink-0 items-center gap-2 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-white sm:min-h-9 sm:px-3"
        aria-label={`Wallet conectada ${addr} (${roleLabel}). Pulsa para cerrar sesión`}
        title={`Conectado: ${addr} · Rol: ${roleLabel} (pulsa para salir)`}
      >
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${
            isCfoRole ? "bg-[#55E9AB]" : "bg-[#FFB547]"
          }`}
          aria-hidden="true"
        />
        <span className="font-mono">{shorten(addr)}</span>
        <span
          className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
            isCfoRole
              ? "border border-[#55E9AB]/40 bg-[#55E9AB]/20 text-[#55E9AB]"
              : "border border-[#FFB547]/40 bg-[#FFB547]/20 text-[#FFD085]"
          }`}
        >
          {roleLabel}
        </span>
        <span className="hidden text-white/70 sm:inline">· Salir</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={openLoginModal}
      aria-label="Conectar wallet mediante Pollar (Phantom SIWS o correo)"
      className="btn-pill-white inline-flex min-h-[44px] shrink-0 items-center gap-2 py-1.5 pr-1.5 pl-3 text-xs font-semibold whitespace-nowrap sm:min-h-9 sm:pl-3.5"
    >
      <span>{label}</span>
      <span
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0B0A10] text-white"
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

export function WalletButton({
  label = "Conectar wallet",
  showModeToggle = true,
}: {
  label?: string;
  showModeToggle?: boolean;
}) {
  if (!POLLAR_ENABLED) {
    return (
      <span
        className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[8px] border border-white/15 bg-white/[0.06] px-2 py-1.5 text-xs font-medium whitespace-nowrap text-white/85 sm:min-h-9 sm:px-3"
        title="Modo demostración local activo"
      >
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#FFB547]"
          aria-hidden="true"
        />
        <span>Modo Demo</span>
      </span>
    );
  }
  return (
    <div className="inline-flex items-center gap-1.5 sm:gap-2">
      {showModeToggle ? <ModeTogglePill /> : null}
      <PollarWalletButton label={label} />
    </div>
  );
}

export function ConnectPhantomCta({
  label = "Conectar wallet",
  onDemoAction,
}: {
  label?: string;
  onDemoAction?: () => void;
}) {
  if (!POLLAR_ENABLED) {
    return (
      <button
        type="button"
        onClick={onDemoAction}
        className="btn-pill-white inline-flex min-h-[44px] shrink-0 items-center gap-2 py-1.5 pr-2 pl-3.5 text-xs font-semibold whitespace-nowrap"
      >
        <span>{label}</span>
        <span
          className="rounded-full bg-[#0B0A10] px-2 py-0.5 font-mono text-[10px] font-bold text-[#55E9AB]"
          aria-hidden="true"
        >
          Simulado
        </span>
      </button>
    );
  }
  return <PollarWalletButton label={label} />;
}
