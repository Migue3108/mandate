import { PAYMENT_STATUS_META } from "@/lib/mock";
import type { PaymentStatus } from "@/lib/types";

interface StatusBadgeProps {
  status: PaymentStatus;
  size?: "sm" | "md";
}

export function StatusBadge({ status, size = "md" }: StatusBadgeProps) {
  const meta = PAYMENT_STATUS_META[status];
  const sizeClasses =
    size === "sm" ? "px-2.5 py-0.5 text-xs" : "px-3 py-1 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold tracking-tight whitespace-nowrap ${sizeClasses} ${meta.badgeClass}`}
    >
      <span
        className={`h-2 w-2 rounded-full ${meta.dotClass}`}
        aria-hidden="true"
      />
      {meta.label}
    </span>
  );
}
