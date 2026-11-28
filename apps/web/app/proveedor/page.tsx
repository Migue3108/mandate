import Link from "next/link";
import { VendorPortal } from "@/components/VendorPortal";

export default function VendorPortalPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
            Portal de proveedores · Pollar
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
            Cobros y retiros del proveedor
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Accede con tu correo para consultar tu wallet Solana, los pagos en
            USDC liquidados por Mandate y retirar a tu cuenta bancaria en MXN
            vía SPEI.
          </p>
        </div>

        <Link
          href="/"
          className="hidden shrink-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
        >
          Volver al panel
        </Link>
      </div>

      <VendorPortal />
    </div>
  );
}
