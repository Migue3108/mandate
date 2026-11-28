import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mandate | Cierre",
  description: "Placa de cierre y arquitectura Pollar para el video de demostración.",
};

export default function VideoCierrePage() {
  const points = [
    {
      num: "1",
      title: "Login por correo",
      desc: "Autenticación segura sin frases semilla para empleados y proveedores con @pollar/react.",
    },
    {
      num: "2",
      title: "Phantom vía SIWS",
      desc: "El CFO firma aprobaciones de pagos grandes con Sign In With Solana y wallet standard adapter.",
    },
    {
      num: "3",
      title: "sendPayment con fee patrocinado",
      desc: "Transferencias directas con GAS wallet de Pollar para fondear y operar sin fricción de SOL.",
    },
    {
      num: "4",
      title: "MCP de saldo",
      desc: "El agente consulta balances en tiempo real mediante get_wallet_balances en solo lectura.",
    },
    {
      num: "5",
      title: "Rampa MXN/SPEI en mainnet",
      desc: "Cotización devnet y conversión fiat instantánea para la tesorería corporativa.",
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950 text-slate-100 antialiased overflow-hidden select-none">
      <div className="relative aspect-video w-full max-h-screen max-w-[177.78vh] flex flex-col justify-between p-10 lg:p-14 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 border border-slate-800/60 shadow-2xl">
        {/* Decorative ambient gradients */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-20 -mb-20 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />

        {/* Top Header */}
        <div className="relative z-10 flex items-center justify-between border-b border-slate-800/80 pb-5">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white font-black text-slate-950 text-xl shadow-md">
              M
            </span>
            <div>
              <span className="text-xl font-bold tracking-tight text-white">
                Mandate
              </span>
              <span className="ml-2 text-xs font-semibold uppercase tracking-wider text-emerald-400 bg-emerald-950/80 border border-emerald-800/60 px-2 py-0.5 rounded-full">
                Hecho en Solana
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-widest text-slate-400 font-semibold">Integración</span>
            <span className="text-sm font-bold text-white bg-slate-800/80 border border-slate-700/80 px-3 py-1 rounded-lg">
              Pollar SDK & MCP
            </span>
          </div>
        </div>

        {/* Center: Dónde entra Pollar (5 puntos) */}
        <div className="relative z-10 my-auto py-2">
          <div className="mb-5">
            <h2 className="text-2xl lg:text-4xl font-extrabold tracking-tight text-white">
              Dónde entra Pollar
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Cinco capacidades nativas que potencian la experiencia sin custodiar fondos del agente
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-3.5">
            {points.map((p) => (
              <div
                key={p.num}
                className="rounded-xl border border-slate-800/90 bg-slate-900/70 p-4 backdrop-blur-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300 font-mono text-xs font-bold border border-emerald-500/30">
                      {p.num}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white leading-snug">
                    {p.title}
                  </h3>
                  <p className="mt-1.5 text-xs font-normal text-slate-300 leading-relaxed">
                    {p.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer: Program ID + Solana Tag */}
        <div className="relative z-10 rounded-xl border border-slate-800 bg-slate-900/80 px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Program ID
            </span>
            <span className="font-mono text-xs lg:text-sm font-semibold text-emerald-400 bg-slate-950/80 px-2.5 py-1 rounded-md border border-slate-800">
              8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-xs text-slate-400 font-medium">
              Circle USDC Devnet · Anchor 0.31.1
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-purple-500/20 to-emerald-500/20 border border-purple-500/30 px-3 py-1 text-xs font-bold text-purple-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Hecho en Solana
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
