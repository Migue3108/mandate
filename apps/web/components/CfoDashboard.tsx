"use client";

import Link from "next/link";
import { BudgetCard } from "@/components/BudgetCard";
import { KillSwitch } from "@/components/KillSwitch";
import { PaymentsTable } from "@/components/PaymentsTable";
import { useTreasury } from "@/components/TreasuryProvider";
import { formatUsdc } from "@/lib/mock";

export function CfoDashboard() {
  const { companyState, payments, pendingCount, isOnchain } = useTreasury();

  const dailySpentTotal = companyState.departments.reduce(
    (sum, dept) => sum + dept.dailySpentUsdc,
    0,
  );
  const dailyLimitTotal = companyState.departments.reduce(
    (sum, dept) => sum + dept.dailyLimitUsdc,
    0,
  );
  const rejectedCount = payments.filter(
    (payment) => payment.status === "Rejected",
  ).length;

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            {companyState.name}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Panel de control financiero
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Supervisa presupuestos por departamento, políticas de gasto y pagos
            ejecutados por agentes de IA.
          </p>
        </div>

        <Link
          href="/aprobar"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-xs transition-colors hover:bg-amber-400"
        >
          <span>Revisar aprobaciones</span>
          <span className="rounded-full bg-slate-950 px-2 py-0.5 text-xs text-white">
            {pendingCount}
          </span>
        </Link>
      </section>

      {/* Tarjetas de resumen ejecutivo */}
      <section
        aria-label="Resumen de tesorería"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        <article className="rounded-2xl bg-slate-950 p-4 text-white shadow-xs sm:p-5">
          <p className="text-xs font-medium text-slate-400">
            {isOnchain
              ? "Saldo en bóveda (USDC on-chain)"
              : "Saldo en bóveda (simulado)"}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight">
            {formatUsdc(companyState.treasuryBalanceUsdc)}
          </p>
          <p className="mt-2 text-xs text-slate-300">
            Estado:{" "}
            <span
              className={
                companyState.paused
                  ? "font-semibold text-red-400"
                  : "font-semibold text-emerald-400"
              }
            >
              {companyState.paused ? "Empresa pausada" : "Operación activa"}
            </span>
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <p className="text-xs font-medium text-slate-500">
            Consumo diario acumulado
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {formatUsdc(dailySpentTotal)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Límite diario combinado: {formatUsdc(dailyLimitTotal)}
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <p className="text-xs font-medium text-slate-500">
            Por aprobar manualmente
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-amber-700">
            {pendingCount}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Facturas sobre umbral de aprobación
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <p className="text-xs font-medium text-slate-500">
            Bloqueos por política
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-red-700">
            {rejectedCount}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Intentos detenidos automáticamente
          </p>
        </article>
      </section>

      <KillSwitch />

      <section aria-labelledby="budgets-heading" className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2
            id="budgets-heading"
            className="text-base font-semibold text-slate-900 sm:text-lg"
          >
            Presupuestos por departamento
          </h2>
          <span className="text-xs text-slate-500">
            {companyState.departments.length} áreas activas
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {companyState.departments.map((department) => (
            <BudgetCard
              key={department.id}
              department={department}
              companyPaused={companyState.paused}
            />
          ))}
        </div>
      </section>

      <PaymentsTable />
    </div>
  );
}
