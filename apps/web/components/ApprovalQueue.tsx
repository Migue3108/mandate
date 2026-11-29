"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import { useTreasury } from "@/components/TreasuryProvider";
import { VendorWalletCheck } from "@/components/VendorWalletCheck";
import { ConnectPhantomCta } from "@/components/WalletButton";
import {
  formatTimestamp,
  formatUsdc,
  getRejectReasonLabel,
  REJECT_REASON_LABELS,
} from "@/lib/mock";
import type { RejectReason } from "@/lib/types";

const REJECT_REASON_OPTIONS = Object.entries(REJECT_REASON_LABELS) as [
  RejectReason,
  string,
][];

export function ApprovalQueue() {
  const {
    payments,
    isOnchain,
    isDemoMode,
    isLoadingTreasury,
    canSignOnchain,
    connectedAddress,
    walletRole,
    onchainApprover,
    cfoAddress,
    isSubmittingTx,
    approvePayment,
    rejectPayment,
    resetMockData,
  } = useTreasury();
  const [selectedReasons, setSelectedReasons] = useState<
    Record<string, RejectReason>
  >({});
  const [activeTxId, setActiveTxId] = useState<string | null>(null);
  const [confirmDecision, setConfirmDecision] = useState<{
    action: "approve" | "reject";
    id: string;
    invoiceId: string;
    vendorName: string;
    amountUsdc: number;
    reason?: RejectReason;
  } | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "approved" | "rejected" | "error";
    invoiceId: string;
    amountUsdc: number;
    simulated?: boolean;
    signature?: string;
    explorerUrl?: string;
    message?: string;
  } | null>(null);

  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const cancelModalBtnRef = useRef<HTMLButtonElement | null>(null);
  const confirmModalBtnRef = useRef<HTMLButtonElement | null>(null);

  // In Demo mode (isDemoMode), allow interactive demonstration without wallet.
  // In Live on-chain mode (isOnchain), require connected external Phantom wallet matching company.approver (CFO).
  const requiresWalletForAction = isOnchain && !canSignOnchain;
  const isSimulatedMode = isDemoMode;

  const pendingPayments = payments.filter(
    (item) => item.status === "PendingApproval",
  );
  const resolvedPayments = payments
    .filter((item) => item.status !== "PendingApproval")
    .slice(0, 5);

  function closeConfirmDialog() {
    setConfirmDecision(null);
    window.setTimeout(() => {
      lastTriggerRef.current?.focus();
    }, 0);
  }

  useEffect(() => {
    if (!confirmDecision) return;
    const focusTimer = window.setTimeout(() => {
      if (confirmDecision.action === "reject") {
        cancelModalBtnRef.current?.focus();
      } else {
        confirmModalBtnRef.current?.focus();
      }
    }, 10);

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isSubmittingTx) {
        e.preventDefault();
        setConfirmDecision(null);
        window.setTimeout(() => {
          lastTriggerRef.current?.focus();
        }, 0);
        return;
      }
      if (e.key === "Tab") {
        const focusables = [
          cancelModalBtnRef.current,
          confirmModalBtnRef.current,
        ].filter((el): el is HTMLButtonElement => Boolean(el && !el.disabled));
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [confirmDecision, isSubmittingTx]);

  async function executeApprove(
    id: string,
    invoiceId: string,
    amountUsdc: number,
  ) {
    setActiveTxId(id);
    const res = await approvePayment(id);
    setActiveTxId(null);
    closeConfirmDialog();
    if (!res.ok) {
      setFeedback({
        type: "error",
        invoiceId,
        amountUsdc,
        message: res.error,
      });
      return;
    }
    const simulated = res.signature === "SIMULATED_DEMO" || isSimulatedMode;
    setFeedback({
      type: "approved",
      invoiceId,
      amountUsdc,
      simulated,
      signature: simulated ? undefined : res.signature,
      explorerUrl: simulated ? undefined : res.explorerUrl,
      message:
        res.signature && res.signature !== "SIMULATED_DEMO"
          ? `Transacción gasless confirmada en Solana devnet (${res.signature.slice(0, 8)}…${res.signature.slice(-6)}).`
          : "Pago liberado desde el vault USDC hacia el proveedor (Modo Demo).",
    });
  }

  async function executeReject(
    id: string,
    invoiceId: string,
    amountUsdc: number,
    fallbackReason?: RejectReason,
  ) {
    const chosenReason =
      selectedReasons[id] ??
      (fallbackReason && fallbackReason !== "None"
        ? fallbackReason
        : "RejectedByApprover");
    setActiveTxId(id);
    const res = await rejectPayment(id, chosenReason);
    setActiveTxId(null);
    closeConfirmDialog();
    if (!res.ok) {
      setFeedback({
        type: "error",
        invoiceId,
        amountUsdc,
        message: res.error,
      });
      return;
    }
    const simulated = res.signature === "SIMULATED_DEMO" || isSimulatedMode;
    setFeedback({
      type: "rejected",
      invoiceId,
      amountUsdc,
      simulated,
      signature: simulated ? undefined : res.signature,
      explorerUrl: simulated ? undefined : res.explorerUrl,
      message:
        res.signature && res.signature !== "SIMULATED_DEMO"
          ? `Rechazo gasless firmado en Solana devnet (${res.signature.slice(0, 8)}…${res.signature.slice(-6)}).`
          : `Motivo registrado: ${getRejectReasonLabel(chosenReason)} (Modo Demo).`,
    });
  }

  return (
    <div className="space-y-6">
      {/* Phantom SIWS Signature Status Bar with Primary Connect Phantom CTA */}
      <section
        aria-label="Estado de firma en Phantom"
        className={`surface-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between ${
          canSignOnchain ? "border-[#55E9AB]/35" : "border-[#FFB547]/40"
        }`}
      >
        <div className="flex items-start gap-3">
          <span
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border ${
              canSignOnchain
                ? "border-[#55E9AB]/40 bg-[#55E9AB]/15 text-[#55E9AB]"
                : "border-[#FFB547]/40 bg-[#FFB547]/15 text-[#FFB547]"
            }`}
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-5 w-5"
            >
              <path
                d="M10 2.5L4 5v4.6c0 4.1 2.55 7.85 6 8.9 3.45-1.05 6-4.8 6-8.9V5l-6-2.5Z"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {canSignOnchain ? (
                <path
                  d="M7.5 10l1.8 1.8 3.4-3.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : (
                <path d="M10 7v3.5M10 13h.01" strokeLinecap="round" />
              )}
            </svg>
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-medium text-white">
                {isSubmittingTx
                  ? "Esperando firma en Phantom (sin gas)…"
                  : canSignOnchain
                    ? "CFO conectado en vivo · Firma sin gas (Relayer paga SOL)"
                    : walletRole === "readonly"
                      ? "Wallet conectada en modo Solo lectura"
                      : "Firma del CFO requerida en Phantom"}
              </p>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                  canSignOnchain
                    ? "bg-[#55E9AB]/20 text-[#55E9AB]"
                    : "bg-[#FFB547]/20 text-[#FFD085]"
                }`}
              >
                {canSignOnchain
                  ? "ROL: CFO · EN VIVO"
                  : walletRole === "readonly"
                    ? "ROL: SOLO LECTURA"
                    : isOnchain
                      ? "EN VIVO · SIN WALLET CFO"
                      : "MODO DEMO INTERACTIVO"}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-white/70">
              {canSignOnchain && cfoAddress
                ? `CFO activo: ${cfoAddress.slice(0, 4)}…${cfoAddress.slice(-4)} · El relayer patrocina el gas en Solana devnet.`
                : walletRole === "readonly" && connectedAddress
                  ? `Conectado como ${connectedAddress.slice(0, 4)}…${connectedAddress.slice(-4)} (Solo lectura). Para aprobar o rechazar en vivo conecta el CFO (${onchainApprover.slice(0, 4)}…${onchainApprover.slice(-4)}).`
                  : isOnchain
                    ? `Conecta la wallet Phantom del CFO (${onchainApprover.slice(0, 4)}…${onchainApprover.slice(-4)}) vía Pollar para autorizar o rechazar sin necesitar SOL.`
                    : "Modo Demo activo: las acciones simulan cambios locales sin enviar transacciones on-chain."}
            </p>
          </div>
        </div>

        <div className="shrink-0">
          <ConnectPhantomCta
            label="Conectar wallet"
            onDemoAction={() => {
              const first = pendingPayments[0];
              if (first) {
                setConfirmDecision({
                  action: "approve",
                  id: first.id,
                  invoiceId: first.invoiceId,
                  vendorName: first.vendorName,
                  amountUsdc: first.amountUsdc,
                });
              }
            }}
          />
        </div>
      </section>

      {/* Action Feedback Banner */}
      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`rounded-2xl border p-4 text-sm ${
            feedback.type === "approved"
              ? "border-[#55E9AB]/45 bg-[#55E9AB]/12 text-[#55E9AB]"
              : "border-[#FF5C6C]/45 bg-[#FF5C6C]/15 text-[#FF8A95]"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-white">
                  {feedback.type === "error"
                    ? `No se pudo procesar ${feedback.invoiceId}`
                    : feedback.type === "approved"
                      ? `Factura ${feedback.invoiceId} (${formatUsdc(feedback.amountUsdc)}) aprobada`
                      : `Factura ${feedback.invoiceId} (${formatUsdc(feedback.amountUsdc)}) rechazada`}
                </p>
                {feedback.simulated ? (
                  <span className="rounded-full border border-[#55E9AB]/40 bg-[#0B0A10] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#55E9AB]">
                    Simulado
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-xs opacity-90">
                {feedback.message ??
                  (feedback.type === "error"
                    ? "Verifica tu conexión con Phantom e inténtalo de nuevo."
                    : "")}
              </p>
              {feedback.explorerUrl ? (
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <a
                    href={feedback.explorerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-glass inline-flex min-h-8 items-center gap-1.5 px-3 py-1 text-xs font-semibold text-white"
                  >
                    <span>Ver transacción en Solana Explorer (Devnet)</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                </div>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Cerrar aviso"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white"
            >
              ✕
            </button>
          </div>
        </div>
      ) : null}

      {/* Loading Skeleton */}
      {isLoadingTreasury && payments.length === 0 ? (
        <div
          className="space-y-4"
          role="status"
          aria-label="Cargando cola de aprobaciones"
        >
          {[1, 2].map((item) => (
            <div
              key={item}
              className="h-64 animate-pulse rounded-2xl border border-white/10 bg-white/[0.04]"
            />
          ))}
        </div>
      ) : pendingPayments.length === 0 ? (
        /* Empty Queue State */
        <section className="surface-card p-6 text-center sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#55E9AB]/35 bg-[#55E9AB]/12 text-[#55E9AB]">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-7 w-7"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
          <h2 className="heading-h3 mt-4 text-white">
            Cola al día: sin pagos pendientes
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-white/70">
            Todas las solicitudes escaladas por los agentes de IA fueron
            resueltas y registradas en Solana.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => {
                resetMockData();
                setFeedback(null);
              }}
              className="btn-glass min-h-[44px] px-5 py-2.5 text-sm font-medium"
            >
              {isOnchain
                ? "Refrescar datos on-chain"
                : "Restaurar facturas de prueba"}
            </button>
            <Link
              href="/"
              className="btn-pill-white inline-flex min-h-[44px] items-center justify-center px-6 py-2.5 text-sm font-semibold"
            >
              Volver al Panel CFO
            </Link>
          </div>
        </section>
      ) : (
        /* Mobile-First CFO Approval Cards */
        <section
          aria-label="Solicitudes pendientes de aprobación"
          className="space-y-4"
        >
          {pendingPayments.map((payment) => {
            const activeReason =
              selectedReasons[payment.id] ??
              (payment.reason && payment.reason !== "None"
                ? payment.reason
                : "RejectedByApprover");
            const isSigningThis = isSubmittingTx && activeTxId === payment.id;
            const isBtnDisabled = requiresWalletForAction || isSubmittingTx;

            return (
              <article
                key={payment.id}
                className="surface-card relative overflow-hidden border-white/15 p-4 sm:p-6"
              >
                <div
                  className="pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full bg-[#9945FF]/15 blur-3xl"
                  aria-hidden="true"
                />

                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs font-medium tracking-wider text-[#55E9AB] uppercase">
                      {payment.invoiceId} · {formatTimestamp(payment.createdAt)}
                    </p>
                    <h2 className="heading-h3 mt-1 text-white">
                      {payment.vendorName}
                    </h2>
                    <p className="mt-0.5 font-mono text-xs text-white/65">
                      Destino: {payment.vendorWalletMock}
                    </p>
                    {payment.vendorAddress ? (
                      <VendorWalletCheck address={payment.vendorAddress} />
                    ) : null}
                  </div>
                  <StatusBadge status={payment.status} />
                </div>

                {/* Highlighted Amount Box */}
                <div className="mt-4 flex items-baseline justify-between gap-3 rounded-xl border border-white/15 bg-[#0B0A10]/90 p-4">
                  <div>
                    <p className="font-mono text-[11px] tracking-wider text-white/70 uppercase">
                      Monto a liberar del Vault
                    </p>
                    <p className="mt-1 font-mono text-2xl font-medium tracking-tight text-white sm:text-3xl">
                      {formatUsdc(payment.amountUsdc)}
                    </p>
                  </div>
                  <span className="rounded-full border border-[#9945FF]/40 bg-[#9945FF]/15 px-2.5 py-1 font-mono text-[11px] text-[#D8B4FE]">
                    SPL · USDC
                  </span>
                </div>

                <p className="mt-3.5 text-sm leading-relaxed text-white/80">
                  {payment.description}
                </p>

                <dl className="mt-4 grid grid-cols-1 gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-3.5 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="text-white/65">Agente solicitante</dt>
                    <dd className="mt-0.5 font-medium text-white">
                      {payment.agentName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-white/65">Departamento</dt>
                    <dd className="mt-0.5 font-medium text-white">
                      {payment.departmentName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-white/65">Política activada</dt>
                    <dd className="mt-0.5 font-medium text-[#FFD085]">
                      Supera umbral automático (8 USDC)
                    </dd>
                  </div>
                </dl>

                <div className="mt-4">
                  <label
                    htmlFor={`reason-${payment.id}`}
                    className="block text-xs font-medium text-white/75"
                  >
                    Motivo on-chain en caso de rechazar
                  </label>
                  <select
                    id={`reason-${payment.id}`}
                    value={activeReason}
                    onChange={(event) =>
                      setSelectedReasons((prev) => ({
                        ...prev,
                        [payment.id]: event.target.value as RejectReason,
                      }))
                    }
                    className="mt-1.5 min-h-[44px] w-full rounded-[8px] border border-white/15 bg-[#0B0A10] px-3.5 py-2.5 text-sm text-white focus:border-[#55E9AB]"
                  >
                    {REJECT_REASON_OPTIONS.map(([reasonKey, reasonLabel]) => (
                      <option
                        key={reasonKey}
                        value={reasonKey}
                        className="bg-[#121212] text-white"
                      >
                        {reasonLabel}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Large >=48px CFO Touch Buttons with visually distinct disabled state */}
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={isBtnDisabled}
                    aria-label={`Rechazar factura ${payment.invoiceId} de ${payment.vendorName} por ${formatUsdc(payment.amountUsdc)}`}
                    onClick={(e) => {
                      lastTriggerRef.current = e.currentTarget;
                      setConfirmDecision({
                        action: "reject",
                        id: payment.id,
                        invoiceId: payment.invoiceId,
                        vendorName: payment.vendorName,
                        amountUsdc: payment.amountUsdc,
                        reason: activeReason,
                      });
                    }}
                    className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[8px] border px-4 py-3 text-sm font-semibold transition-all ${
                      isBtnDisabled
                        ? "cursor-not-allowed border-white/10 bg-white/[0.04] text-white/40 opacity-50 grayscale"
                        : "border-[#FF5C6C]/50 bg-[#FF5C6C]/18 text-[#FF8A95] hover:bg-[#FF5C6C] hover:text-[#0B0A10] active:scale-[0.99]"
                    }`}
                  >
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    >
                      <path
                        d="M4.5 4.5l7 7M11.5 4.5l-7 7"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span>{isSigningThis ? "Firmando…" : "Rechazar"}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBtnDisabled}
                    aria-label={`Aprobar factura ${payment.invoiceId} de ${payment.vendorName} por ${formatUsdc(payment.amountUsdc)}`}
                    onClick={(e) => {
                      lastTriggerRef.current = e.currentTarget;
                      setConfirmDecision({
                        action: "approve",
                        id: payment.id,
                        invoiceId: payment.invoiceId,
                        vendorName: payment.vendorName,
                        amountUsdc: payment.amountUsdc,
                      });
                    }}
                    className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[8px] border px-4 py-3 text-sm font-semibold transition-all ${
                      isBtnDisabled
                        ? "cursor-not-allowed border-white/10 bg-white/[0.04] text-white/40 opacity-50 grayscale"
                        : "border-[#55E9AB] bg-[#55E9AB] text-[#0B0A10] shadow-[0_0_24px_rgba(85,233,171,0.25)] hover:bg-[#6ef0b8] active:scale-[0.99]"
                    }`}
                  >
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    >
                      <path
                        d="M3.5 8.5L6.5 11.5L12.5 4.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span>{isSigningThis ? "Firmando…" : "Aprobar"}</span>
                  </button>
                </div>

                {/* Visible inline reason below buttons for touch devices */}
                <p className="mt-2.5 text-center text-xs text-white/70">
                  {requiresWalletForAction ? (
                    <span className="font-medium text-[#FFD085]">
                      {walletRole === "readonly"
                        ? `Modo Solo lectura: conecta la wallet del CFO (${onchainApprover.slice(0, 4)}…${onchainApprover.slice(-4)}) para habilitar Aprobar/Rechazar.`
                        : "Conecta la wallet del CFO arriba para habilitar la firma on-chain sin gas de este pago."}
                    </span>
                  ) : isSimulatedMode ? (
                    <span>
                      Modo Demo activo: al pulsar <strong>Aprobar</strong> o{" "}
                      <strong>Rechazar</strong> se abrirá la confirmación{" "}
                      <span className="font-mono text-[#55E9AB]">Simulado</span>.
                    </span>
                  ) : (
                    <span>
                      Al pulsar se solicitará confirmación antes de firmar con Phantom (el relayer paga el fee en SOL).
                    </span>
                  )}
                </p>
              </article>
            );
          })}
        </section>
      )}

      {/* Confirmation AlertDialog with Focus Trap & Escape return focus */}
      {confirmDecision ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 backdrop-blur-md sm:items-center"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="approve-modal-title"
          aria-describedby="approve-modal-desc"
        >
          <div
            className={`w-full max-w-md rounded-2xl border bg-[#121212] p-6 shadow-2xl ${
              confirmDecision.action === "approve"
                ? "border-[#55E9AB]/45"
                : "border-[#FF5C6C]/45"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] tracking-wider text-white/70 uppercase">
                  Confirmación CFO · {confirmDecision.invoiceId}
                </p>
                <h3
                  id="approve-modal-title"
                  className="mt-0.5 text-lg font-medium tracking-[-0.02em] text-white"
                >
                  {confirmDecision.action === "approve"
                    ? `¿Aprobar pago de ${formatUsdc(confirmDecision.amountUsdc)}?`
                    : `¿Rechazar factura ${confirmDecision.invoiceId}?`}
                </h3>
              </div>
              {isSimulatedMode ? (
                <span className="rounded-full border border-[#55E9AB]/40 bg-[#55E9AB]/12 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#55E9AB]">
                  Simulado
                </span>
              ) : null}
            </div>

            <p
              id="approve-modal-desc"
              className="mt-3 text-sm leading-relaxed text-white/75"
            >
              {confirmDecision.action === "approve"
                ? `Se liberarán ${formatUsdc(confirmDecision.amountUsdc)} desde el vault USDC hacia ${confirmDecision.vendorName.replace(/\.$/, "")}.`
                : `La factura de ${confirmDecision.vendorName.replace(/\.$/, "")} quedará marcada como Rechazada con motivo "${getRejectReasonLabel(confirmDecision.reason ?? "RejectedByApprover")}".`}
            </p>

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                ref={cancelModalBtnRef}
                type="button"
                disabled={isSubmittingTx}
                onClick={closeConfirmDialog}
                className="btn-glass min-h-[48px] px-4 py-2.5 text-sm font-medium"
              >
                Cancelar
              </button>
              <button
                ref={confirmModalBtnRef}
                type="button"
                disabled={requiresWalletForAction || isSubmittingTx}
                onClick={() =>
                  confirmDecision.action === "approve"
                    ? void executeApprove(
                        confirmDecision.id,
                        confirmDecision.invoiceId,
                        confirmDecision.amountUsdc,
                      )
                    : void executeReject(
                        confirmDecision.id,
                        confirmDecision.invoiceId,
                        confirmDecision.amountUsdc,
                        confirmDecision.reason,
                      )
                }
                className={`min-h-[48px] rounded-[8px] px-5 py-2.5 text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                  confirmDecision.action === "approve"
                    ? "bg-[#55E9AB] text-[#0B0A10] hover:bg-[#6ef0b8]"
                    : "bg-[#FF5C6C] text-[#0B0A10] hover:bg-[#FF7482]"
                }`}
              >
                {isSubmittingTx
                  ? "Firmando en Phantom…"
                  : confirmDecision.action === "approve"
                    ? isSimulatedMode
                      ? `Confirmar aprobación (Simulado)`
                      : `Confirmar y firmar (${formatUsdc(confirmDecision.amountUsdc)})`
                    : isSimulatedMode
                      ? "Confirmar rechazo (Simulado)"
                      : "Confirmar rechazo"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Recent Resolved History */}
      {resolvedPayments.length > 0 ? (
        <section
          aria-labelledby="recent-decisions-heading"
          className="surface-card p-4 sm:p-5"
        >
          <h3
            id="recent-decisions-heading"
            className="font-mono text-xs font-semibold tracking-wider text-white/75 uppercase"
          >
            Últimos movimientos resueltos
          </h3>
          <ul className="mt-3 divide-y divide-white/10">
            {resolvedPayments.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 py-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-white">
                    <span className="font-mono text-white/80">
                      {item.invoiceId}
                    </span>{" "}
                    · {item.vendorName}
                  </p>
                  <p className="mt-0.5 text-white/70">
                    <span className="font-mono">
                      {formatUsdc(item.amountUsdc)}
                    </span>
                    {item.status === "Rejected" &&
                    item.reason &&
                    item.reason !== "None"
                      ? ` · ${getRejectReasonLabel(item.reason)}`
                      : ""}
                  </p>
                </div>
                <StatusBadge status={item.status} size="sm" />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
