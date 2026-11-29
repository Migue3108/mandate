import { PAYMENT_STATUS_META } from "@/lib/mock";
import type { PaymentStatus } from "@/lib/types";

interface StatusBadgeProps {
  status: PaymentStatus;
  size?: "sm" | "md";
}

const STATUS_CONFIG: Record<
  PaymentStatus,
  {
    badgeClass: string;
    iconColorClass: string;
  }
> = {
  Executed: {
    badgeClass:
      "border-[#55E9AB]/35 bg-[#55E9AB]/12 text-[#55E9AB]",
    iconColorClass: "text-[#55E9AB]",
  },
  Rejected: {
    badgeClass:
      "border-[#FF5C6C]/35 bg-[#FF5C6C]/14 text-[#FF8A95]",
    iconColorClass: "text-[#FF5C6C]",
  },
  PendingApproval: {
    badgeClass:
      "border-[#FFB547]/40 bg-[#FFB547]/14 text-[#FFD085]",
    iconColorClass: "text-[#FFB547]",
  },
};

function StatusIcon({ status, className }: { status: PaymentStatus; className: string }) {
  if (status === "Executed") {
    return (
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M3.5 8.5L6.5 11.5L12.5 4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (status === "Rejected") {
    return (
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M4.5 4.5L11.5 11.5M11.5 4.5L4.5 11.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className={className}
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="5.5" />
      <path d="M8 5.2V8.2L10 9.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function StatusBadge({ status, size = "md" }: StatusBadgeProps) {
  const meta = PAYMENT_STATUS_META[status];
  const style = STATUS_CONFIG[status];
  const sizeClasses =
    size === "sm"
      ? "px-2.5 py-0.5 text-[11px]"
      : "px-3 py-1 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium tracking-tight whitespace-nowrap ${sizeClasses} ${style.badgeClass}`}
    >
      <StatusIcon status={status} className={`h-3.5 w-3.5 shrink-0 ${style.iconColorClass}`} />
      <span>{meta.label}</span>
    </span>
  );
}
