"use client";

import Link from "next/link";
import { useState } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import { useTreasury } from "@/components/TreasuryProvider";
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
  const { payments, approvePayment, rejectPayment, resetMockData } =
    useTreasury();
  const [selectedReasons, setSelectedReasons] = useState<
    Record<string, RejectReason>
  >({});
  const [feedback, setFeedback] = useState<{
    type: "approved" | "rejected";
    invoiceId: string;
    amountUsdc: number;
  } | null>(null);

  const pendingPayments = payments.filter(
    (item) => item.status === "PendingApproval",
  );
  const resolvedPayments = payments
    .filter((item) => item.status !== "PendingApproval")
    .slice(0, 4);

  function handleApprove(id: string, invoiceId: string, amountUsdc: number) {
    approvePayment(id);
    setFeedback({ type: "approved", invoiceId, amountUsdc });
  }

  function handleReject(
    id: string,
    invoiceId: string,
    amountUsdc: number,
    fallbackReason?: RejectReason,
  ) {
    const chosenReason = selectedReasons[id] ?? fallbackReason ?? "OverPerTxLimit";
    rejectPayment(id, chosenReason);
    setFeedback({ type: "rejected", invoiceId, amountUsdc });
  }

  return (
    <div className="space-y-6">
      {feedback ? (
        <div
          role="status"
          className={`rounded-2xl border p-4 text-sm font-medium ${
            feedback.type === "approved"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-900"
          }`}
        >
          {feedback.type === "approved"
            ? `Factura ${feedback.invoiceId} (${formatUsdc(feedback.amountUsdc)}) aprobada y marcada como Ejecutada.`
            : `Factura ${feedback.invoiceId} (${formatUsdc(feedback.amountUsdc)}) rechazada en simulación.`}
        </div>
      ) : null}

      {pendingPayments.length === 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-6 w-6"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            Sin pagos pendientes por aprobar
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Todas las solicitudes escaladas por los agentes ya fueron resueltas.
          </p>
          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => {
                resetMockData();
                setFeedback(null);
              }}
              className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Restaurar facturas de prueba
            </button>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Volver al panel CFO
            </Link>
          </div>
        </section>
      ) : (
        <section aria-label="Solicitudes pendientes de aprobación" className="space-y-4">
          {pendingPayments.map((payment) => {
            const activeReason =
              selectedReasons[payment.id] ?? payment.reason ?? "OverPerTxLimit";

            return (
              <article
                key={payment.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                      {payment.invoiceId} · {formatTimestamp(payment.createdAt)}
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-slate-900">
                      {payment.vendorName}
                    </h2>
                    <p className="text-xs font-mono text-slate-500">
                      {payment.vendorWalletMock}
                    </p>
                  </div>
                  <StatusBadge status={payment.status} />
                </div>

                <div className="mt-4 rounded-xl bg-slate-950 p-3.5 text-white">
                  <p className="text-xs text-slate-400">Monto solicitado</p>
                  <p className="mt-0.5 text-2xl font-bold tracking-tight">
                    {formatUsdc(payment.amountUsdc)}
                  </p>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-700">
                  {payment.description}
                </p>

                <dl className="mt-4 grid grid-cols-1 gap-2 rounded-xl bg-slate-50 p-3 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="text-slate-500">Agente</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">
                      {payment.agentName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Departamento</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">
                      {payment.departmentName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Motivo de revisión</dt>
                    <dd className="mt-0.5 font-semibold text-amber-800">
                      {getRejectReasonLabel(payment.reason)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4">
                  <label
                    htmlFor={`reason-${payment.id}`}
                    className="block text-xs font-medium text-slate-600"
                  >
                    Motivo en caso de rechazar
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
                    className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  >
                    {REJECT_REASON_OPTIONS.map(([reasonKey, reasonLabel]) => (
                      <option key={reasonKey} value={reasonKey}>
                        {reasonLabel}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      handleReject(
                        payment.id,
                        payment.invoiceId,
                        payment.amountUsdc,
                        payment.reason,
                      )
                    }
                    className="min-h-12 rounded-xl border border-red-200 bg-red-600 px-4 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-red-700 active:scale-[0.99]"
                  >
                    Rechazar
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleApprove(
                        payment.id,
                        payment.invoiceId,
                        payment.amountUsdc,
                      )
                    }
                    className="min-h-12 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-emerald-700 active:scale-[0.99]"
                  >
                    Aprobar
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {resolvedPayments.length > 0 ? (
        <section
          aria-labelledby="recent-decisions-heading"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
        >
          <h3
            id="recent-decisions-heading"
            className="text-sm font-semibold text-slate-900"
          >
            Últimos movimientos resueltos
          </h3>
          <ul className="mt-3 divide-y divide-slate-100">
            {resolvedPayments.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900">
                    {item.invoiceId} · {item.vendorName}
                  </p>
                  <p className="text-slate-500">
                    {formatUsdc(item.amountUsdc)}
                    {item.reason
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
