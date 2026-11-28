"use client";

import { useMemo, useState } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import { useTreasury } from "@/components/TreasuryProvider";
import {
  formatTimestamp,
  formatUsdc,
  getRejectReasonLabel,
} from "@/lib/mock";
import { getPaymentExplorerUrl } from "@/lib/solana";
import type { PaymentStatus, RejectReason } from "@/lib/types";

type StatusFilter = "All" | PaymentStatus;

const FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "All", label: "Todos" },
  { value: "PendingApproval", label: "Pendientes" },
  { value: "Executed", label: "Ejecutados" },
  { value: "Rejected", label: "Rechazados" },
];

function ReasonDetail({
  status,
  reason,
}: {
  status: PaymentStatus;
  reason?: RejectReason;
}) {
  const hasReason = Boolean(reason && reason !== "None");
  const reasonLabel = getRejectReasonLabel(reason);

  if (status === "Rejected") {
    const isPausedReason = reason === "Paused";
    return (
      <span
        className={`inline-flex rounded-[8px] border px-2.5 py-1 text-xs font-medium ${
          isPausedReason
            ? "border-[#9945FF]/40 bg-[#9945FF]/15 text-[#D8B4FE]"
            : "border-[#FF5C6C]/35 bg-[#FF5C6C]/12 text-[#FF8A95]"
        }`}
      >
        {hasReason ? reasonLabel : "Fuera de política"}
      </span>
    );
  }

  if (status === "PendingApproval") {
    return (
      <span className="inline-flex rounded-[8px] border border-[#FFB547]/35 bg-[#FFB547]/12 px-2.5 py-1 text-xs font-medium text-[#FFD085]">
        Requiere firma del CFO
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#55E9AB]">
      <span className="h-1.5 w-1.5 rounded-full bg-[#55E9AB]" aria-hidden="true" />
      <span>Autorizado</span>
    </span>
  );
}

export function PaymentsTable() {
  const {
    payments,
    solanaNetwork,
    isLoadingTreasury,
    refreshTreasury,
    resetMockData,
    isOnchain,
  } = useTreasury();
  const [filter, setFilter] = useState<StatusFilter>("All");

  const counts = useMemo(
    () => ({
      All: payments.length,
      PendingApproval: payments.filter((p) => p.status === "PendingApproval")
        .length,
      Executed: payments.filter((p) => p.status === "Executed").length,
      Rejected: payments.filter((p) => p.status === "Rejected").length,
    }),
    [payments],
  );

  const filteredPayments = useMemo(
    () =>
      filter === "All"
        ? payments
        : payments.filter((payment) => payment.status === filter),
    [filter, payments],
  );

  return (
    <section
      aria-labelledby="payments-table-heading"
      className="surface-card overflow-hidden p-4 sm:p-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 id="payments-table-heading" className="heading-h3 text-white">
            Pagos
          </h2>
          <p className="mt-0.5 text-xs text-white/70">
            Historial de facturas procesadas, retenidas y bloqueadas.
          </p>
        </div>

        <div
          className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap"
          role="group"
          aria-label="Filtrar pagos por estado"
        >
          {FILTER_OPTIONS.map((option) => {
            const active = filter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(option.value)}
                className={`inline-flex min-h-[44px] items-center justify-between gap-1.5 rounded-[8px] border px-3 py-2 text-xs font-medium transition-all sm:min-h-9 sm:justify-center sm:py-1.5 ${
                  active
                    ? "border-[#55E9AB]/50 bg-white/[0.12] text-white shadow-[0_0_16px_rgba(85,233,171,0.18)]"
                    : "border-white/15 bg-white/[0.04] text-white/75 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                }`}
              >
                <span>{option.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                    active
                      ? "bg-[#55E9AB] font-bold text-[#0B0A10]"
                      : "bg-white/10 text-white/80"
                  }`}
                >
                  {counts[option.value]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Skeleton loading state */}
      {isLoadingTreasury && payments.length === 0 ? (
        <div
          className="mt-5 space-y-3"
          role="status"
          aria-label="Cargando pagos"
        >
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-20 animate-pulse rounded-xl border border-white/10 bg-white/[0.04]"
            />
          ))}
        </div>
      ) : filteredPayments.length === 0 ? (
        /* Empty state */
        <div className="mt-5 rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-6 text-center">
          <p className="text-sm font-medium text-white">
            Sin pagos en este filtro
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {filter !== "All" ? (
              <button
                type="button"
                onClick={() => setFilter("All")}
                className="btn-glass min-h-9 px-3.5 py-1.5 text-xs font-medium"
              >
                Ver todos ({counts.All})
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => (isOnchain ? void refreshTreasury() : resetMockData())}
              className="btn-glass min-h-9 px-3.5 py-1.5 text-xs font-medium"
            >
              {isOnchain ? "Actualizar" : "Reiniciar demo"}
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Mobile & Tablet Stacked Cards (< 768px) — zero horizontal scroll */}
          <div className="mt-4 space-y-3 md:hidden">
            {filteredPayments.map((payment) => {
              const explorer = getPaymentExplorerUrl(
                payment,
                solanaNetwork.rpcUrl,
              );
              return (
                <article
                  key={payment.id}
                  className={`rounded-xl border p-4 ${
                    payment.status === "Rejected"
                      ? "border-[#FF5C6C]/30 bg-[#FF5C6C]/[0.04]"
                      : payment.status === "PendingApproval"
                        ? "border-[#FFB547]/35 bg-[#FFB547]/[0.05]"
                        : "border-white/12 bg-white/[0.03]"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs font-semibold text-white">
                        {payment.invoiceId}
                      </p>
                      <p className="text-[11px] text-white/70">
                        {formatTimestamp(payment.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={payment.status} size="sm" />
                  </div>

                  <div className="mt-2.5 flex items-baseline justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">
                        {payment.vendorName}
                      </p>
                      <p className="truncate text-xs text-white/70">
                        {payment.agentName} · {payment.departmentName}
                      </p>
                    </div>
                    <p className="shrink-0 font-mono text-base font-semibold text-white">
                      {formatUsdc(payment.amountUsdc)}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-xs">
                    <ReasonDetail
                      status={payment.status}
                      reason={payment.reason}
                    />
                    <a
                      href={explorer.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Ver recibo de ${payment.invoiceId}`}
                      className="btn-glass inline-flex min-h-[44px] shrink-0 items-center gap-1 px-3 py-2 text-xs font-medium"
                    >
                      <span>Recibo</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop Table (>= 768px) */}
          <div className="mt-4 hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-white/12 font-mono text-[11px] font-medium tracking-wider text-white/70 uppercase">
                  <th scope="col" className="py-3 pr-4">
                    Factura
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Área / Agente
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Proveedor
                  </th>
                  <th scope="col" className="px-3 py-3 text-right">
                    Monto
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Estado
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Motivo
                  </th>
                  <th scope="col" className="py-3 pl-3 text-right">
                    Recibo
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filteredPayments.map((payment) => {
                  const explorer = getPaymentExplorerUrl(
                    payment,
                    solanaNetwork.rpcUrl,
                  );
                  return (
                    <tr
                      key={payment.id}
                      className={`transition-colors ${
                        payment.status === "Rejected"
                          ? "bg-[#FF5C6C]/[0.03] hover:bg-[#FF5C6C]/[0.07]"
                          : payment.status === "PendingApproval"
                            ? "bg-[#FFB547]/[0.03] hover:bg-[#FFB547]/[0.07]"
                            : "hover:bg-white/[0.04]"
                      }`}
                    >
                      <td className="py-3 pr-4 align-middle">
                        <p className="font-mono text-xs font-semibold text-white">
                          {payment.invoiceId}
                        </p>
                        <p className="text-xs text-white/65">
                          {formatTimestamp(payment.createdAt)}
                        </p>
                      </td>
                      <td className="px-3 py-3 align-middle">
                        <p className="font-medium text-white">
                          {payment.departmentName}
                        </p>
                        <p className="text-xs text-white/70">
                          {payment.agentName}
                        </p>
                      </td>
                      <td className="px-3 py-3 align-middle">
                        <p className="font-medium text-white">
                          {payment.vendorName}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-right align-middle font-mono font-semibold text-white whitespace-nowrap">
                        {formatUsdc(payment.amountUsdc)}
                      </td>
                      <td className="px-3 py-3 align-middle">
                        <StatusBadge status={payment.status} />
                      </td>
                      <td className="px-3 py-3 align-middle">
                        <ReasonDetail
                          status={payment.status}
                          reason={payment.reason}
                        />
                      </td>
                      <td className="py-3 pl-3 text-right align-middle whitespace-nowrap">
                        <a
                          href={explorer.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Ver recibo de ${payment.invoiceId}`}
                          className="btn-glass inline-flex min-h-8 items-center gap-1 px-2.5 py-1 text-xs font-medium"
                        >
                          <span>Ver</span>
                          <span aria-hidden="true">↗</span>
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
