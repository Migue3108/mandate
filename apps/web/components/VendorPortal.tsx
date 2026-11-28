"use client";

import { RampWidget, usePollar } from "@pollar/react";
import { getAssociatedTokenAddressSync } from "@solana/spl-token";
import { Connection, PublicKey } from "@solana/web3.js";
import { useCallback, useEffect, useMemo, useState } from "react";
import { POLLAR_ENABLED } from "@/components/PollarShell";
import { SendUsdcForm } from "@/components/SendUsdcForm";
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
      className="rounded-2xl border border-[#FFB547]/40 bg-[#FFB547]/10 p-4 text-sm text-[#FFD085]"
    >
      <div className="flex items-start gap-3">
        <span
          className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FFB547]/20 text-xs font-bold text-[#FFB547]"
          aria-hidden="true"
        >
          !
        </span>
        <div>
          <p className="font-medium text-white">
            Aviso de red: rampa SPEI/MXN en Solana disponible en Mainnet
          </p>
          <p className="mt-1 text-xs leading-relaxed text-white/75">
            Actualmente operas en <strong>devnet / Test mode</strong>. El retiro
            a cuenta bancaria en MXN vía SPEI desde USDC en Solana utiliza el
            puente Circle CCTP en <strong>mainnet</strong>. En devnet puedes
            abrir el widget de Pollar para consultar la cotización informativa.
          </p>
        </div>
      </div>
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
  const { solanaNetwork, payments: mockAndTreasuryPayments } = useTreasury();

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

  const recentExecutedPreview = useMemo(
    () =>
      mockAndTreasuryPayments
        .filter((p) => p.status === "Executed")
        .slice(0, 3),
    [mockAndTreasuryPayments],
  );

  if (!isAuthenticated) {
    return (
      <div className="space-y-6">
        <section className="surface-card relative overflow-hidden p-6 sm:p-8">
          <div
            className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-[#55E9AB]/15 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative z-10 max-w-xl space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 font-mono text-xs text-white/85">
              Wallet Solana embebida · @pollar/react
            </span>
            <h2 className="heading-h3 text-white">
              Inicia sesión con tu correo para cobrar facturas en USDC
            </h2>
            <p className="text-sm leading-relaxed text-white/75">
              Al autenticarte con tu correo electrónico, Pollar te asigna una
              dirección Solana sin instalar extensiones ni custodiar frases
              semilla. Compártela con tu cliente para recibir liquidaciones
              instantáneas desde el vault de Mandate.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={openLoginModal}
                className="btn-pill-white inline-flex min-h-[44px] w-full items-center justify-center gap-3 py-2.5 pr-2.5 pl-5 text-sm font-semibold sm:w-auto"
              >
                <span>Iniciar sesión con correo (Pollar)</span>
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B0A10] text-white"
                  aria-hidden="true"
                >
                  →
                </span>
              </button>
            </div>
          </div>
        </section>

        <DevnetRampNotice />

        {/* Preview of Executed Settlements in Mandate */}
        <section className="surface-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-medium text-white">
                Liquidaciones recientes en el protocolo Mandate
              </h3>
              <p className="text-xs text-white/70">
                Ejemplo de pagos liquidados automáticamente desde el vault USDC hacia proveedores autorizados.
              </p>
            </div>
            <span className="rounded-full border border-[#55E9AB]/35 bg-[#55E9AB]/12 px-2.5 py-0.5 font-mono text-[11px] text-[#55E9AB]">
              Liquidación SPL instantánea
            </span>
          </div>
          <div className="mt-4 space-y-2.5">
            {recentExecutedPreview.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-3.5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-white">
                      {item.invoiceId}
                    </span>
                    <StatusBadge status={item.status} size="sm" />
                  </div>
                  <p className="mt-1 text-xs text-white/70">
                    {item.vendorName} · {item.departmentName}
                  </p>
                </div>
                <p className="font-mono text-sm font-semibold text-[#55E9AB]">
                  {formatUsdc(item.amountUsdc)}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  const explorerQuery = getExplorerClusterQuery(solanaNetwork.rpcUrl);
  const addressExplorerUrl = vendorAddress
    ? `https://explorer.solana.com/address/${vendorAddress}${explorerQuery}`
    : null;

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-2">
        {/* Vendor Wallet Card */}
        <div className="surface-card p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xs tracking-wider text-white/70 uppercase">
                Tu wallet Solana
              </p>
              <p className="mt-1 text-xs font-medium text-[#55E9AB]">
                {isManagedByPollar
                  ? "Gestionada por Pollar (login por correo)"
                  : "Conectada vía Pollar"}
              </p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="btn-glass min-h-[44px] px-3 py-1.5 text-xs font-medium sm:min-h-9"
            >
              Cerrar sesión
            </button>
          </div>

          {vendorAddress ? (
            <div className="mt-4 space-y-3">
              <div className="rounded-xl border border-white/15 bg-[#0B0A10] p-3.5">
                <p className="font-mono text-xs break-all text-white">
                  {vendorAddress}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyAddress()}
                  className="btn-glass inline-flex min-h-[44px] items-center justify-center px-3.5 py-2 text-xs font-medium sm:min-h-10"
                >
                  {copied ? "✓ Dirección copiada" : "Copiar dirección"}
                </button>
                {addressExplorerUrl ? (
                  <a
                    href={addressExplorerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-glass inline-flex min-h-[44px] items-center justify-center px-3.5 py-2 text-xs font-medium sm:min-h-10"
                  >
                    Ver en Solana Explorer ↗
                  </a>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-[#FFB547]/40 bg-[#FFB547]/10 p-3 text-xs text-[#FFD085]">
              Tu sesión está activa, pero aún no se ha provisionado una wallet
              en Solana para esta cuenta.
            </div>
          )}
        </div>

        {/* USDC Balance & SPEI Off-Ramp Card */}
        <div className="surface-card flex flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-xs tracking-wider text-white/70 uppercase">
                Saldo disponible (USDC)
              </p>
              <button
                type="button"
                onClick={() => void handleRefreshAll()}
                disabled={balanceState.status === "loading"}
                className="btn-glass min-h-[44px] px-3 py-1.5 text-xs font-medium disabled:opacity-50 sm:min-h-9"
              >
                {balanceState.status === "loading" ? "Actualizando…" : "Actualizar"}
              </button>
            </div>

            <div className="mt-3">
              {balanceState.status === "loading" && !balanceState.formatted ? (
                <div
                  className="h-9 w-40 animate-pulse rounded-lg bg-white/10"
                  aria-label="Cargando saldo USDC"
                />
              ) : balanceState.status === "error" ? (
                <p className="text-sm font-medium text-[#FF8A95]" role="alert">
                  {balanceState.error}
                </p>
              ) : (
                <p className="font-mono text-3xl font-medium tracking-tight text-white">
                  {balanceState.formatted ?? "0.00"}{" "}
                  <span className="text-base font-normal text-[#55E9AB]">
                    USDC
                  </span>
                </p>
              )}
              {balanceState.source ? (
                <p className="mt-1 text-xs text-white/70">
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
              className="btn-pill-white inline-flex min-h-[44px] w-full items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold"
            >
              <span>Retirar a mi banco (SPEI · MXN)</span>
              <span aria-hidden="true">↗</span>
            </button>
          </div>
        </div>
      </section>

      {vendorAddress ? (
        <SendUsdcForm
          balance={
            balanceState.formatted
              ? balanceState.formatted.replace(/,/g, "")
              : null
          }
          ownAddress={vendorAddress}
          rpcUrl={solanaNetwork.rpcUrl}
          onSent={() => void handleRefreshAll()}
        />
      ) : null}

      <DevnetRampNotice />

      {/* Received Payments History */}
      <section className="surface-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-6">
          <div>
            <h2 className="heading-h3 text-white">
              Pagos recibidos desde Mandate
            </h2>
            <p className="text-xs text-white/70">
              Solicitudes on-chain ejecutadas hacia{" "}
              <span className="font-mono text-white">
                {vendorAddress ? shortenAddress(vendorAddress) : "tu wallet"}
              </span>
            </p>
          </div>
          {paymentsState.status === "ready" && paymentsState.payments.length > 0 ? (
            <span className="rounded-full border border-[#55E9AB]/35 bg-[#55E9AB]/12 px-3 py-1 font-mono text-xs font-medium text-[#55E9AB]">
              Total recibido: {formatUsdc(totalReceivedUsdc)}
            </span>
          ) : null}
        </div>

        <div className="p-5 sm:p-6">
          {paymentsState.status === "loading" &&
          paymentsState.payments.length === 0 ? (
            <div className="space-y-3" aria-label="Cargando pagos recibidos">
              <div className="h-16 animate-pulse rounded-xl bg-white/[0.05]" />
              <div className="h-16 animate-pulse rounded-xl bg-white/[0.05]" />
            </div>
          ) : paymentsState.status === "error" ? (
            <div
              role="alert"
              className="rounded-xl border border-[#FF5C6C]/40 bg-[#FF5C6C]/12 p-4 text-sm text-[#FF8A95]"
            >
              <p className="font-semibold text-white">
                No se pudieron cargar los pagos
              </p>
              <p className="mt-1 text-xs">{paymentsState.error}</p>
              <button
                type="button"
                onClick={() => void loadVendorPayments()}
                className="btn-glass mt-3 min-h-9 px-3.5 py-1.5 text-xs font-medium"
              >
                Reintentar consulta
              </button>
            </div>
          ) : paymentsState.payments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-8 text-center">
              <p className="text-sm font-medium text-white">
                Aún no tienes pagos ejecutados hacia esta dirección
              </p>
              <p className="mt-1 text-xs text-white/70">
                Cuando un agente de IA o el CFO liquide una factura en USDC hacia
                tu dirección Solana, aparecerá aquí con su firma on-chain.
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
                    className="flex flex-col justify-between gap-3 rounded-xl border border-white/12 bg-white/[0.03] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-white">
                          {payment.invoiceId}
                        </span>
                        <StatusBadge status={payment.status} />
                      </div>
                      <p className="text-xs text-white/70">
                        Departamento:{" "}
                        <strong className="text-white">
                          {payment.departmentName}
                        </strong>{" "}
                        · {formatTimestamp(payment.createdAt)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <p className="font-mono text-base font-semibold text-[#55E9AB]">
                        {formatUsdc(payment.amountUsdc)}
                      </p>
                      <a
                        href={explorer.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-glass inline-flex min-h-[44px] items-center justify-center px-3.5 py-2 text-xs font-medium sm:min-h-9"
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

      {rampOpen ? <RampWidget onClose={() => setRampOpen(false)} /> : null}
    </div>
  );
}

export function VendorPortal() {
  const { payments, solanaNetwork } = useTreasury();
  const executedPreview = payments.filter((p) => p.status === "Executed");

  if (!POLLAR_ENABLED) {
    return (
      <div className="space-y-6">
        <section className="surface-card relative overflow-hidden p-6 sm:p-8">
          <div
            className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-[#9945FF]/15 blur-3xl"
            aria-hidden="true"
          />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 font-mono text-xs text-white/80">
            Acceso por correo · Wallet sin frases semilla
          </span>
          <h2 className="heading-h3 mt-3 text-white">
            Recibe pagos en USDC, transfiere sin SOL y retira por SPEI
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/75">
            Como proveedor autorizado de Mandate, inicias sesión únicamente con
            tu correo electrónico. Pollar gestiona tu cuenta en Solana de forma
            transparente para que consultes cada factura liquidada, envíes USDC
            con fees patrocinados (`sendPayment`) sin necesitar SOL y conviertas
            tus USDC a pesos mexicanos (MXN) directo a tu CLABE vía SPEI.
          </p>
        </section>

        <SendUsdcForm
          balance="8.00"
          ownAddress="Ad1ok6F89pS9NofRZXqvVVDGGfRqz91eQ2eYd5BSrhwQ"
          rpcUrl={solanaNetwork.rpcUrl}
        />

        <DevnetRampNotice />

        <section className="surface-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
            <div>
              <h3 className="heading-h3 text-white">
                Pagos liquidados a proveedores ({solanaNetwork.label})
              </h3>
              <p className="mt-0.5 text-xs text-white/70">
                Facturas aprobadas y transferidas desde el vault USDC hacia proveedores autorizados.
              </p>
            </div>
            <span className="rounded-full border border-[#55E9AB]/35 bg-[#55E9AB]/12 px-3 py-1 font-mono text-xs text-[#55E9AB]">
              {executedPreview.length} liquidados
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {executedPreview.map((payment) => {
              const explorer = getPaymentExplorerUrl(
                payment,
                solanaNetwork.rpcUrl,
              );
              return (
                <article
                  key={payment.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-white/12 bg-white/[0.03] p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-white">
                        {payment.invoiceId}
                      </span>
                      <StatusBadge status={payment.status} size="sm" />
                    </div>
                    <p className="mt-1 text-sm font-medium text-white">
                      {payment.vendorName}{" "}
                      <span className="font-mono text-xs text-white/65">
                        ({payment.vendorWalletMock})
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-white/70">
                      {payment.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <span className="font-mono text-base font-semibold text-[#55E9AB]">
                      {formatUsdc(payment.amountUsdc)}
                    </span>
                    <a
                      href={explorer.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-glass inline-flex min-h-[44px] items-center justify-center px-3.5 py-2 text-xs font-medium sm:min-h-9"
                    >
                      Explorer ↗
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  return <VendorPortalActive />;
}
