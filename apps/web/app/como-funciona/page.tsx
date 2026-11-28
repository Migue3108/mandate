import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cómo funciona | Mandate",
  description:
    "Arquitectura de tesorería on-chain en Solana para agentes de IA y puntos de integración con Pollar.",
};

const FLOW_STEPS = [
  {
    step: "01",
    title: "Agente solicita",
    badge: "Sin custodia de USDC",
    accent: "border-[#55E9AB]/35 bg-[#55E9AB]/12 text-[#55E9AB]",
    summary:
      "El agente de IA recibe una factura, consulta el saldo disponible vía MCP y firma una solicitud con su llave registrada.",
    details: [
      "Nunca posee fondos: solo tiene una llave autorizada en AgentPolicy.",
      "Solicita la transacción sin firmar a POST /api/payments/build y la firma localmente.",
      "El relayer agrega su firma como fee payer y transmite la instrucción a Solana.",
    ],
  },
  {
    step: "02",
    title: "Programa decide",
    badge: "Invariantes Anchor",
    accent: "border-[#9945FF]/40 bg-[#9945FF]/15 text-[#D8B4FE]",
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
    accent: "border-[#FFB547]/40 bg-[#FFB547]/15 text-[#FFD085]",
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
    accent: "border-[#55E9AB]/35 bg-[#55E9AB]/12 text-[#55E9AB]",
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
    tag: "Acceso sin semilla",
    description:
      "Autenticación sin fricción para proveedores y consultas de tesorería. Las wallets embebidas por correo en Solana no firman instrucciones de programas propios, por lo que las acciones administrativas se reservan a Phantom.",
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
    title: "RampWidget MXN/SPEI (Mainnet)",
    tag: "Fiat ↔ USDC",
    description:
      "Rampa de entrada y salida en pesos mexicanos vía SPEI para fondear o liquidar la tesorería. En Solana las rampas operan únicamente en mainnet; en devnet se presenta como cotización informativa.",
  },
] as const;

export default function HowItWorksPage() {
  return (
    <div className="space-y-10">
      {/* Editorial Hero */}
      <section className="surface-card relative overflow-hidden p-6 sm:p-10">
        <div
          className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#9945FF]/20 blur-[110px]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -right-20 -bottom-24 h-80 w-80 rounded-full bg-[#55E9AB]/15 blur-[110px]"
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#55E9AB]/35 bg-[#55E9AB]/12 px-3 py-1 font-mono text-xs font-medium text-[#55E9AB]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#55E9AB]" aria-hidden="true" />
              Arquitectura Mandate
            </span>
            <span className="rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 font-mono text-xs text-white/75">
              Built on Solana · Pollar SDK &amp; MCP
            </span>
          </div>

          <h1 className="heading-h1 text-white">
            Cómo funciona la tesorería on-chain para agentes de IA.
          </h1>

          <p className="text-sm leading-relaxed text-white/75 sm:text-base">
            El dinero nunca vive en la wallet del agente. Los fondos permanecen
            en un vault USDC gobernado por un programa Anchor en Solana: el
            agente solicita, el contrato aplica las políticas y el CFO conserva
            control criptográfico total.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/"
              className="btn-pill-white inline-flex min-h-[44px] items-center justify-center gap-2.5 py-2 pr-2 pl-5 text-sm font-semibold"
            >
              <span>Ir al Panel CFO</span>
              <span
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B0A10] text-white"
                aria-hidden="true"
              >
                ↗
              </span>
            </Link>
            <Link
              href="/aprobar"
              className="btn-glass inline-flex min-h-[44px] items-center justify-center px-5 py-2 text-sm font-medium"
            >
              Ver cola de aprobaciones
            </Link>
          </div>
        </div>
      </section>

      {/* 4-Step Flow Grid */}
      <section aria-labelledby="flow-heading" className="space-y-5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs tracking-wider text-[#55E9AB] uppercase">
              Ciclo de vida de una factura
            </p>
            <h2 id="flow-heading" className="heading-h2 mt-1 text-white">
              Flujo verificable en 4 pasos
            </h2>
          </div>
          <p className="text-xs text-white/70 sm:text-sm">
            Desde la solicitud del LLM hasta la liquidación SPL-USDC.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {FLOW_STEPS.map((item) => (
            <article
              key={item.step}
              className="surface-card-interactive flex flex-col justify-between p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-white/15 bg-white/[0.06] font-mono text-xs font-bold text-[#55E9AB]">
                    {item.step}
                  </span>
                  <span
                    className={`rounded-full border px-3 py-1 font-mono text-xs font-medium ${item.accent}`}
                  >
                    {item.badge}
                  </span>
                </div>

                <h3 className="heading-h3 mt-4 text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-white/75">
                  {item.summary}
                </p>
              </div>

              <ul className="mt-5 space-y-2.5 border-t border-white/10 pt-4 text-xs leading-relaxed text-white/75">
                {item.details.map((detail) => (
                  <li key={detail} className="flex items-start gap-2.5">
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

      {/* Where Pollar Fits In */}
      <section
        aria-labelledby="pollar-heading"
        className="surface-card relative overflow-hidden p-6 sm:p-8"
      >
        <div
          className="pointer-events-none absolute -top-20 right-10 h-56 w-56 rounded-full bg-[#9945FF]/15 blur-3xl"
          aria-hidden="true"
        />

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs tracking-wider text-[#D8B4FE] uppercase">
              Integración Ecosistema Pollar
            </p>
            <h2 id="pollar-heading" className="heading-h2 mt-1 text-white">
              Dónde entra Pollar
            </h2>
          </div>
          <span className="inline-flex w-fit items-center rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 font-mono text-xs text-white/80">
            @pollar/react · Wallet Standard · MCP
          </span>
        </div>

        <p className="mt-2 max-w-3xl text-sm text-white/75">
          Mandate combina el SDK y MCP de Pollar con el programa Anchor en
          Solana, aprovechando cada capacidad en el punto exacto donde aporta
          seguridad y experiencia sin fricción.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {POLLAR_TOUCHPOINTS.map((item, index) => (
            <article
              key={item.title}
              className="rounded-xl border border-white/12 bg-white/[0.03] p-5 transition-colors hover:border-white/25 hover:bg-white/[0.06]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-[#55E9AB]">
                  0{index + 1}
                </span>
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 font-mono text-[11px] text-white/85">
                  {item.tag}
                </span>
              </div>
              <h3 className="mt-3 text-base font-medium tracking-[-0.02em] text-white">
                {item.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-white/70">
                {item.description}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
