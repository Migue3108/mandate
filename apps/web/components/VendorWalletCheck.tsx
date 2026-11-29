"use client";

import { useEffect, useState } from "react";

type CheckState = "loading" | "registered" | "unregistered" | "unavailable";

const LABELS: Record<CheckState, { text: string; className: string }> = {
  loading: {
    text: "Verificando wallet en Pollar…",
    className: "border-white/15 bg-white/[0.04] text-white/70",
  },
  registered: {
    text: "Wallet verificada en Pollar (Server API)",
    className: "border-[#55E9AB]/35 bg-[#55E9AB]/12 text-[#55E9AB]",
  },
  unregistered: {
    text: "Wallet no registrada en la app de Pollar",
    className: "border-[#FFB547]/40 bg-[#FFB547]/10 text-[#FFD085]",
  },
  unavailable: {
    text: "Verificación Pollar no disponible",
    className: "border-white/15 bg-white/[0.04] text-white/70",
  },
};

/** CFO-side check: is the vendor wallet one of this Pollar app's wallets? Calls the server route (secret key stays server-side). */
export function VendorWalletCheck({ address }: { address: string }) {
  const [state, setState] = useState<CheckState>("loading");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/pollar/wallet-status?address=${encodeURIComponent(address)}`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok) return setState("unavailable");
        const data = (await res.json()) as { registered?: boolean };
        setState(data.registered ? "registered" : "unregistered");
      })
      .catch(() => {
        if (!controller.signal.aborted) setState("unavailable");
      });
    return () => controller.abort();
  }, [address]);

  const { text, className } = LABELS[state];
  return (
    <span
      role="status"
      className={`mt-1.5 inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${className}`}
    >
      {text}
    </span>
  );
}
