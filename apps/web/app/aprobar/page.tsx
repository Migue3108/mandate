import Link from "next/link";
import { ApprovalQueue } from "@/components/ApprovalQueue";

export default function ApprovePage() {
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="heading-h2 text-white">
            Aprobar pagos
          </h1>
          <p className="mt-1 text-sm text-white/70">
            Autoriza o rechaza pagos que superan el límite automático.
          </p>
        </div>

        <Link
          href="/"
          className="btn-glass hidden min-h-[44px] shrink-0 items-center justify-center px-4 py-2 text-xs font-medium sm:inline-flex"
        >
          ← Panel
        </Link>
      </div>

      <ApprovalQueue />
    </div>
  );
}
