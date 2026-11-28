"use client";

import { RampWidget, usePollar } from "@pollar/react";
import { getAssociatedTokenAddressSync } from "@solana/spl-token";
import { Connection, PublicKey } from "@solana/web3.js";
import { useCallback, useEffect, useMemo, useState } from "react";
import { POLLAR_ENABLED } from "@/components/PollarShell";
import { StatusBadge } from "@/components/StatusBadge";
import { useTreasury } from "@/components/TreasuryProvider";
import { formatTimestamp, formatUsdc } from "@/lib/mock";
import {
  getExplorerClusterQuery,
  getPaymentExplorerUrl,
  isBase58Address,
} from "@/lib/solana";
import type { PaymentRecord } from "@/lib/types";

const USDC_DECIMALS = 6;
const USDC_SCALE = BigInt(1_000_000);
const DEFAULT_DEVNET_USDC_MINT = "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU";

interface UsdcBalanceState {
  status: "idle" | "loading" | "ready" | "error";
  formatted: string | null;
  source: "pollar" | "rpc" | null;
  error?: string;
}

interface TreasuryPaymentsState {
  status: "idle" | "loading" | "ready" | "error";
  payments: PaymentRecord[];
  error?: string;
}

function formatBaseUnitsUsdc(baseUnits: bigint): string {
  const whole = baseUnits / USDC_SCALE;
  const fraction = (baseUnits % USDC_SCALE).toString().padStart(USDC_DECIMALS, "0");
  const cents = fraction.slice(0, 2);
  const wholeFormatted = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${wholeFormatted}.${cents}`;
}

function formatDecimalStringUsdc(raw: string): string {
  const trimmed = raw.trim();
  if (!/^\d+(\.\d+)?$/.test(trimmed)) return trimmed;
  const [wholePart, fracPart = ""] = trimmed.split(".");
  const wholeFormatted = wholePart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const cents = fracPart.padEnd(2, "0").slice(0, 2);
  return `${wholeFormatted}.${cents}`;
}

function shortenAddress(address: string): string {
  if (address.length <= 12) return address;
  return `${address.slice(0, 6)}…${address.slice(-6)}`;
}

async function fetchUsdcBalanceViaRpc(
  ownerAddress: string,
  rpcUrl: string,
): Promise<string> {
  const owner = new PublicKey(ownerAddress);
  const mintAddress =
    process.env.NEXT_PUBLIC_USDC_MINT?.trim() || DEFAULT_DEVNET_USDC_MINT;
  const mint = new PublicKey(mintAddress);
  const ata = getAssociatedTokenAddressSync(mint, owner, true);
  const connection = new Connection(rpcUrl, "confirmed");
  const info = await connection.getAccountInfo(ata, "confirmed");
  if (!info) return "0.00";
  const tokenBalance = await connection.getTokenAccountBalance(ata, "confirmed");
  const amountBigInt = BigInt(tokenBalance.value.amount);
  return formatBaseUnitsUsdc(amountBigInt);
}

function DevnetRampNotice() {
  return (
    <div
      role="status"
      className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-sm text-amber-950"
    >
      <p className="font-semibold text-amber-950">
        Aviso de red: rampa SPEI/MXN en Solana solo disponible en Mainnet
      </p>
      <p className="mt-1 text-xs leading-relaxed text-amber-900/90">
        Actualmente operas en <strong>devnet / Test mode</strong>. El retiro a
        banco en MXN por SPEI desde USDC en Solana requiere el puente Circle
        CCTP, que únicamente opera en <strong>mainnet</strong>. Puedes abrir el
        widget de Pollar para inspeccionar el flujo sin afectar tu sesión.
      </p>
    </div>
  );
}

function VendorPortalActive() {
  const {
    isAuthenticated,
    wallet,
    wallets,
    walletBalance,
    refreshWalletBalance,
    openLoginModal,
    logout,
  } = usePollar();
  const { solanaNetwork } = useTreasury();

  const [rampOpen, setRampOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [rpcBalanceState, setRpcBalanceState] = useState<UsdcBalanceState>({
    status: "idle",
    formatted: null,
    source: null,
  });
  const [paymentsState, setPaymentsState] = useState<TreasuryPaymentsState>({
    status: "idle",
    payments: [],
  });

  const solanaWallet = useMemo(() => {
    const fromList = wallets.find((w) => w.chain === "SOLANA");
    if (fromList) return fromList;
    if (wallet && wallet.chain === "SOLANA") return wallet;
    return null;
  }, [wallets, wallet]);

  const vendorAddress = solanaWallet?.address ?? null;
  const isManagedByPollar =
    solanaWallet?.custody === "internal" || solanaWallet?.custody === "smart";

  const pollarUsdcBalance = useMemo(() => {
    if (walletBalance.step !== "loaded") return null;
    const record = walletBalance.data.balances.find(
      (b) =>
        (b.chain === "SOLANA" || !b.chain) &&
        b.code.toUpperCase() === "USDC" &&
        b.balance !== null,
    );
    return record?.balance ?? null;
  }, [walletBalance]);

  const loadRpcBalance = useCallback(async () => {
    if (!vendorAddress || !isBase58Address(vendorAddress)) return;
    setRpcBalanceState({ status: "loading", formatted: null, source: null });
    try {
      const formatted = await fetchUsdcBalanceViaRpc(
        vendorAddress,
        solanaNetwork.rpcUrl,
      );
      setRpcBalanceState({ status: "ready", formatted, source: "rpc" });
    } catch {
      setRpcBalanceState({
        status: "error",
        formatted: null,
        source: null,
        error: "No se pudo consultar el saldo USDC en Solana.",
      });
    }
  }, [vendorAddress, solanaNetwork.rpcUrl]);

  const loadVendorPayments = useCallback(async () => {
    if (!vendorAddress) {
      setPaymentsState({ status: "idle", payments: [] });
      return;
    }
    setPaymentsState((prev) => ({
      status: "loading",
      payments: prev.payments,
    }));
    try {
      const res = await fetch("/api/treasury", { cache: "no-store" });
      if (res.status === 503) {
        setPaymentsState({
          status: "error",
          payments: [],
          error:
            "La tesorería on-chain aún no está configurada en este entorno.",
        });
        return;
      }
      if (!res.ok) {
        setPaymentsState({
          status: "error",
          payments: [],
          error: "No se pudieron consultar los pagos recibidos desde Mandate.",
        });
        return;
      }
      const data = (await res.json()) as { payments?: PaymentRecord[] };
      const allPayments = Array.isArray(data.payments) ? data.payments : [];
      const received = allPayments.filter(
        (p) =>
          p.status === "Executed" &&
          (p.vendorAddress === vendorAddress ||
            p.description.includes(vendorAddress)),
      );
      setPaymentsState({ status: "ready", payments: received });
    } catch {
      setPaymentsState({
        status: "error",
        payments: [],
        error: "Error de conexión al consultar /api/treasury.",
      });
    }
  }, [vendorAddress]);

  useEffect(() => {
    if (!isAuthenticated || !vendorAddress) return;
    const timer = window.setTimeout(() => {
      void refreshWalletBalance();
      void loadVendorPayments();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [isAuthenticated, vendorAddress, refreshWalletBalance, loadVendorPayments]);

  useEffect(() => {
    if (
      !isAuthenticated ||
      !vendorAddress ||
      pollarUsdcBalance !== null ||
      walletBalance.step === "loading"
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      void loadRpcBalance();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [
    isAuthenticated,
    vendorAddress,
    pollarUsdcBalance,
    walletBalance.step,
    loadRpcBalance,
  ]);

  const balanceState: UsdcBalanceState = useMemo(() => {
    if (!isAuthenticated || !vendorAddress) {
      return { status: "idle", formatted: null, source: null };
    }
    if (pollarUsdcBalance !== null) {
      return {
        status: "ready",
        formatted: formatDecimalStringUsdc(pollarUsdcBalance),
        source: "pollar",
      };
    }
    if (walletBalance.step === "loading") {
      return { status: "loading", formatted: null, source: null };
    }
    return rpcBalanceState;
  }, [
    isAuthenticated,
    vendorAddress,
    pollarUsdcBalance,
    walletBalance.step,
    rpcBalanceState,
  ]);

  const handleRefreshAll = useCallback(async () => {
    await Promise.all([
      refreshWalletBalance(),
      loadRpcBalance(),
      loadVendorPayments(),
    ]);
  }, [refreshWalletBalance, loadRpcBalance, loadVendorPayments]);

  const handleCopyAddress = useCallback(async () => {
    if (!vendorAddress) return;
    try {
      await navigator.clipboard.writeText(vendorAddress);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }, [vendorAddress]);

  const totalReceivedUsdc = useMemo(
    () => paymentsState.payments.reduce((acc, p) => acc + p.amountUsdc, 0),
    [paymentsState.payments],
  );

  if (!isAuthenticated) {
    return (
      <div className="space-y-4">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="max-w-lg space-y-3">
            <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              Wallet Solana gestionada por Pollar
            </span>
            <h2 className="text-xl font-bold tracking-tight text-slate-950">
              Inicia sesión con tu correo para cobrar facturas de Mandate
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Al entrar con tu correo electrónico, Pollar te asigna una dirección
              Solana sin necesidad de instalar extensiones ni respaldar frases
              semilla. Compártela con el CFO de tu cliente para recibir pagos en
              USDC al instante.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={openLoginModal}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 sm:w-auto"
              >
                Iniciar sesión con correo (Pollar)
              </button>
            </div>
          </div>
        </section>

        <DevnetRampNotice />
      </div>
    );
  }

  const explorerQuery = getExplorerClusterQuery(solanaNetwork.rpcUrl);
  const addressExplorerUrl = vendorAddress
    ? `https://explorer.solana.com/address/${vendorAddress}${explorerQuery}`
    : null;

  return (
    <div className="space-y-5">
      <section className="grid gap-4 md:grid-cols-2">
        {/* Tarjeta de Wallet del Proveedor */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Tu wallet Solana
              </p>
              <p className="mt-1 text-xs font-medium text-emerald-700">
                {isManagedByPollar
                  ? "Gestionada por Pollar (login por correo)"
                  : "Conectada vía Pollar"}
              </p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cerrar sesión
            </button>
          </div>

          {vendorAddress ? (
            <div className="mt-4 space-y-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="font-mono text-xs break-all text-slate-800">
                  {vendorAddress}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyAddress()}
                  className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                >
                  {copied ? "Dirección copiada" : "Copiar dirección"}
                </button>
                {addressExplorerUrl ? (
                  <a
                    href={addressExplorerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Ver en Solana Explorer ↗
                  </a>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              Tu sesión está activa, pero aún no se ha provisionado una wallet
              en Solana para esta cuenta.
            </div>
          )}
        </div>

        {/* Tarjeta de Saldo USDC y Retiro SPEI */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Saldo disponible (USDC)
              </p>
              <button
                type="button"
                onClick={() => void handleRefreshAll()}
                disabled={balanceState.status === "loading"}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
              >
                {balanceState.status === "loading" ? "Actualizando…" : "Actualizar"}
              </button>
            </div>

            <div className="mt-3">
              {balanceState.status === "loading" && !balanceState.formatted ? (
                <div
                  className="h-9 w-40 animate-pulse rounded-lg bg-slate-200"
                  aria-label="Cargando saldo USDC"
                />
              ) : balanceState.status === "error" ? (
                <p className="text-sm font-medium text-red-700" role="alert">
                  {balanceState.error}
                </p>
              ) : (
                <p className="text-3xl font-bold tracking-tight text-slate-950">
                  {balanceState.formatted ?? "0.00"}{" "}
                  <span className="text-base font-semibold text-slate-500">
                    USDC
                  </span>
                </p>
              )}
              {balanceState.source ? (
                <p className="mt-1 text-xs text-slate-500">
                  Fuente:{" "}
                  {balanceState.source === "pollar"
                    ? "Pollar SDK"
                    : `Solana RPC (${solanaNetwork.label})`}
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => setRampOpen(true)}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
            >
              Retirar a mi banco (SPEI · MXN)
            </button>
          </div>
        </div>
      </section>

      <DevnetRampNotice />

      {/* Historial de pagos recibidos desde Mandate */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-950">
              Pagos recibidos desde Mandate
            </h2>
            <p className="text-xs text-slate-500">
              Solicitudes on-chain ejecutadas hacia{" "}
              <span className="font-mono">
                {vendorAddress ? shortenAddress(vendorAddress) : "tu wallet"}
              </span>
            </p>
          </div>
          {paymentsState.status === "ready" && paymentsState.payments.length > 0 ? (
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-600/20">
              Total recibido: {formatUsdc(totalReceivedUsdc)}
            </span>
          ) : null}
        </div>

        <div className="p-5">
          {paymentsState.status === "loading" &&
          paymentsState.payments.length === 0 ? (
            <div className="space-y-3" aria-label="Cargando pagos recibidos">
              <div className="h-14 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-14 animate-pulse rounded-xl bg-slate-100" />
            </div>
          ) : paymentsState.status === "error" ? (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
            >
              <p className="font-semibold">No se pudieron cargar los pagos</p>
              <p className="mt-1 text-xs text-red-800">{paymentsState.error}</p>
              <button
                type="button"
                onClick={() => void loadVendorPayments()}
                className="mt-3 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
              >
                Reintentar
              </button>
            </div>
          ) : paymentsState.payments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center">
              <p className="text-sm font-semibold text-slate-800">
                Aún no tienes pagos ejecutados en Mandate
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Cuando un agente de IA o el CFO ejecute un pago en USDC hacia tu
                dirección Solana, aparecerá aquí automáticamente.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {paymentsState.payments.map((payment) => {
                const explorer = getPaymentExplorerUrl(
                  payment,
                  solanaNetwork.rpcUrl,
                );
                return (
                  <article
                    key={payment.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900">
                          {payment.invoiceId}
                        </span>
                        <StatusBadge status={payment.status} />
                      </div>
                      <p className="text-xs text-slate-600">
                        Departamento: <strong>{payment.departmentName}</strong> ·{" "}
                        {formatTimestamp(payment.createdAt)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <p className="text-base font-bold text-slate-950">
                        {formatUsdc(payment.amountUsdc)}
                      </p>
                      <a
                        href={explorer.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Explorer ↗
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 
        Nota de compatibilidad (@pollar/react v0.12.0 instalada):
        En npm la versión estable es 0.12.0 y su d.ts define exclusivamente:
          interface RampWidgetProps { onClose: () => void; }
        Las props initial y language fueron introducidas en la fuente local v0.12.1 (pollar/),
        la cual no ha sido publicada como versión estable final en npm (solo release candidates).
        Siguiendo 01-calidad.md (tipos estrictos, cero evasión con casts), se utiliza la firma
        tipada válida de v0.12.0 sin cast.
      */}
      {rampOpen ? <RampWidget onClose={() => setRampOpen(false)} /> : null}
    </div>
  );
}

export function VendorPortal() {
  if (!POLLAR_ENABLED) {
    return (
      <div className="space-y-4">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-950">
            Pollar no configurado en este entorno
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Configura{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
              NEXT_PUBLIC_POLLAR_API_KEY
            </code>{" "}
            en <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">apps/web/.env.local</code>{" "}
            para habilitar el inicio de sesión por correo del proveedor, la
            wallet Solana gestionada por Pollar y el widget de retiro SPEI/MXN.
          </p>
        </section>
        <DevnetRampNotice />
      </div>
    );
  }

  return <VendorPortalActive />;
}
