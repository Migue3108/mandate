import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mandate | Intro Demo",
  description: "Placa de introducción para el video de demostración de Mandate.",
};

export default function VideoIntroPage() {
  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-x-hidden bg-[#0B0A10] p-4 text-white antialiased sm:p-8 lg:p-12">
      {/* Ambient glows */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-32 right-1/4 h-96 w-96 rounded-full bg-[#55E9AB]/15 blur-[130px]" />
        <div className="absolute -bottom-32 left-1/4 h-96 w-96 rounded-full bg-[#9945FF]/20 blur-[140px]" />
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
                Tesorería corporativa on-chain para agentes de IA
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="btn-glass inline-flex min-h-[44px] items-center gap-1.5 px-4 py-2 text-xs font-medium"
          >
            <span>Abrir Panel CFO</span>
            <span aria-hidden="true">↗</span>
          </Link>
        </header>

        {/* Main Editorial Pitch */}
        <section className="my-auto space-y-8 py-2">
          <div className="max-w-4xl space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#9945FF]/40 bg-[#9945FF]/15 px-3.5 py-1 font-mono text-xs font-medium text-[#D8B4FE]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#55E9AB]" aria-hidden="true" />
              INVARIANTE ON-CHAIN · ANCHOR VAULT PDA
            </span>

            <h1 className="heading-display text-white">
              Tu agente de IA puede pagar.{" "}
              <span className="bg-gradient-to-r from-[#55E9AB] via-white to-[#9945FF] bg-clip-text text-transparent">
                Nunca puede robar ni salirse del presupuesto.
              </span>
            </h1>
          </div>

          {/* 3-Card Problem & Solution Grid */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <article className="rounded-2xl border border-[#FF5C6C]/30 bg-white/[0.03] p-5">
              <div className="mb-2.5 flex items-center gap-2 font-mono text-xs font-semibold tracking-wider text-[#FF8A95] uppercase">
                <span className="h-2 w-2 rounded-full bg-[#FF5C6C]" aria-hidden="true" />
                01 · El Riesgo
              </div>
              <p className="text-sm leading-relaxed text-white/80">
                Dar una wallet con fondos a un agente de IA expone toda la tesorería a prompt injection y alucinaciones.
              </p>
            </article>

            <article className="rounded-2xl border border-[#FFB547]/30 bg-white/[0.03] p-5">
              <div className="mb-2.5 flex items-center gap-2 font-mono text-xs font-semibold tracking-wider text-[#FFD085] uppercase">
                <span className="h-2 w-2 rounded-full bg-[#FFB547]" aria-hidden="true" />
                02 · La Fricción
              </div>
              <p className="text-sm leading-relaxed text-white/80">
                Sin trazabilidad determinista por factura, los reintentos duplican pagos y agotan los límites diarios.
              </p>
            </article>

            <article className="rounded-2xl border border-[#55E9AB]/35 bg-[#55E9AB]/[0.05] p-5">
              <div className="mb-2.5 flex items-center gap-2 font-mono text-xs font-semibold tracking-wider text-[#55E9AB] uppercase">
                <span className="h-2 w-2 rounded-full bg-[#55E9AB]" aria-hidden="true" />
                03 · La Solución Mandate
              </div>
              <p className="text-sm leading-relaxed text-white/85">
                El agente solo firma solicitudes con su llave registrada. Los USDC viven en un vault Anchor gobernado on-chain.
              </p>
            </article>
          </div>
        </section>

        {/* Footer Bar */}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/12 pt-5 font-mono text-xs text-white/70">
          <span>Mandate · Solana Devnet + Pollar SIWS &amp; MCP</span>
          <span className="text-[#55E9AB]">
            PDA [&quot;invoice&quot;, company, sha256(invoice_id)] · Cero doble pago
          </span>
        </footer>
      </div>
    </main>
  );
}
