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
    return (
      <div className="inline-flex flex-col gap-0.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs">
        <span className="font-semibold text-red-900">
          {hasReason ? reasonLabel : "Rechazado por política"}
        </span>
        {hasReason ? (
          <span className="font-mono text-[10px] font-medium text-red-700">
            {reason}
          </span>
        ) : null}
      </div>
    );
  }

  if (status === "PendingApproval") {
    return (
      <div className="inline-flex flex-col gap-0.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs">
        <span className="font-semibold text-amber-950">
          {hasReason ? reasonLabel : "Requiere autorización CFO"}
        </span>
        {hasReason ? (
          <span className="font-mono text-[10px] font-medium text-amber-800">
            {reason}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <span className="text-xs font-medium text-emerald-700">
      Dentro de política
    </span>
  );
}

export function PaymentsTable() {
  const { payments, solanaNetwork } = useTreasury();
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
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="payments-table-heading"
              className="text-base font-semibold text-slate-900 sm:text-lg"
            >
              Movimientos de pagos por agentes
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              <span
                className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500"
                aria-hidden="true"
              />
              Auto-refresco 5 s
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Auditoría en tiempo real de facturas procesadas, bloqueos de
            política y solicitudes en espera.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FILTER_OPTIONS.map((option) => {
            const active = filter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setFilter(option.value)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                }`}
              >
                <span>{option.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-white text-slate-700"
                  }`}
                >
                  {counts[option.value]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {filteredPayments.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
          No hay movimientos registrados para el filtro seleccionado.
        </div>
      ) : (
        <>
          {/* Vista móvil en tarjetas apiladas */}
          <div className="mt-4 space-y-3 md:hidden">
            {filteredPayments.map((payment) => {
              const explorer = getPaymentExplorerUrl(
                payment,
                solanaNetwork.rpcUrl,
              );
              return (
                <article
                  key={payment.id}
                  className={`rounded-xl border p-3.5 ${
                    payment.status === "Rejected"
                      ? "border-red-200 bg-red-50/30"
                      : payment.status === "PendingApproval"
                        ? "border-amber-200 bg-amber-50/30"
                        : "border-slate-200 bg-slate-50/70"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold tracking-wide text-slate-900">
                        {payment.invoiceId}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {formatTimestamp(payment.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={payment.status} size="sm" />
                  </div>

                  <div className="mt-3 flex items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      {payment.vendorName}
                    </p>
                    <p className="text-sm font-bold text-slate-900 whitespace-nowrap">
                      {formatUsdc(payment.amountUsdc)}
                    </p>
                  </div>

                  <div className="mt-2.5 border-t border-slate-200/80 pt-2.5">
                    <ReasonDetail
                      status={payment.status}
                      reason={payment.reason}
                    />
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-200/80 pt-2.5 text-xs">
                    <span className="font-medium text-slate-700">
                      {payment.agentName}
                    </span>
                    <a
                      href={explorer.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-950"
                    >
                      <span>Explorer</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Vista de tabla en pantallas medianas y escritorio */}
          <div className="mt-4 hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  <th className="py-3 pr-4">Factura</th>
                  <th className="px-3 py-3">Agente</th>
                  <th className="px-3 py-3">Proveedor</th>
                  <th className="px-3 py-3 text-right">Monto</th>
                  <th className="px-3 py-3">Estado</th>
                  <th className="px-3 py-3">Motivo</th>
                  <th className="py-3 pl-3 text-right">Explorer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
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
                          ? "bg-red-50/25 hover:bg-red-50/50"
                          : "hover:bg-slate-50/80"
                      }`}
                    >
                      <td className="py-3.5 pr-4 align-top">
                        <p className="font-semibold text-slate-900">
                          {payment.invoiceId}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatTimestamp(payment.createdAt)}
                        </p>
                      </td>
                      <td className="px-3 py-3.5 align-top">
                        <p className="font-medium text-slate-900">
                          {payment.agentName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {payment.departmentName}
                        </p>
                      </td>
                      <td className="px-3 py-3.5 align-top">
                        <p className="font-medium text-slate-900">
                          {payment.vendorName}
                        </p>
                        <p className="text-xs font-mono text-slate-500">
                          {payment.vendorWalletMock}
                        </p>
                      </td>
                      <td className="px-3 py-3.5 text-right align-top font-semibold text-slate-900 whitespace-nowrap">
                        {formatUsdc(payment.amountUsdc)}
                      </td>
                      <td className="px-3 py-3.5 align-top">
                        <StatusBadge status={payment.status} />
                      </td>
                      <td className="px-3 py-3.5 align-top">
                        <ReasonDetail
                          status={payment.status}
                          reason={payment.reason}
                        />
                      </td>
                      <td className="py-3.5 pl-3 text-right align-top whitespace-nowrap">
                        <a
                          href={explorer.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Abrir en Solana Explorer (${solanaNetwork.label})`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-950"
                        >
                          <span>
                            {explorer.kind === "address" ? "Cuenta" : "Tx"}
                          </span>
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
