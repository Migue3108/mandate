"use client";

import { usePollar } from "@pollar/react";
import { useId, useState, type FormEvent } from "react";
import { getExplorerClusterQuery } from "@/lib/solana";
import { validateSendForm, type SendFormErrors } from "@/lib/send-form";

const DEFAULT_DEVNET_USDC_MINT = "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU";

type SendState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; hash: string; pending: boolean }
  | { status: "error"; message: string };

interface SendUsdcFormProps {
  /** Spendable USDC as a decimal string, or null while unknown. */
  balance: string | null;
  ownAddress: string;
  rpcUrl: string;
  onSent?: () => void;
}

const inputClass =
  "mt-1 block min-h-[44px] w-full rounded-xl border border-white/15 bg-[#0B0A10] px-3.5 py-2 font-mono text-sm text-white placeholder:text-white/40 focus:border-[#55E9AB] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#55E9AB]/50 aria-[invalid=true]:border-[#FF5C6C]";

export function SendUsdcForm({
  balance,
  ownAddress,
  rpcUrl,
  onSent,
}: SendUsdcFormProps) {
  const { sendPayment } = usePollar();
  const uid = useId();
  const [destination, setDestination] = useState("");
  const [amount, setAmount] = useState("");
  const [errors, setErrors] = useState<SendFormErrors>({});
  const [state, setState] = useState<SendState>({ status: "idle" });

  const loading = state.status === "loading";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const result = validateSendForm({ destination, amount, balance, ownAddress });
    if (!result.ok) {
      setErrors(result.errors);
      setState({ status: "idle" });
      return;
    }
    setErrors({});
    setState({ status: "loading" });
    try {
      // @pollar/core SendPaymentParams (SOLANA): amount in integer base units;
      // the app's GAS wallet fronts the fee for sponsored tokens (USDC).
      const outcome = await sendPayment({
        chain: "SOLANA",
        destination: result.destination,
        amount: result.baseUnits.toString(),
        mint: process.env.NEXT_PUBLIC_USDC_MINT?.trim() || DEFAULT_DEVNET_USDC_MINT,
      });
      if (outcome.status === "success" || outcome.status === "pending") {
        setState({
          status: "success",
          hash: outcome.hash,
          pending: outcome.status === "pending",
        });
        setAmount("");
        onSent?.();
      } else if (outcome.status === "cosign_pending") {
        setState({
          status: "error",
          message: "El envío requiere aprobación adicional en tu dispositivo.",
        });
      } else {
        setState({
          status: "error",
          message: "No se pudo completar el envío. Revisa los datos e inténtalo de nuevo.",
        });
      }
    } catch {
      setState({
        status: "error",
        message: "Error de conexión con Pollar. Inténtalo de nuevo.",
      });
    }
  }

  const destId = `${uid}-destination`;
  const amountId = `${uid}-amount`;

  return (
    <section className="surface-card p-5 sm:p-6" aria-labelledby={`${uid}-title`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id={`${uid}-title`} className="heading-h3 text-white">
            Enviar USDC
          </h2>
          <p className="text-xs text-white/70">
            Sin SOL: Pollar patrocina la comisión de red del envío.
          </p>
        </div>
        <span className="rounded-full border border-[#55E9AB]/35 bg-[#55E9AB]/12 px-3 py-1 font-mono text-xs text-[#55E9AB]">
          Fees patrocinados
        </span>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <div>
          <label htmlFor={destId} className="text-xs font-medium text-white">
            Dirección de destino (Solana)
          </label>
          <input
            id={destId}
            type="text"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            placeholder="Clave pública de la wallet destino"
            aria-invalid={Boolean(errors.destination)}
            aria-describedby={errors.destination ? `${destId}-err` : undefined}
            disabled={loading}
            className={inputClass}
          />
          {errors.destination ? (
            <p id={`${destId}-err`} role="alert" className="mt-1 text-xs text-[#FF8A95]">
              {errors.destination}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor={amountId} className="text-xs font-medium text-white">
            Monto (USDC)
          </label>
          <input
            id={amountId}
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            autoComplete="off"
            placeholder="0.00"
            aria-invalid={Boolean(errors.amount)}
            aria-describedby={`${amountId}-hint${errors.amount ? ` ${amountId}-err` : ""}`}
            disabled={loading}
            className={inputClass}
          />
          <p id={`${amountId}-hint`} className="mt-1 text-xs text-white/70">
            Saldo disponible: {balance ?? "—"} USDC
          </p>
          {errors.amount ? (
            <p id={`${amountId}-err`} role="alert" className="mt-1 text-xs text-[#FF8A95]">
              {errors.amount}
            </p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-pill-white inline-flex min-h-[44px] w-full items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold disabled:opacity-60 sm:w-auto"
        >
          {loading ? "Enviando…" : "Enviar USDC"}
        </button>
      </form>

      <div aria-live="polite" className="mt-4">
        {state.status === "success" ? (
          <div className="rounded-xl border border-[#55E9AB]/40 bg-[#55E9AB]/10 p-4 text-sm text-white">
            <p className="font-semibold text-[#55E9AB]">
              {state.pending ? "Envío en proceso" : "Envío exitoso"}
            </p>
            <p className="mt-1 font-mono text-xs break-all text-white/80">
              Firma: {state.hash}
            </p>
            <a
              href={`https://explorer.solana.com/tx/${state.hash}${getExplorerClusterQuery(rpcUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-glass mt-3 inline-flex min-h-[44px] items-center justify-center px-3.5 py-2 text-xs font-medium sm:min-h-9"
            >
              Ver transacción en Solana Explorer ↗
            </a>
          </div>
        ) : null}
        {state.status === "error" ? (
          <div
            role="alert"
            className="rounded-xl border border-[#FF5C6C]/40 bg-[#FF5C6C]/12 p-4 text-sm text-[#FF8A95]"
          >
            <p className="font-semibold text-white">No se envió el USDC</p>
            <p className="mt-1 text-xs">{state.message}</p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
