import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mandate | Intro",
  description: "Placa de introducción para el video de demostración de Mandate.",
};

export default function VideoIntroPage() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950 text-slate-100 antialiased overflow-hidden select-none">
      <div className="relative aspect-video w-full max-h-screen max-w-[177.78vh] flex flex-col justify-between p-12 lg:p-16 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 border border-slate-800/60 shadow-2xl">
        {/* Decorative ambient gradients */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-20 -mb-20 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />

        {/* Top Header */}
        <div className="relative z-10 flex items-center justify-between border-b border-slate-800/80 pb-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white font-black text-slate-950 text-xl shadow-md">
              M
            </span>
            <div>
              <span className="text-xl font-bold tracking-tight text-white">
                Mandate
              </span>
              <span className="ml-2 text-xs font-semibold uppercase tracking-wider text-emerald-400 bg-emerald-950/80 border border-emerald-800/60 px-2 py-0.5 rounded-full">
                Solana Devnet
              </span>
            </div>
          </div>
          <span className="text-sm font-medium tracking-wide text-slate-400">
            Tesorería on-chain para agentes de IA
          </span>
        </div>

        {/* Main Pitch */}
        <div className="relative z-10 my-auto py-4">
          <div className="max-w-4xl space-y-4">
            <div className="inline-block rounded-md bg-emerald-500/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-emerald-400 border border-emerald-500/20">
              Invariante On-Chain
            </div>
            <h1 className="text-3xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
              &ldquo;Tu agente de IA puede pagar.{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-indigo-300">
                Pero nunca puede robar, duplicar ni salirse del presupuesto.
              </span>
              &rdquo;
            </h1>
          </div>

          {/* Problem in 3 lines */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-xs">
              <div className="flex items-center gap-2 text-red-400 text-xs font-bold uppercase tracking-wider mb-2">
                <span className="h-2 w-2 rounded-full bg-red-400" />
                El Riesgo
              </div>
              <p className="text-sm lg:text-base font-medium text-slate-300 leading-relaxed">
                Dar una wallet con saldo a un agente de IA expone la tesorería completa a prompt injection y alucinaciones.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-xs">
              <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider mb-2">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                La Fricción
              </div>
              <p className="text-sm lg:text-base font-medium text-slate-300 leading-relaxed">
                Sin trazabilidad determinista por factura, los reintentos duplican pagos y vacían los límites diarios.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-xs">
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                La Solución
              </div>
              <p className="text-sm lg:text-base font-medium text-slate-300 leading-relaxed">
                El agente solo solicita con su llave. El dinero vive en un vault Anchor y las reglas se imponen on-chain.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="relative z-10 flex items-center justify-between border-t border-slate-800/80 pt-6 text-xs text-slate-400">
          <span>Hackathon Solana 2026</span>
          <span className="font-mono text-slate-400">Vault USDC con PDA Owner · Sin custodia en el LLM</span>
        </div>
      </div>
    </div>
  );
}
