"use client";

import { useState } from "react";
import { useTreasury } from "@/components/TreasuryProvider";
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
  inheritedPauseNote,
  onRequestToggle,
}: {
  title: string;
  subtitle: string;
  paused: boolean;
  disabled: boolean;
  inheritedPauseNote?: string;
  onRequestToggle: () => void;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold text-slate-900">{title}</p>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
              paused
                ? "bg-red-100 text-red-700"
                : "bg-emerald-100 text-emerald-700"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                paused ? "bg-red-600" : "bg-emerald-600"
              }`}
              aria-hidden="true"
            />
            {paused ? "Pausado" : "Activo"}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-600">{subtitle}</p>
        {inheritedPauseNote ? (
          <p className="mt-1 text-xs font-medium text-amber-700">
            {inheritedPauseNote}
          </p>
        ) : null}
      </div>

      <button
        type="button"
        disabled={disabled}
        title={
          disabled
            ? "Conecta Phantom vía Pollar para usar el interruptor de emergencia"
            : undefined
        }
        onClick={onRequestToggle}
        className={`min-h-10 shrink-0 rounded-xl px-4 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          paused
            ? "bg-emerald-600 text-white hover:bg-emerald-700"
            : "bg-red-600 text-white hover:bg-red-700"
        }`}
      >
        {paused ? "Reactivar" : "Pausar ahora"}
      </button>
    </div>
  );
}

export function KillSwitch() {
  const {
    companyState,
    canSignOnchain,
    isSubmittingTx,
    toggleKillSwitch,
  } = useTreasury();
  const [activeScope, setActiveScope] = useState<KillSwitchScope>("company");
  const [pendingAction, setPendingAction] =
    useState<PendingConfirmation | null>(null);
  const [txError, setTxError] = useState<string | null>(null);

  const pausedDepartmentsCount = companyState.departments.filter(
    (dept) => dept.paused,
  ).length;
  const pausedAgentsCount = companyState.agents.filter(
    (agent) => agent.paused,
  ).length;

  async function handleConfirm() {
    if (!pendingAction) return;
    setTxError(null);
    const res = await toggleKillSwitch(
      pendingAction.scope,
      pendingAction.targetId,
    );
    if (!res.ok) {
      setTxError(res.error ?? "No se pudo actualizar el estado de pausa.");
      return;
    }
    setPendingAction(null);
  }

  return (
    <section
      aria-labelledby="kill-switch-heading"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2
              id="kill-switch-heading"
              className="text-base font-semibold text-slate-900 sm:text-lg"
            >
              Interruptor de emergencia (Kill Switch)
            </h2>
            {companyState.paused ? (
              <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                Pausa global activa
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Detén pagos autónomos por empresa, departamento o agente individual.
          </p>
        </div>

        <div
          className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 sm:w-auto"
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
                className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  isSelected
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <span>{SCOPE_LABELS[scope]}</span>
                {badgeCount > 0 ? (
                  <span className="rounded-full bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-700">
                    {badgeCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {!canSignOnchain ? (
        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
          Conecta Phantom vía Pollar para pausar o reactivar la empresa,
          departamentos o agentes.
        </p>
      ) : null}

      {txError ? (
        <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
          {txError}
        </p>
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
            disabled={!canSignOnchain || isSubmittingTx}
            onRequestToggle={() =>
              setPendingAction({
                scope: "company",
                targetName: companyState.name,
                willPause: !companyState.paused,
              })
            }
          />
        ) : null}

        {activeScope === "department"
          ? companyState.departments.map((dept) => (
              <KillSwitchRow
                key={dept.id}
                title={dept.name}
                subtitle={`Límite del periodo: ${formatUsdc(dept.limitUsdc)} · Tope diario: ${formatUsdc(dept.dailyLimitUsdc)}`}
                paused={dept.paused}
                disabled={!canSignOnchain || isSubmittingTx}
                inheritedPauseNote={
                  companyState.paused && !dept.paused
                    ? "Bloqueado actualmente por pausa global de empresa."
                    : undefined
                }
                onRequestToggle={() =>
                  setPendingAction({
                    scope: "department",
                    targetId: dept.id,
                    targetName: dept.name,
                    willPause: !dept.paused,
                  })
                }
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
                  subtitle={`${agent.departmentName} · Límite/tx: ${formatUsdc(agent.perTxLimitUsdc)} · Wallet: ${agent.walletMock}`}
                  paused={agent.paused}
                  disabled={!canSignOnchain || isSubmittingTx}
                  inheritedPauseNote={inheritedPauseNote}
                  onRequestToggle={() =>
                    setPendingAction({
                      scope: "agent",
                      targetId: agent.id,
                      targetName: agent.name,
                      willPause: !agent.paused,
                    })
                  }
                />
              );
            })
          : null}
      </div>

      {pendingAction ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="kill-switch-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <h3
              id="kill-switch-modal-title"
              className="text-base font-bold text-slate-900"
            >
              {pendingAction.willPause
                ? `¿Confirmar pausa de ${SCOPE_LABELS[pendingAction.scope].toLowerCase()}?`
                : `¿Confirmar reactivación de ${SCOPE_LABELS[pendingAction.scope].toLowerCase()}?`}
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              {pendingAction.willPause ? (
                <>
                  Vas a pausar a{" "}
                  <strong className="text-slate-900">
                    {pendingAction.targetName}
                  </strong>
                  . Cualquier intento de pago nuevo será rechazado con motivo{" "}
                  <span className="font-medium text-red-700">
                    Política o entidad pausada
                  </span>{" "}
                  hasta que lo reactives.
                </>
              ) : (
                <>
                  Vas a reactivar a{" "}
                  <strong className="text-slate-900">
                    {pendingAction.targetName}
                  </strong>
                  . Podrá volver a ejecutar pagos sujetos a sus límites y lista
                  blanca de proveedores.
                </>
              )}
            </p>

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={isSubmittingTx}
                onClick={() => setPendingAction(null)}
                className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!canSignOnchain || isSubmittingTx}
                onClick={() => void handleConfirm()}
                className={`min-h-11 rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${
                  pendingAction.willPause
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                {isSubmittingTx
                  ? "Firmando…"
                  : pendingAction.willPause
                    ? "Confirmar pausa"
                    : "Confirmar reactivación"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
