"use client";

import Link from "next/link";
import { BudgetCard } from "@/components/BudgetCard";
import { KillSwitch } from "@/components/KillSwitch";
import { PaymentsTable } from "@/components/PaymentsTable";
import { useTreasury } from "@/components/TreasuryProvider";
import { formatUsdc } from "@/lib/mock";

export function CfoDashboard() {
  const {
    companyState,
    payments,
    pendingCount,
    isOnchain,
    isLoadingTreasury,
    solanaNetwork,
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

  return (
    <div className="space-y-8 overflow-x-clip">
      {/* Hero Banner — Solana.com Dark Editorial Language */}
      <section className="surface-card relative overflow-hidden p-6 sm:p-8 lg:p-10">
        <div
          className="pointer-events-none absolute -top-24 -left-20 h-72 w-72 rounded-full bg-[#9945FF]/20 blur-[100px]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -right-20 -bottom-24 h-72 w-72 rounded-full bg-[#55E9AB]/15 blur-[100px]"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#55E9AB]/35 bg-[#55E9AB]/10 px-3 py-1 font-mono text-xs font-medium text-[#55E9AB]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#55E9AB]" aria-hidden="true" />
                {companyState.name}
              </span>
              <span className="rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 font-mono text-xs text-white/75">
                Vault Anchor PDA · Sin custodia en el agente
              </span>
            </div>

            <h1 className="heading-h1 text-white">
              Tesorería autónoma con{" "}
              <span className="bg-gradient-to-r from-[#55E9AB] via-white to-[#9945FF] bg-clip-text text-transparent">
                reglas on-chain.
              </span>
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base">
              Los agentes de IA solicitan pagos con su llave registrada; nunca
              custodian USDC. El contrato en {solanaNetwork.label} valida
              presupuestos, límites por transacción y listas blancas antes de
              liberar fondos.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/aprobar"
              className="btn-pill-white inline-flex min-h-[44px] items-center justify-center gap-3 py-2 pr-2 pl-5 text-sm font-semibold"
            >
              <span>Aprobar pagos CFO</span>
              <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-full bg-[#0B0A10] px-2 font-mono text-xs font-bold text-[#55E9AB]">
                {pendingCount}
              </span>
            </Link>

            <Link
              href="/como-funciona"
              className="btn-glass inline-flex min-h-[44px] items-center justify-center px-4 py-2 text-sm font-medium"
            >
              Arquitectura
            </Link>
          </div>
        </div>
      </section>

      {/* Executive KPI Grid */}
      <section
        aria-label="Indicadores clave de tesorería"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {/* Vault Balance Card */}
        <article className="surface-card relative overflow-hidden border-[#55E9AB]/30 p-5">
          <div
            className="pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full bg-[#55E9AB]/15 blur-2xl"
            aria-hidden="true"
          />
          <p className="font-mono text-xs tracking-wider text-white/70 uppercase">
            {isOnchain ? "Vault USDC (On-Chain)" : "Vault USDC (Demo)"}
          </p>
          {isLoadingTreasury && payments.length === 0 ? (
            <div className="mt-3 h-8 w-40 animate-pulse rounded-lg bg-white/10" />
          ) : (
            <p className="mt-2 font-mono text-2xl font-medium tracking-tight text-white sm:text-3xl">
              {formatUsdc(companyState.treasuryBalanceUsdc)}
            </p>
          )}
          <div className="mt-3 flex items-center gap-2 text-xs">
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
              {companyState.paused ? "Empresa pausada" : "Operación activa"}
            </span>
          </div>
        </article>

        {/* Daily Spend Card */}
        <article className="surface-card p-5">
          <p className="font-mono text-xs tracking-wider text-white/70 uppercase">
            Consumo diario acumulado
          </p>
          <p className="mt-2 font-mono text-2xl font-medium tracking-tight text-white sm:text-3xl">
            {formatUsdc(dailySpentTotal)}
          </p>
          <p className="mt-3 text-xs text-white/70">
            Límite diario combinado:{" "}
            <span className="font-mono text-white">
              {formatUsdc(dailyLimitTotal)}
            </span>
          </p>
        </article>

        {/* Pending CFO Approvals Card */}
        <article className="surface-card border-[#FFB547]/25 p-5">
          <p className="font-mono text-xs tracking-wider text-white/70 uppercase">
            Retenidos para el CFO
          </p>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <p className="font-mono text-2xl font-medium tracking-tight text-[#FFD085] sm:text-3xl">
              {pendingCount}
            </p>
            <span className="font-mono text-xs text-[#55E9AB]">
              {executedCount} ejecutados
            </span>
          </div>
          <p className="mt-3 text-xs text-white/70">
            Superan umbral automático · Firma Phantom
          </p>
        </article>

        {/* Blocked by Policy Card */}
        <article className="surface-card border-[#FF5C6C]/25 p-5">
          <p className="font-mono text-xs tracking-wider text-white/70 uppercase">
            Bloqueos por política
          </p>
          <p className="mt-2 font-mono text-2xl font-medium tracking-tight text-[#FF8A95] sm:text-3xl">
            {rejectedCount}
          </p>
          <p className="mt-3 text-xs text-white/70">
            Ataques o excesos detenidos on-chain
          </p>
        </article>
      </section>

      {/* Emergency Kill Switch */}
      <KillSwitch />

      {/* Department Budgets */}
      <section aria-labelledby="budgets-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 id="budgets-heading" className="heading-h3 text-white">
              Presupuestos por departamento
            </h2>
            <p className="mt-0.5 text-xs text-white/70 sm:text-sm">
              Límites periódicos y topes diarios controlados por cuentas PDA en Solana.
            </p>
          </div>
          <span className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 font-mono text-xs text-white/80">
            {companyState.departments.length} áreas configuradas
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

      {/* Payments Table */}
      <PaymentsTable />
    </div>
  );
}
