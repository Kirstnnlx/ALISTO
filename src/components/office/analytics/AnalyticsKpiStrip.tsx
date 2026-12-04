import type {
  AnalyticsKpiMetric,
  AnalyticsSummary,
} from "../../../lib/services/office/analytics";

export interface AnalyticsKpiStripProps {
  kpis: AnalyticsSummary["kpis"];
}

function getDeltaColor(tone: AnalyticsKpiMetric["deltaTone"]): string {
  switch (tone) {
    case "positive":
      return "text-[color:var(--office-success)]";

    case "negative":
      return "text-[color:var(--office-danger)]";

    default:
      return "text-[color:var(--office-text-secondary)]";
  }
}

export default function AnalyticsKpiStrip({ kpis }: AnalyticsKpiStripProps) {
  const items = [
    {
      label: "Active Unresolved Cases",
      metric: kpis.activeUnresolved,
    },
    {
      label: "Average Response Time",
      metric: kpis.avgTurnaroundHours,
    },
    {
      label: "10-Day Revisit Recovery",
      metric: kpis.revisitRecoveryRate,
    },
    {
      label: "Unwarned Outbreak Zones",
      metric: kpis.unwarnedZones,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
      {items.map(({ label, metric }) => (
        <div
          key={label}
          className="min-w-0 rounded-[10px] border border-[var(--office-border-strong)] bg-[var(--office-surface)] px-5 py-4"
        >
          {/* METRIC LABEL */}

          <p className="text-[11px] font-bold uppercase tracking-wider text-[color:var(--office-text-secondary)]">
            {label}
          </p>

          {/* METRIC VALUE & COMPARISON */}

          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-display text-3xl font-extrabold tracking-tight tabular-nums text-[color:var(--office-text)]">
              {metric.displayValue}
            </span>

            <span
              className={`text-right text-[11px] font-semibold leading-snug ${getDeltaColor(
                metric.deltaTone,
              )}`}
            >
              {metric.deltaLabel}
            </span>
          </div>

          {/* METRIC DESCRIPTION */}

          <p className="mt-1.5 text-xs leading-relaxed text-[color:var(--office-text-secondary)]">
            {metric.subtitle}
          </p>
        </div>
      ))}
    </div>
  );
}
