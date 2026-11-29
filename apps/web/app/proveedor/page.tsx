import Link from "next/link";
import { VendorPortal } from "@/components/VendorPortal";

export default function VendorPortalPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="heading-h2 text-white">
            Portal de proveedores
          </h1>
          <p className="mt-1 text-sm text-white/70">
            Consulta facturas liquidadas en USDC y retira a tu banco por SPEI.
          </p>
        </div>

        <Link
          href="/"
          className="btn-glass hidden min-h-[44px] shrink-0 items-center justify-center px-4 py-2 text-xs font-medium sm:inline-flex"
        >
          ← Panel
        </Link>
      </div>

      <VendorPortal />
    </div>
  );
}
