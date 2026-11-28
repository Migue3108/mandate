"use client";

import { useEffect, useRef, useState } from "react";
import { useTreasury } from "@/components/TreasuryProvider";
import { ConnectPhantomCta } from "@/components/WalletButton";
import { formatUsdc } from "@/lib/mock";
import type { KillSwitchScope } from "@/lib/types";

interface PendingConfirmation {
  scope: KillSwitchScope;
  targetId?: string;
  targetName: string;
  willPause: boolean;
}

const SCOPE_LABELS: Record<KillSwitchScope, string> = {
  company: "Empresa",
  department: "Departamento",
  agent: "Agente",
};

function KillSwitchRow({
  title,
  subtitle,
  paused,
  disabled,
  disabledReason,
  isSimulatedMode,
  inheritedPauseNote,
  onRequestToggle,
}: {
  title: string;
  subtitle: string;
  paused: boolean;
  disabled: boolean;
  disabledReason?: string;
  isSimulatedMode: boolean;
  inheritedPauseNote?: string;
  onRequestToggle: (triggerEl: HTMLButtonElement) => void;
}) {
  return (
    <div
      className={`flex flex-col gap-3 rounded-xl border p-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
        paused
          ? "border-[#FF5C6C]/35 bg-[#FF5C6C]/[0.06]"
          : "border-white/10 bg-white/[0.03]"
      }`}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-medium text-white">{title}</p>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
              paused
                ? "border-[#FF5C6C]/40 bg-[#FF5C6C]/15 text-[#FF8A95]"
                : "border-[#55E9AB]/35 bg-[#55E9AB]/12 text-[#55E9AB]"
            }`}
          >
            {paused ? (
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-3 w-3"
                aria-hidden="true"
              >
                <path d="M5.5 4.5v7M10.5 4.5v7" strokeLinecap="round" />
              </svg>
            ) : (
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#55E9AB]"
                aria-hidden="true"
              />
            )}
            <span>{paused ? "Pausado" : "Activo"}</span>
          </span>
        </div>
        <p className="mt-1 text-xs text-white/70">{subtitle}</p>
        {inheritedPauseNote ? (
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#FFD085]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FFB547]" aria-hidden="true" />
            {inheritedPauseNote}
          </p>
        ) : null}
      </div>

      <div className="flex shrink-0 flex-col items-stretch gap-1 sm:items-end">
        <button
          type="button"
          disabled={disabled}
          aria-label={
            paused
              ? `Reactivar pagos autónomos para ${title}`
              : `Pausar inmediatamente pagos autónomos para ${title}`
          }
          onClick={(e) => onRequestToggle(e.currentTarget)}
          className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-[8px] border px-4 py-2 text-xs font-semibold transition-all ${
            disabled
              ? "cursor-not-allowed border-white/10 bg-white/[0.04] text-white/40 opacity-50 grayscale"
              : paused
                ? "border-[#55E9AB]/40 bg-[#55E9AB] text-[#0B0A10] hover:bg-[#55E9AB]/90"
                : "border-[#FF5C6C]/50 bg-[#FF5C6C]/20 text-[#FF8A95] hover:bg-[#FF5C6C] hover:text-[#0B0A10]"
          }`}
        >
          {paused ? (
            <>
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-3.5 w-3.5"
                aria-hidden="true"
              >
                <path
                  d="M5 3.5L12.5 8L5 12.5V3.5Z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>Reactivar</span>
            </>
          ) : (
            <>
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-3.5 w-3.5"
                aria-hidden="true"
              >
                <path d="M5.5 4v8M10.5 4v8" strokeLinecap="round" />
              </svg>
              <span>Pausar ahora</span>
            </>
          )}
          {isSimulatedMode && !disabled ? (
            <span className="rounded bg-black/25 px-1.5 py-0.5 font-mono text-[10px] font-normal">
              Simulado
            </span>
          ) : null}
        </button>

        {disabled && disabledReason ? (
          <p className="text-[11px] font-medium text-[#FFD085]">
            {disabledReason}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function KillSwitch() {
  const {
    companyState,
    isOnchain,
    isDemoMode,
    canSignOnchain,
    walletRole,
    onchainApprover,
    isSubmittingTx,
    toggleKillSwitch,
  } = useTreasury();
  const [activeScope, setActiveScope] = useState<KillSwitchScope>("company");
  const [pendingAction, setPendingAction] =
    useState<PendingConfirmation | null>(null);
  const [txFeedback, setTxFeedback] = useState<{
    type: "success" | "error";
    message: string;
    simulated?: boolean;
    signature?: string;
    explorerUrl?: string;
  } | null>(null);

  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);

  // In Demo mode (isDemoMode), allow interactive demonstration without wallet.
  // In Live on-chain mode (isOnchain), require connected external Phantom wallet matching company.approver (CFO).
  const requiresWalletForAction = isOnchain && !canSignOnchain;
  const isSimulatedMode = isDemoMode;

  function closeDialog() {
    setPendingAction(null);
    window.setTimeout(() => {
      lastTriggerRef.current?.focus();
    }, 0);
  }

  useEffect(() => {
    if (!pendingAction) return;
    const focusTimer = window.setTimeout(() => {
      cancelBtnRef.current?.focus();
    }, 10);

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isSubmittingTx) {
        e.preventDefault();
        setPendingAction(null);
        window.setTimeout(() => {
          lastTriggerRef.current?.focus();
        }, 0);
        return;
      }
      if (e.key === "Tab") {
        const focusables = [cancelBtnRef.current, confirmBtnRef.current].filter(
          (el): el is HTMLButtonElement => Boolean(el && !el.disabled),
        );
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
  }, [pendingAction, isSubmittingTx]);

  const pausedDepartmentsCount = companyState.departments.filter(
    (dept) => dept.paused,
  ).length;
  const pausedAgentsCount = companyState.agents.filter(
    (agent) => agent.paused,
  ).length;

  async function handleConfirm() {
    if (!pendingAction) return;
    setTxFeedback(null);
    const res = await toggleKillSwitch(
      pendingAction.scope,
      pendingAction.targetId,
    );
    if (!res.ok) {
      setTxFeedback({
        type: "error",
        message: res.error ?? "No se pudo actualizar el estado de pausa.",
      });
      return;
    }
    const simulated = res.signature === "SIMULATED_DEMO" || isSimulatedMode;
    setTxFeedback({
      type: "success",
      simulated,
      signature: simulated ? undefined : res.signature,
      explorerUrl: simulated ? undefined : res.explorerUrl,
      message: pendingAction.willPause
        ? `Kill Switch activado: ${pendingAction.targetName} quedó en estado Pausado.`
        : `${pendingAction.targetName} fue reactivado correctamente.`,
    });
    closeDialog();
  }

  return (
    <section
      aria-labelledby="kill-switch-heading"
      className={`surface-card relative overflow-hidden p-5 sm:p-6 ${
        companyState.paused
          ? "border-[#FF5C6C]/45 shadow-[0_0_40px_rgba(255,92,108,0.12)]"
          : ""
      }`}
    >
      <div
        className="pointer-events-none absolute -top-20 right-0 h-44 w-44 rounded-full bg-[#FF5C6C]/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#FF5C6C]/40 bg-[#FF5C6C]/15 text-[#FF8A95]">
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path
                  d="M8 2.5v5M5 4.2a5.5 5.5 0 1 0 6 0"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <h2 id="kill-switch-heading" className="heading-h3 text-white">
              Interruptor de emergencia (Kill Switch)
            </h2>
            {companyState.paused ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FF5C6C]/50 bg-[#FF5C6C]/20 px-2.5 py-0.5 text-xs font-semibold text-[#FF8A95]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF5C6C]" aria-hidden="true" />
                Pausa global activa
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-white/70 sm:text-sm">
            Congela pagos autónomos en tiempo real por empresa, departamento o agente individual en Solana.
          </p>
        </div>

        {/* Scope Tabs — >=44px touch height on mobile */}
        <div
          className="grid grid-cols-3 gap-1 rounded-[10px] border border-white/15 bg-[#0B0A10]/80 p-1 sm:w-auto"
          role="tablist"
          aria-label="Nivel de control del kill switch"
        >
          {(["company", "department", "agent"] as const).map((scope) => {
            const isSelected = activeScope === scope;
            const badgeCount =
              scope === "company"
                ? companyState.paused
                  ? 1
                  : 0
                : scope === "department"
                  ? pausedDepartmentsCount
                  : pausedAgentsCount;

            return (
              <button
                key={scope}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveScope(scope)}
                className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-[8px] px-3 py-2 text-xs font-medium transition-colors sm:min-h-10 ${
                  isSelected
                    ? "border border-white/20 bg-white/[0.12] text-white"
                    : "text-white/70 hover:text-white"
                }`}
              >
                <span>{SCOPE_LABELS[scope]}</span>
                {badgeCount > 0 ? (
                  <span className="rounded-full bg-[#FF5C6C]/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#FF8A95]">
                    {badgeCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Wallet / Demo Notice with Primary Connect Phantom CTA */}
      {!canSignOnchain ? (
        <div
          role="note"
          className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-[#FFB547]/35 bg-[#FFB547]/10 p-3.5 text-xs text-[#FFD085] sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2.5">
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="mt-0.5 h-4 w-4 shrink-0 text-[#FFB547]"
              aria-hidden="true"
            >
              <path
                d="M8 5.5v3.5M8 11.5h.01M3.2 13.5h9.6c.8 0 1.3-.85.9-1.55L8.9 3.4c-.4-.7-1.4-.7-1.8 0L2.3 11.95c-.4.7.1 1.55.9 1.55Z"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>
              {isOnchain ? (
                walletRole === "readonly" ? (
                  <>
                    Conectado en modo <strong>Solo lectura</strong>. Solo la
                    wallet del CFO (
                    <span className="font-mono">
                      {onchainApprover.slice(0, 4)}…{onchainApprover.slice(-4)}
                    </span>
                    ) puede activar el Kill Switch en vivo.
                  </>
                ) : (
                  <>
                    Conecta la wallet{" "}
                    <strong>Phantom del CFO vía Pollar SIWS</strong> para firmar
                    instrucciones de Kill Switch on-chain sin gas.
                  </>
                )
              ) : (
                <>
                  Modo Demo activo: puedes probar el Kill Switch en{" "}
                  <strong>Modo Demo (Simulado)</strong> o cambiar a{" "}
                  <strong>En vivo</strong> arriba.
                </>
              )}
            </span>
          </div>
          <ConnectPhantomCta
            label="Conectar wallet"
            onDemoAction={() =>
              setPendingAction({
                scope: "company",
                targetName: companyState.name,
                willPause: !companyState.paused,
              })
            }
          />
        </div>
      ) : null}

      {txFeedback ? (
        <div
          role={txFeedback.type === "error" ? "alert" : "status"}
          className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
            txFeedback.type === "error"
              ? "border-[#FF5C6C]/40 bg-[#FF5C6C]/15 text-[#FF8A95]"
              : "border-[#55E9AB]/35 bg-[#55E9AB]/12 text-[#55E9AB]"
          }`}
        >
          <span>{txFeedback.message}</span>
          <div className="flex items-center gap-2">
            {txFeedback.explorerUrl ? (
              <a
                href={txFeedback.explorerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-glass inline-flex min-h-7 items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white"
              >
                <span>Explorer Devnet ↗</span>
              </a>
            ) : null}
            {txFeedback.simulated ? (
              <span className="rounded-full border border-[#55E9AB]/40 bg-[#0B0A10] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#55E9AB]">
                Simulado
              </span>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="mt-4 space-y-2.5">
        {activeScope === "company" ? (
          <KillSwitchRow
            title={companyState.name}
            subtitle={
              companyState.paused
                ? "Todos los pagos de agentes están bloqueados en toda la compañía."
                : "La tesorería general permite pagos dentro de las políticas configuradas."
            }
            paused={companyState.paused}
            disabled={requiresWalletForAction || isSubmittingTx}
            disabledReason={
              requiresWalletForAction
                ? walletRole === "readonly"
                  ? "Solo lectura: requiere wallet del CFO"
                  : "Requiere conectar wallet del CFO para firmar en vivo"
                : undefined
            }
            isSimulatedMode={isSimulatedMode}
            onRequestToggle={(triggerEl) => {
              lastTriggerRef.current = triggerEl;
              setPendingAction({
                scope: "company",
                targetName: companyState.name,
                willPause: !companyState.paused,
              });
            }}
          />
        ) : null}

        {activeScope === "department"
          ? companyState.departments.map((dept) => (
              <KillSwitchRow
                key={dept.id}
                title={dept.name}
                subtitle={`Límite del periodo: ${formatUsdc(dept.limitUsdc)} · Tope diario: ${formatUsdc(dept.dailyLimitUsdc)}`}
                paused={dept.paused}
                disabled={requiresWalletForAction || isSubmittingTx}
                disabledReason={
                  requiresWalletForAction
                    ? walletRole === "readonly"
                      ? "Solo lectura: requiere wallet del CFO"
                      : "Requiere conectar wallet del CFO para firmar en vivo"
                    : undefined
                }
                isSimulatedMode={isSimulatedMode}
                inheritedPauseNote={
                  companyState.paused && !dept.paused
                    ? "Bloqueado actualmente por pausa global de empresa."
                    : undefined
                }
                onRequestToggle={(triggerEl) => {
                  lastTriggerRef.current = triggerEl;
                  setPendingAction({
                    scope: "department",
                    targetId: dept.id,
                    targetName: dept.name,
                    willPause: !dept.paused,
                  });
                }}
              />
            ))
          : null}

        {activeScope === "agent"
          ? companyState.agents.map((agent) => {
              const parentDept = companyState.departments.find(
                (dept) => dept.id === agent.departmentId,
              );
              const inheritedPauseNote =
                companyState.paused && !agent.paused
                  ? "Bloqueado por pausa global de empresa."
                  : parentDept?.paused && !agent.paused
                    ? `Bloqueado porque ${parentDept.name} está pausado.`
                    : undefined;

              return (
                <KillSwitchRow
                  key={agent.id}
                  title={agent.name}
                  subtitle={`${agent.departmentName} · Límite/tx: ${formatUsdc(agent.perTxLimitUsdc)} · Llave: ${agent.walletMock}`}
                  paused={agent.paused}
                  disabled={requiresWalletForAction || isSubmittingTx}
                  disabledReason={
                    requiresWalletForAction
                      ? walletRole === "readonly"
                        ? "Solo lectura: requiere wallet del CFO"
                        : "Requiere conectar wallet del CFO para firmar en vivo"
                      : undefined
                  }
                  isSimulatedMode={isSimulatedMode}
                  inheritedPauseNote={inheritedPauseNote}
                  onRequestToggle={(triggerEl) => {
                    lastTriggerRef.current = triggerEl;
                    setPendingAction({
                      scope: "agent",
                      targetId: agent.id,
                      targetName: agent.name,
                      willPause: !agent.paused,
                    });
                  }}
                />
              );
            })
          : null}
      </div>

      {/* Confirmation AlertDialog with Focus Trap & Escape return focus */}
      {pendingAction ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 backdrop-blur-md sm:items-center"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="kill-switch-modal-title"
          aria-describedby="kill-switch-modal-desc"
        >
          <div
            className={`w-full max-w-md rounded-2xl border bg-[#121212] p-6 shadow-2xl ${
              pendingAction.willPause
                ? "border-[#FF5C6C]/45"
                : "border-[#55E9AB]/40"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                    pendingAction.willPause
                      ? "border-[#FF5C6C]/40 bg-[#FF5C6C]/15 text-[#FF5C6C]"
                      : "border-[#55E9AB]/40 bg-[#55E9AB]/15 text-[#55E9AB]"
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
                      d="M10 3v6M6.2 5.2a7 7 0 1 0 7.6 0"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <div>
                  <p className="font-mono text-[11px] tracking-wider text-white/70 uppercase">
                    Confirmación de Seguridad CFO
                  </p>
                  <h3
                    id="kill-switch-modal-title"
                    className="text-lg font-medium tracking-[-0.02em] text-white"
                  >
                    {pendingAction.willPause
                      ? `¿Pausar ${SCOPE_LABELS[pendingAction.scope].toLowerCase()}?`
                      : `¿Reactivar ${SCOPE_LABELS[pendingAction.scope].toLowerCase()}?`}
                  </h3>
                </div>
              </div>
              {isSimulatedMode ? (
                <span className="rounded-full border border-[#55E9AB]/40 bg-[#55E9AB]/12 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#55E9AB]">
                  Simulado
                </span>
              ) : null}
            </div>

            <p
              id="kill-switch-modal-desc"
              className="mt-4 text-sm leading-relaxed text-white/75"
            >
              {pendingAction.willPause ? (
                <>
                  Vas a activar el Kill Switch sobre{" "}
                  <strong className="font-semibold text-white">
                    {pendingAction.targetName.replace(/\.$/, "")}
                  </strong>
                  . Cualquier solicitud de pago del agente será rechazada con motivo{" "}
                  <span className="rounded border border-[#FF5C6C]/35 bg-[#FF5C6C]/15 px-1.5 py-0.5 font-mono text-xs text-[#FF8A95]">
                    Paused · Política o entidad pausada
                  </span>{" "}
                  hasta que lo reactives.
                </>
              ) : (
                <>
                  Vas a restaurar la operación de{" "}
                  <strong className="font-semibold text-white">
                    {pendingAction.targetName.replace(/\.$/, "")}
                  </strong>
                  . Los agentes volverán a procesar facturas dentro de su presupuesto y lista blanca.
                </>
              )}
            </p>

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                ref={cancelBtnRef}
                type="button"
                disabled={isSubmittingTx}
                onClick={closeDialog}
                className="btn-glass min-h-[44px] px-4 py-2.5 text-sm font-medium"
              >
                Cancelar
              </button>
              <button
                ref={confirmBtnRef}
                type="button"
                disabled={requiresWalletForAction || isSubmittingTx}
                onClick={() => void handleConfirm()}
                className={`min-h-[44px] rounded-[8px] px-5 py-2.5 text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                  pendingAction.willPause
                    ? "bg-[#FF5C6C] text-[#0B0A10] hover:bg-[#FF7482]"
                    : "bg-[#55E9AB] text-[#0B0A10] hover:bg-[#6ef0b8]"
                }`}
              >
                {isSubmittingTx
                  ? "Esperando firma en Phantom…"
                  : pendingAction.willPause
                    ? isSimulatedMode
                      ? "Confirmar pausa (Simulado)"
                      : "Confirmar pausa de emergencia"
                    : isSimulatedMode
                      ? "Confirmar reactivación (Simulado)"
                      : "Confirmar reactivación"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
