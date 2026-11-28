import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mandate | Cierre Demo",
  description: "Placa de cierre y arquitectura Pollar para el video de demostración.",
};

const POLLAR_PILLARS = [
  {
    num: "01",
    title: "Login por correo",
    desc: "Autenticación sin frases semilla para empleados y proveedores con @pollar/react.",
  },
  {
    num: "02",
    title: "Phantom vía SIWS",
    desc: "El CFO firma aprobaciones y Kill Switch con Sign In With Solana y Wallet Standard.",
  },
  {
    num: "03",
    title: "sendPayment patrocinado",
    desc: "Transferencias directas con gas patrocinado por Pollar y relayer Anchor para el programa.",
  },
  {
    num: "04",
    title: "MCP de saldo",
    desc: "El agente consulta balances en tiempo real mediante Pollar MCP Gateway en solo lectura.",
  },
  {
    num: "05",
    title: "Rampa MXN/SPEI",
    desc: "Cotización en devnet y liquidación bancaria SPEI en mainnet para proveedores.",
  },
] as const;

export default function VideoCierrePage() {
  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-x-hidden bg-[#0B0A10] p-4 text-white antialiased sm:p-8 lg:p-12">
      {/* Ambient glows */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-[#9945FF]/20 blur-[130px]" />
        <div className="absolute -bottom-32 right-1/4 h-96 w-96 rounded-full bg-[#55E9AB]/15 blur-[140px]" />
      </div>

      <div className="surface-card relative z-10 flex w-full max-w-6xl flex-col justify-between gap-8 overflow-hidden border-white/15 bg-[#121212]/90 p-6 shadow-2xl sm:p-10 lg:min-h-[640px] lg:p-14">
        {/* Top Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/12 pb-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-white/20 bg-gradient-to-br from-[#9945FF] via-[#6e35d9] to-[#55E9AB] text-lg font-bold text-[#0B0A10] shadow-[0_0_24px_rgba(153,69,255,0.4)]"
              aria-label="Volver al panel de Mandate"
            >
              M
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xl font-medium tracking-[-0.03em] text-white">
                  Mandate
                </span>
                <span className="rounded-full border border-[#55E9AB]/40 bg-[#55E9AB]/12 px-2.5 py-0.5 font-mono text-xs font-medium text-[#55E9AB]">
                  Built on Solana
                </span>
              </div>
              <p className="text-xs text-white/70">
                Arquitectura de integración Pollar SDK &amp; MCP
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex min-h-[44px] items-center rounded-[8px] border border-white/15 bg-white/[0.06] px-3.5 py-2 font-mono text-xs font-medium text-white">
              Pollar SDK v0.12 · MCP Gateway
            </span>
          </div>
        </header>

        {/* Center: 5 Pollar Pillars */}
        <section className="my-auto space-y-6 py-2">
          <div>
            <p className="font-mono text-xs tracking-wider text-[#55E9AB] uppercase">
              Integración de punta a punta
            </p>
            <h1 className="heading-h1 mt-1 text-white">
              Dónde entra Pollar en Mandate.
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-white/75 sm:text-base">
              Cinco puntos de contacto nativos que conectan agentes de IA,
              aprobaciones criptográficas del CFO y liquidación a proveedores.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
            {POLLAR_PILLARS.map((p) => (
              <article
                key={p.num}
                className="flex flex-col justify-between rounded-xl border border-white/12 bg-white/[0.04] p-4"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#55E9AB]/35 bg-[#55E9AB]/12 font-mono text-xs font-bold text-[#55E9AB]">
                      {p.num}
                    </span>
                  </div>
                  <h2 className="text-sm font-medium tracking-[-0.02em] text-white">
                    {p.title}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-white/75">
                    {p.desc}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Footer: Program ID + Solana Tag */}
        <footer className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/12 bg-[#0B0A10]/90 px-4 py-3.5 sm:px-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-[11px] tracking-wider text-white/70 uppercase">
              Program ID
            </span>
            <code className="rounded border border-[#55E9AB]/30 bg-[#55E9AB]/10 px-2.5 py-1 font-mono text-xs break-all text-[#55E9AB]">
              8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi
            </code>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-white/75">
            <span className="font-mono">Circle USDC Devnet · Anchor 0.31.1</span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#9945FF]/40 bg-[#9945FF]/15 px-3 py-1 font-mono text-xs font-medium text-[#D8B4FE]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#55E9AB]" aria-hidden="true" />
              Built on Solana
            </span>
          </div>
        </footer>
      </div>
    </main>
  );
}
