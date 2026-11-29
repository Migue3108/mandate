"use client";

import Link from "next/link";
import { BudgetCard } from "@/components/BudgetCard";
import { KillSwitch } from "@/components/KillSwitch";
import { PaymentsTable } from "@/components/PaymentsTable";
import { StatusBadge } from "@/components/StatusBadge";
import { useTreasury } from "@/components/TreasuryProvider";
import { formatTimestamp, formatUsdc } from "@/lib/mock";

export function CfoDashboard() {
  const {
    companyState,
    payments,
    pendingCount,
    isLoadingTreasury,
  } = useTreasury();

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
  const executedCount = payments.filter(
    (payment) => payment.status === "Executed",
  ).length;
  const pendingPayments = payments.filter(
    (payment) => payment.status === "PendingApproval",
  );

  return (
    <div className="space-y-6 overflow-x-clip">
      {/* Compact Hero: Title + 1 Line (<=90 chars) + Primary CTA */}
      <section className="surface-card relative overflow-hidden p-5 sm:p-6">
        <div
          className="pointer-events-none absolute -top-24 -left-20 h-64 w-64 rounded-full bg-[#9945FF]/20 blur-[90px]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -right-20 -bottom-24 h-64 w-64 rounded-full bg-[#55E9AB]/15 blur-[90px]"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#55E9AB]" aria-hidden="true" />
              <span className="font-mono text-xs font-medium text-[#55E9AB]">
                {companyState.name}
              </span>
            </div>
            <h1 className="heading-h2 text-white">
              Tesorería corporativa
            </h1>
            <p className="text-sm text-white/75">
              Control de presupuestos y pagos de agentes con límites automáticos.
            </p>
          </div>

          <Link
            href="/aprobar"
            className="btn-pill-white inline-flex min-h-[44px] shrink-0 items-center justify-center gap-3 py-2 pr-2 pl-5 text-sm font-semibold"
          >
            <span>Aprobar pagos</span>
            <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-[#0B0A10] px-2 font-mono text-xs font-bold text-[#55E9AB]">
              {pendingCount}
            </span>
          </Link>
        </div>
      </section>

      {/* 1. Executive KPI Grid (Vault, Gastado hoy, Pendientes, Bloqueados) */}
      <section
        aria-label="Indicadores clave de tesorería"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4"
      >
        {/* Vault Balance Card */}
        <article className="surface-card relative overflow-hidden border-[#55E9AB]/30 p-4 sm:p-5">
          <p className="font-mono text-xs tracking-wider text-white/70 uppercase">
            Vault
          </p>
          {isLoadingTreasury && payments.length === 0 ? (
            <div className="mt-2 h-8 w-32 animate-pulse rounded-lg bg-white/10" />
          ) : (
            <p className="mt-1.5 font-mono text-xl font-semibold tracking-tight text-white sm:text-3xl">
              {formatUsdc(companyState.treasuryBalanceUsdc)}
            </p>
          )}
          <div className="mt-2 flex items-center gap-1.5 text-xs">
            <span
              className={`h-2 w-2 rounded-full ${
                companyState.paused ? "bg-[#FF5C6C]" : "bg-[#55E9AB]"
              }`}
              aria-hidden="true"
            />
            <span
              className={
                companyState.paused
                  ? "font-medium text-[#FF8A95]"
                  : "font-medium text-[#55E9AB]"
              }
            >
              {companyState.paused ? "Pausado" : "Activo"}
            </span>
          </div>
        </article>

        {/* Daily Spend Card */}
        <article className="surface-card p-4 sm:p-5">
          <p className="font-mono text-xs tracking-wider text-white/70 uppercase">
            Gastado hoy
          </p>
          <p className="mt-1.5 font-mono text-xl font-semibold tracking-tight text-white sm:text-3xl">
            {formatUsdc(dailySpentTotal)}
          </p>
          <p className="mt-2 text-xs text-white/70">
            Límite: <span className="font-mono text-white">{formatUsdc(dailyLimitTotal)}</span>
          </p>
        </article>

        {/* Pending CFO Approvals Card */}
        <article className="surface-card border-[#FFB547]/25 p-4 sm:p-5">
          <p className="font-mono text-xs tracking-wider text-white/70 uppercase">
            Pendientes
          </p>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <p className="font-mono text-xl font-semibold tracking-tight text-[#FFD085] sm:text-3xl">
              {pendingCount}
            </p>
            <span className="font-mono text-xs text-[#55E9AB]">
              {executedCount} pagados
            </span>
          </div>
          <p className="mt-2 text-xs text-white/70">
            Requieren firma del CFO
          </p>
        </article>

        {/* Blocked by Policy Card */}
        <article className="surface-card border-[#FF5C6C]/25 p-4 sm:p-5">
          <p className="font-mono text-xs tracking-wider text-white/70 uppercase">
            Bloqueados
          </p>
          <p className="mt-1.5 font-mono text-xl font-semibold tracking-tight text-[#FF8A95] sm:text-3xl">
            {rejectedCount}
          </p>
          <p className="mt-2 text-xs text-white/70">
            Fuera de política
          </p>
        </article>
      </section>

      {/* 2. Pendientes de aprobar */}
      <section
        aria-labelledby="pending-approvals-heading"
        className="surface-card border-[#FFB547]/30 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="pending-approvals-heading" className="heading-h3 text-white">
              Pendientes de aprobar
            </h2>
            <p className="mt-0.5 text-xs text-white/70">
              Facturas que superan el límite automático de 8.00 USDC.
            </p>
          </div>
          <Link
            href="/aprobar"
            className="btn-glass inline-flex min-h-[44px] items-center justify-center px-4 py-2 text-xs font-medium"
          >
            Ir a Aprobar ({pendingCount}) →
          </Link>
        </div>

        {pendingPayments.length === 0 ? (
          <p className="mt-4 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs text-white/70">
            Sin pagos pendientes de firma.
          </p>
        ) : (
          <div className="mt-4 space-y-2.5">
            {pendingPayments.map((payment) => (
              <div
                key={payment.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#FFB547]/30 bg-[#FFB547]/[0.05] p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-white">
                      {payment.invoiceId}
                    </span>
                    <StatusBadge status={payment.status} size="sm" />
                    <span className="text-xs text-white/65">
                      {formatTimestamp(payment.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-sm font-medium text-white">
                    {payment.vendorName}{" "}
                    <span className="text-xs font-normal text-white/70">
                      · {payment.departmentName}
                    </span>
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <span className="font-mono text-base font-semibold text-[#FFD085]">
                    {formatUsdc(payment.amountUsdc)}
                  </span>
                  <Link
                    href="/aprobar"
                    className="btn-pill-white inline-flex min-h-[44px] items-center justify-center px-4 py-2 text-xs font-semibold"
                  >
                    Revisar y firmar
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Presupuestos */}
      <section aria-labelledby="budgets-heading" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 id="budgets-heading" className="heading-h3 text-white">
              Presupuestos
            </h2>
            <p className="mt-0.5 text-xs text-white/70">
              Cupo disponible y gasto diario por área.
            </p>
          </div>
          <span className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 font-mono text-xs text-white/80">
            {companyState.departments.length} áreas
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

      {/* 4. Pagos */}
      <PaymentsTable />

      {/* Control de pausa (Kill Switch) */}
      <KillSwitch />
    </div>
  );
}
