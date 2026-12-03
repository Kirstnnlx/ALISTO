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
      return "text-alisto-success";
    case "negative":
      return "text-alisto-danger";
    default:
      return "text-alisto-muted";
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
          className="rounded-2xl border border-alisto-surface-border bg-white px-5 py-4 shadow-2xs"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-alisto-muted">
            {label}
          </p>

          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-display text-3xl font-bold tracking-tight text-alisto-primary tabular-nums">
              {metric.displayValue}
            </span>
            <span
              className={`text-xs font-semibold ${getDeltaColor(
                metric.deltaTone
              )}`}
            >
              {metric.deltaLabel}
            </span>
          </div>

          <p className="mt-1.5 text-xs text-alisto-muted">{metric.subtitle}</p>
        </div>
      ))}
    </div>
  );
}