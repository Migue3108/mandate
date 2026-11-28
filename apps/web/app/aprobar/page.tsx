import Link from "next/link";
import { ApprovalQueue } from "@/components/ApprovalQueue";

export default function ApprovePage() {
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wider text-amber-700 uppercase">
            Autorización rápida CFO
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Aprobar pagos
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Revisa las facturas retenidas por política y decide en segundos
            desde tu teléfono.
          </p>
        </div>

        <Link
          href="/"
          className="hidden shrink-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
        >
          Volver al panel
        </Link>
      </div>

      <ApprovalQueue />
    </div>
  );
}
