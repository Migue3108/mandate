import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cómo funciona | Mandate",
  description:
    "Flujo de tesorería on-chain en Solana para agentes de IA y puntos de integración con Pollar.",
};

const FLOW_STEPS = [
  {
    step: "01",
    title: "Agente pide",
    badge: "Sin custodia de USDC",
    badgeClass: "bg-sky-100 text-sky-900",
    summary:
      "El agente de IA recibe una factura, consulta el saldo disponible y firma una solicitud de pago con su llave registrada.",
    details: [
      "Nunca posee fondos: solo tiene una llave autorizada en AgentPolicy.",
      "Pide la transacción sin firmar a POST /api/payments/build y la firma localmente.",
      "El relayer agrega su firma como fee payer y envía la transacción a Solana.",
    ],
  },
  {
    step: "02",
    title: "Programa decide",
    badge: "Reglas on-chain",
    badgeClass: "bg-indigo-100 text-indigo-900",
    summary:
      "El contrato Anchor en Solana evalúa cada política antes de mover un solo centavo del vault corporativo.",
    details: [
      "Verifica lista blanca de proveedores, tope por transacción, límite diario, horario y Kill Switch.",
      "Doble pago imposible: cada factura deriva una PDA única [\"invoice\", company, sha256(invoice_id)].",
      "Decide en cadena: Ejecutado, Rechazado (con motivo auditado) o Pendiente de aprobación.",
    ],
  },
  {
    step: "03",
    title: "CFO aprueba",
    badge: "Firma Phantom SIWS",
    badgeClass: "bg-amber-100 text-amber-950",
    summary:
      "Cuando una factura supera el umbral automático o el horario operativo, queda retenida para autorización humana.",
    details: [
      "Aparece al instante en el panel del CFO y en la vista móvil /aprobar.",
      "El CFO conecta Phantom mediante Pollar SIWS y firma con un toque.",
      "También puede activar el Kill Switch por empresa, departamento o agente.",
    ],
  },
  {
    step: "04",
    title: "Proveedor cobra",
    badge: "Liquidación USDC",
    badgeClass: "bg-emerald-100 text-emerald-900",
    summary:
      "Al cumplirse las políticas o aprobarse por el CFO, el vault PDA transfiere los USDC directo al proveedor.",
    details: [
      "Transferencia SPL-USDC desde el vault PDA hacia la cuenta del proveedor.",
      "Presupuesto del departamento y consumo diario actualizados atómicamente.",
      "Recibo verificable en Solana Explorer con trazabilidad completa.",
    ],
  },
] as const;

const POLLAR_TOUCHPOINTS = [
  {
    title: "Login por correo",
    tag: "Acceso rápido",
    description:
      "Autenticación sin fricción para miembros del equipo y consultas de tesorería. Las wallets embebidas por correo en Solana no firman instrucciones de programas propios, por lo que las acciones administrativas se reservan a Phantom.",
  },
  {
    title: "Phantom vía SIWS",
    tag: "Firma del CFO",
    description:
      "Conexión de wallet externa con @pollar/react y @pollar/solana-wallet-standard-adapter para autenticar al CFO y firmar instrucciones Anchor (aprobar, rechazar y Kill Switch) con pollar.signSolanaTransaction(base64).",
  },
  {
    title: "sendPayment con fee patrocinado",
    tag: "Gas patrocinado",
    description:
      "Transferencias directas de tokens con comisión patrocinada por Pollar. Para llamadas a instrucciones del programa Mandate en Solana, el relayer en app/api patrocina el gas como fee payer.",
  },
  {
    title: "MCP de saldo",
    tag: "Solo lectura IA",
    description:
      "El agente de IA consulta balances y estado de cuentas en modo solo lectura a través de Pollar MCP Gateway (mcp.api.pollar.xyz/mcp) antes de solicitar cada pago.",
  },
  {
    title: "RampWidget MXN/SPEI (solo en mainnet)",
    tag: "Fiat ↔ USDC",
    description:
      "Rampa de entrada y salida en pesos mexicanos vía SPEI para fondear o liquidar la tesorería. En Solana las rampas operan únicamente en mainnet; en devnet y localnet se muestra solo como cotización informativa.",
  },
] as const;

export default function HowItWorksPage() {
  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-slate-950 p-6 text-white shadow-sm sm:p-8">
        <p className="text-xs font-semibold tracking-wider text-emerald-400 uppercase">
          Arquitectura Mandate · Solana + Pollar
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          Cómo funciona la tesorería on-chain para agentes de IA
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
          El dinero nunca vive en la wallet del agente. Los fondos permanecen en
          un vault USDC gobernado por un programa Anchor en Solana: el agente
          solicita, el contrato aplica las políticas y el CFO conserva control
          total.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex min-h-10 items-center justify-center rounded-xl bg-white px-4 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-slate-100"
          >
            Ir al Panel CFO
          </Link>
          <Link
            href="/aprobar"
            className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
          >
            Ver cola de aprobaciones
          </Link>
        </div>
      </section>

      {/* 4 tarjetas del flujo */}
      <section aria-labelledby="flow-heading" className="space-y-4">
        <div>
          <h2
            id="flow-heading"
            className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl"
          >
            Flujo en 4 pasos
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Desde la llegada de una factura hasta el cobro auditado en Solana.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {FLOW_STEPS.map((item) => (
            <article
              key={item.step}
              className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950 font-mono text-xs font-bold text-white">
                  {item.step}
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.badgeClass}`}
                >
                  {item.badge}
                </span>
              </div>

              <h3 className="mt-4 text-lg font-bold text-slate-900">
                {item.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {item.summary}
              </p>

              <ul className="mt-4 space-y-2 border-t border-slate-100 pt-3.5 text-xs leading-relaxed text-slate-700">
                {item.details.map((detail) => (
                  <li key={detail} className="flex items-start gap-2">
                    <span
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400"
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

      {/* Sección Dónde entra Pollar */}
      <section
        aria-labelledby="pollar-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wider text-indigo-700 uppercase">
              Ecosistema Pollar
            </p>
            <h2
              id="pollar-heading"
              className="mt-0.5 text-lg font-bold tracking-tight text-slate-900 sm:text-xl"
            >
              Dónde entra Pollar
            </h2>
          </div>
          <span className="inline-flex w-fit items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            @pollar/react · Wallet Standard · MCP
          </span>
        </div>

        <p className="mt-2 text-sm text-slate-600">
          Mandate combina el SDK y MCP de Pollar con el programa Anchor en
          Solana, aprovechando cada capacidad en el punto exacto donde aporta
          valor.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
          {POLLAR_TOUCHPOINTS.map((item) => (
            <article
              key={item.title}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  {item.title}
                </h3>
              </div>
              <span className="mt-1.5 inline-block rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-inset ring-slate-200">
                {item.tag}
              </span>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                {item.description}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
