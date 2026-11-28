import Link from "next/link";
import { ApprovalQueue } from "@/components/ApprovalQueue";

export default function ApprovePage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB547]/40 bg-[#FFB547]/12 px-3 py-1 font-mono text-xs font-medium text-[#FFD085]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FFB547]" aria-hidden="true" />
            Autorización Móvil CFO · Phantom SIWS
          </span>
          <h1 className="heading-h2 mt-2 text-white">
            Aprobar pagos retenidos
          </h1>
          <p className="mt-1 text-sm text-white/70">
            Revisa desde tu celular las facturas que superan el umbral automático y firma en un toque con Phantom.
          </p>
        </div>

        <Link
          href="/"
          className="btn-glass hidden min-h-[44px] shrink-0 items-center justify-center px-4 py-2 text-xs font-medium sm:inline-flex"
        >
          ← Volver al panel
        </Link>
      </div>

      <ApprovalQueue />
    </div>
  );
}
