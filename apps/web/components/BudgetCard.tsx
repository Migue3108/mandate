import { formatUsdc } from "@/lib/mock";
import type { DepartmentBudget } from "@/lib/types";

interface BudgetCardProps {
  department: DepartmentBudget;
  companyPaused?: boolean;
}

function getProgressBarClass(usagePercent: number, isPaused: boolean): string {
  if (isPaused) return "bg-[#FF5C6C]";
  if (usagePercent >= 90) return "bg-[#FF5C6C]";
  if (usagePercent >= 75) return "bg-[#FFB547]";
  return "bg-gradient-to-r from-[#9945FF] to-[#55E9AB]";
}

export function BudgetCard({
  department,
  companyPaused = false,
}: BudgetCardProps) {
  const usagePercent =
    department.limitUsdc > 0
      ? Math.min(100, Math.round((department.spentUsdc / department.limitUsdc) * 100))
      : 0;
  const remainingUsdc = Math.max(0, department.limitUsdc - department.spentUsdc);
  const isPaused = companyPaused || department.paused;

  return (
    <article className="surface-card-interactive relative flex flex-col justify-between overflow-hidden p-5">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="heading-h3 text-white">
              {department.name}
            </h3>
            <p className="mt-0.5 text-xs text-white/70">
              {department.activeAgentsCount}{" "}
              {department.activeAgentsCount === 1 ? "agente" : "agentes"}
            </p>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${
              isPaused
                ? "border-[#FF5C6C]/35 bg-[#FF5C6C]/15 text-[#FF8A95]"
                : "border-[#55E9AB]/35 bg-[#55E9AB]/12 text-[#55E9AB]"
            }`}
          >
            {isPaused ? (
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-3 w-3"
                aria-hidden="true"
              >
                <path d="M5.5 4.5v7M10.5 4.5v7" strokeLinecap="round" />
              </svg>
            ) : (
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#55E9AB]"
                aria-hidden="true"
              />
            )}
            <span>{isPaused ? "Pausado" : "Activo"}</span>
          </span>
        </div>

        <div className="mt-4">
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className="font-mono text-lg font-medium tracking-tight text-white">
              {formatUsdc(department.spentUsdc)}
            </span>
            <span className="text-xs text-white/70">
              / {formatUsdc(department.limitUsdc)} ({usagePercent}%)
            </span>
          </div>

          <div
            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10"
            role="progressbar"
            aria-valuenow={usagePercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Consumo de ${department.name}`}
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${getProgressBarClass(usagePercent, isPaused)}`}
              style={{ width: `${usagePercent}%` }}
            />
          </div>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-3 text-xs">
        <div>
          <dt className="text-white/70">Disponible</dt>
          <dd className="mt-0.5 font-mono font-medium text-white">
            {formatUsdc(remainingUsdc)}
          </dd>
        </div>
        <div>
          <dt className="text-white/70">Gasto hoy</dt>
          <dd className="mt-0.5 font-mono font-medium text-white">
            {formatUsdc(department.dailySpentUsdc)}{" "}
            <span className="font-normal text-white/60">
              / {formatUsdc(department.dailyLimitUsdc)}
            </span>
          </dd>
        </div>
      </dl>
    </article>
  );
}
