import { formatUsdc } from "@/lib/mock";
import type { DepartmentBudget } from "@/lib/types";

interface BudgetCardProps {
  department: DepartmentBudget;
  companyPaused?: boolean;
}

function getProgressBarClass(usagePercent: number): string {
  if (usagePercent >= 90) return "bg-red-500";
  if (usagePercent >= 75) return "bg-amber-500";
  return "bg-emerald-500";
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
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            {department.name}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            {department.activeAgentsCount}{" "}
            {department.activeAgentsCount === 1
              ? "agente asignado"
              : "agentes asignados"}
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${
            isPaused
              ? "bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/20"
              : "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isPaused ? "bg-red-500" : "bg-emerald-500"
            }`}
            aria-hidden="true"
          />
          {companyPaused
            ? "Pausado (empresa)"
            : department.paused
              ? "Pausado"
              : "Activo"}
        </span>
      </div>

      <div className="mt-4">
        <div className="flex items-baseline justify-between gap-2 text-sm">
          <span className="font-semibold text-slate-900">
            {formatUsdc(department.spentUsdc)}
          </span>
          <span className="text-xs text-slate-500">
            de {formatUsdc(department.limitUsdc)} ({usagePercent}%)
          </span>
        </div>

        <div
          className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-valuenow={usagePercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Consumo mensual de ${department.name}`}
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${getProgressBarClass(usagePercent)}`}
            style={{ width: `${usagePercent}%` }}
          />
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs">
        <div>
          <dt className="text-slate-500">Disponible del periodo</dt>
          <dd className="mt-0.5 font-semibold text-slate-800">
            {formatUsdc(remainingUsdc)}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Consumo diario</dt>
          <dd className="mt-0.5 font-semibold text-slate-800">
            {formatUsdc(department.dailySpentUsdc)}{" "}
            <span className="font-normal text-slate-500">
              / {formatUsdc(department.dailyLimitUsdc)}
            </span>
          </dd>
        </div>
      </dl>
    </article>
  );
}
