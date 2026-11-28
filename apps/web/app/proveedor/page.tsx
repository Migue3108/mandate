import Link from "next/link";
import { VendorPortal } from "@/components/VendorPortal";

export default function VendorPortalPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#55E9AB]/35 bg-[#55E9AB]/12 px-3 py-1 font-mono text-xs font-medium text-[#55E9AB]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#55E9AB]" aria-hidden="true" />
            Portal de Proveedores · Pollar
          </span>
          <h1 className="heading-h2 mt-2 text-white">
            Cobros y retiros del proveedor
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-white/70">
            Accede con tu correo para consultar tu wallet Solana gestionada por
            Pollar, verificar pagos en USDC liquidados por Mandate y cotizar
            retiros a tu cuenta bancaria en MXN vía SPEI.
          </p>
        </div>

        <Link
          href="/"
          className="btn-glass hidden min-h-[44px] shrink-0 items-center justify-center px-4 py-2 text-xs font-medium sm:inline-flex"
        >
          ← Volver al panel
        </Link>
      </div>

      <VendorPortal />
    </div>
  );
}
