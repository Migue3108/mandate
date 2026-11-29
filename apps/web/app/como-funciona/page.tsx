import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cómo funciona | Mandate",
  description:
    "Guía rápida de control de pagos corporativos para agentes de IA.",
};

const FLOW_STEPS = [
  {
    step: "01",
    title: "Agente solicita",
    badge: "Sin custodia",
    accent: "border-[#55E9AB]/35 bg-[#55E9AB]/12 text-[#55E9AB]",
    summary:
      "El agente consulta el presupuesto disponible y envía una orden de pago firmada.",
    details: [
      "El agente nunca guarda fondos; solo propone pagos.",
      "Cada factura incluye proveedor, área y monto en USDC.",
    ],
  },
  {
    step: "02",
    title: "Reglas verifican",
    badge: "Políticas on-chain",
    accent: "border-[#9945FF]/40 bg-[#9945FF]/15 text-[#D8B4FE]",
    summary:
      "El sistema valida límites y proveedores antes de mover fondos del vault.",
    details: [
      "Verifica lista blanca, tope por pago, límite diario y estado activo.",
      "Bloquea facturas duplicadas o proveedores no autorizados.",
    ],
  },
  {
    step: "03",
    title: "CFO autoriza",
    badge: "Firma móvil",
    accent: "border-[#FFB547]/40 bg-[#FFB547]/15 text-[#FFD085]",
    summary:
      "Los pagos que superan el umbral automático quedan retenidos para firma del CFO.",
    details: [
      "Aprobación o rechazo en un toque desde el celular.",
      "Interruptor de pausa inmediata por empresa, área o agente.",
    ],
  },
  {
    step: "04",
    title: "Proveedor cobra",
    badge: "Liquidación USDC",
    accent: "border-[#55E9AB]/35 bg-[#55E9AB]/12 text-[#55E9AB]",
    summary:
      "El vault transfiere los USDC directo a la cuenta del proveedor con recibo auditable.",
    details: [
      "El proveedor accede con su correo sin instalar extensiones.",
      "Puede transferir USDC sin comisión o retirar en MXN por SPEI.",
    ],
  },
] as const;

const POLLAR_TOUCHPOINTS = [
  {
    title: "Acceso por correo",
    tag: "Proveedores",
    description: "Cuenta Solana asignada por correo para consultar y recibir cobros en USDC.",
  },
  {
    title: "Firma del CFO",
    tag: "Autorización",
    description: "Conexión de Phantom para aprobar pagos retenidos y activar pausas.",
  },
  {
    title: "Envíos sin comisión",
    tag: "Gas patrocinado",
    description: "Transferencias de USDC con costo de red cubierto automáticamente.",
  },
  {
    title: "Consulta de saldos",
    tag: "Agentes IA",
    description: "Lectura de saldo vía MCP antes de emitir cada solicitud de pago.",
  },
  {
    title: "Retiro SPEI (MXN)",
    tag: "Rampa bancaria",
    description: "Conversión de USDC a pesos mexicanos directo a cuenta CLABE.",
  },
] as const;

export default function HowItWorksPage() {
  return (
    <div className="space-y-8">
      {/* Compact Hero */}
      <section className="surface-card relative overflow-hidden p-6 sm:p-8">
        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl space-y-1.5">
            <p className="font-mono text-xs font-medium text-[#55E9AB] uppercase">
              Guía del producto
            </p>
            <h1 className="heading-h2 text-white">
              Cómo funciona Mandate
            </h1>
            <p className="text-sm text-white/75">
              Los agentes solicitan pagos; las reglas en Solana y el CFO controlan el dinero.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/"
              className="btn-pill-white inline-flex min-h-[44px] items-center justify-center gap-2 px-5 py-2 text-sm font-semibold"
            >
              <span>Ir al Panel</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 4-Step Numbered Flow */}
      <section aria-labelledby="flow-heading" className="space-y-4">
        <div>
          <h2 id="flow-heading" className="heading-h3 text-white">
            Flujo en 4 pasos
          </h2>
          <p className="mt-0.5 text-xs text-white/70">
            Desde la factura del agente hasta el cobro del proveedor.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {FLOW_STEPS.map((item) => (
            <article
              key={item.step}
              className="surface-card-interactive flex flex-col justify-between p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-white/15 bg-white/[0.06] font-mono text-xs font-bold text-[#55E9AB]">
                    {item.step}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-mono text-xs font-medium ${item.accent}`}
                  >
                    {item.badge}
                  </span>
                </div>

                <h3 className="heading-h3 mt-3 text-white">
                  {item.title}
                </h3>
                <p className="mt-1 text-sm text-white/75">
                  {item.summary}
                </p>
              </div>

              <ul className="mt-4 space-y-1.5 border-t border-white/10 pt-3 text-xs text-white/70">
                {item.details.map((detail) => (
                  <li key={detail} className="flex items-start gap-2">
                    <span
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#55E9AB]"
                      aria-hidden="true"
                    />
                    <span>{detail}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      {/* Pollar Touchpoints */}
      <section
        aria-labelledby="pollar-heading"
        className="surface-card p-6"
      >
        <div>
          <h2 id="pollar-heading" className="heading-h3 text-white">
            Capas de Pollar
          </h2>
          <p className="mt-0.5 text-xs text-white/70">
            Autenticación, firma, pagos sin gas y retiro bancario.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-5">
          {POLLAR_TOUCHPOINTS.map((item, index) => (
            <article
              key={item.title}
              className="rounded-xl border border-white/12 bg-white/[0.03] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-[#55E9AB]">
                  0{index + 1}
                </span>
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] text-white/85">
                  {item.tag}
                </span>
              </div>
              <h3 className="mt-2.5 text-sm font-semibold text-white">
                {item.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-white/70">
                {item.description}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
