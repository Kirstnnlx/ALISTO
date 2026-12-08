import { useId, useMemo, useState } from "react";

import type {
  PipelineStageRow,
  TrendBucket,
} from "../../../lib/services/office/analytics";

export interface AnalyticsTrendAndPipelineProps {
  trendBuckets: TrendBucket[];
  pipelineStages: PipelineStageRow[];
  topThreatName: string;
  rejectedCount: number;
}

interface ChartPoint {
  x: number;
  y: number;
  bucket: TrendBucket;
  value: number;
}

/* =========================================
   CHART COLORS
========================================= */

const CHART_COLORS = {
  line: "var(--office-success)",
  critical: "var(--office-danger)",
  grid: "var(--office-border)",
  baseline: "var(--office-border-strong)",
  crosshair: "var(--office-text-secondary)",
  surface: "var(--office-surface)",
};

const PIPELINE_COLORS: Record<PipelineStageRow["key"], string> = {
  pending: "#C29543",
  under_review: "#527D9B",
  verified: "#A54B43",
  resolved: "#30755D",
  rejected: "#929DA3",
};

/* =========================================
   SHARED STYLING
========================================= */

const cardClass =
  "flex min-w-0 flex-col justify-between rounded-[10px] border border-[var(--office-border-strong)] bg-[var(--office-surface)] p-5";

const sectionLabelClass =
  "text-[11px] font-bold uppercase tracking-wider text-[color:var(--office-text-secondary)]";

const sectionTitleClass =
  "mt-0.5 font-display text-base font-extrabold tracking-tight text-[color:var(--office-text)]";

const modeButtonClass =
  "inline-flex cursor-pointer items-center justify-center whitespace-nowrap rounded-[4px] px-2.5 py-1 font-semibold transition-colors";

/* =========================================
   SMOOTH SVG PATH
========================================= */

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";

  if (points.length === 1) {
    return `M ${points[0].x} ${points[0].y}`;
  }

  let path = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    path += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(
      1,
    )}, ${cp2x.toFixed(1)} ${cp2y.toFixed(
      1,
    )}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  return path;
}

/* =========================================
   ANALYTICS TREND & PIPELINE
========================================= */

export default function AnalyticsTrendAndPipeline({
  trendBuckets,
  pipelineStages,
  topThreatName,
  rejectedCount,
}: AnalyticsTrendAndPipelineProps) {
  const [mode, setMode] = useState<"all" | "top_threat">("all");

  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const gradientId = useId();

  /* =========================================
     CHART DATA & COORDINATES
  ========================================= */

  const { points, linePath, areaPath, yMax, midTick, baselineY } =
    useMemo(() => {
      const width = 620;
      const height = 210;

      const padLeft = 34;
      const padRight = 18;
      const padTop = 18;
      const padBottom = 28;

      const base = height - padBottom;
      const plotW = width - padLeft - padRight;
      const plotH = base - padTop;

      const values = trendBuckets.map((b) =>
        mode === "all" ? b.total : b.topThreatCount,
      );

      const rawMax = Math.max(2, ...values);
      const maxTick = Math.ceil(rawMax / 2) * 2;
      const mid = Math.round(maxTick / 2);

      const pts: ChartPoint[] = trendBuckets.map((bucket, idx) => {
        const val = mode === "all" ? bucket.total : bucket.topThreatCount;

        const x =
          trendBuckets.length === 1
            ? padLeft + plotW / 2
            : padLeft + (idx / (trendBuckets.length - 1)) * plotW;

        const y = base - (val / maxTick) * plotH;

        return {
          x,
          y,
          bucket,
          value: val,
        };
      });

      const smooth = buildSmoothPath(pts);

      const area =
        pts.length > 0
          ? `${smooth} L ${pts[pts.length - 1].x.toFixed(
              1,
            )} ${base} L ${pts[0].x.toFixed(1)} ${base} Z`
          : "";

      return {
        points: pts,
        linePath: smooth,
        areaPath: area,
        yMax: maxTick,
        midTick: mid,
        baselineY: base,
      };
    }, [trendBuckets, mode]);

  const activePoint =
    hoverIdx !== null && points[hoverIdx] ? points[hoverIdx] : null;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* =====================================
          LEFT: EPIDEMIOLOGICAL TRAJECTORY
      ===================================== */}

      <div className={`${cardClass} lg:col-span-7`}>
        {/* CHART HEADER */}

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className={sectionLabelClass}>Epidemiological Trajectory</p>

            <h2 className={sectionTitleClass}>
              {mode === "all"
                ? "Field Reports Over Time"
                : `Top Threat: ${topThreatName}`}
            </h2>
          </div>

          {/* CHART MODE FILTERS */}

          <div
            className="inline-flex items-center gap-0.5 rounded-md border border-[var(--office-border)] p-0.5"
            style={{
              backgroundColor:
                "color-mix(in srgb, var(--office-surface) 90%, var(--office-text) 10%)",
            }}
          >
            <button
              type="button"
              aria-pressed={mode === "all"}
              onClick={() => setMode("all")}
              className={`${modeButtonClass} ${
                mode === "all"
                  ? "bg-[#24343D] text-white"
                  : "bg-transparent text-[color:var(--office-text-secondary)] hover:bg-[var(--office-surface-hover)] hover:text-[color:var(--office-text)]"
              }`}
              style={{
                fontSize: "11px",
                lineHeight: "16px",
              }}
            >
              All Cases
            </button>

            <button
              type="button"
              aria-pressed={mode === "top_threat"}
              onClick={() => setMode("top_threat")}
              className={`${modeButtonClass} ${
                mode === "top_threat"
                  ? "bg-[#24343D] text-white"
                  : "bg-transparent text-[color:var(--office-text-secondary)] hover:bg-[var(--office-surface-hover)] hover:text-[color:var(--office-text)]"
              }`}
              style={{
                fontSize: "11px",
                lineHeight: "16px",
              }}
            >
              Top Threat
            </button>
          </div>
        </div>

        {/* ===================================
            SVG AREA & LINE CHART
        =================================== */}

        <div className="relative mt-4">
          {/* HOVER TOOLTIP */}

          {activePoint && (
            <div className="pointer-events-none absolute right-2 top-1 z-10 rounded-md border border-[var(--office-border-strong)] bg-[var(--office-surface)] px-3 py-1.5 text-[11px] shadow-[var(--office-shadow-sm)]">
              <div className="font-bold text-[color:var(--office-text)]">
                {activePoint.bucket.label} • {activePoint.value}{" "}
                {activePoint.value === 1 ? "report" : "reports"}
              </div>

              <div className="text-[color:var(--office-text-secondary)]">
                {mode === "all"
                  ? activePoint.bucket.critical > 0
                    ? `${activePoint.bucket.critical} critical severity`
                    : "No critical cases"
                  : topThreatName}
              </div>
            </div>
          )}

          <svg
            viewBox="0 0 620 210"
            className="h-52 w-full overflow-visible select-none"
            onMouseLeave={() => setHoverIdx(null)}
            role="img"
            aria-label="Field report incidence trend over time"
          >
            {/* GREEN AREA GRADIENT */}

            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor={CHART_COLORS.line}
                  stopOpacity="0.18"
                />

                <stop
                  offset="85%"
                  stopColor={CHART_COLORS.line}
                  stopOpacity="0.04"
                />

                <stop
                  offset="100%"
                  stopColor={CHART_COLORS.line}
                  stopOpacity="0"
                />
              </linearGradient>
            </defs>

            {/* HORIZONTAL GRIDLINES */}

            {[
              {
                label: yMax,
                y: 18,
                dashed: true,
              },
              {
                label: midTick,
                y: (18 + baselineY) / 2,
                dashed: true,
              },
              {
                label: 0,
                y: baselineY,
                dashed: false,
              },
            ].map((tick) => (
              <g key={tick.y}>
                <line
                  x1={34}
                  y1={tick.y}
                  x2={602}
                  y2={tick.y}
                  stroke={
                    tick.dashed ? CHART_COLORS.grid : CHART_COLORS.baseline
                  }
                  strokeWidth={1}
                  strokeDasharray={tick.dashed ? "4 4" : undefined}
                />

                <text
                  x={26}
                  y={tick.y + 3.5}
                  textAnchor="end"
                  className="fill-[var(--office-text-secondary)] font-mono text-[10px]"
                >
                  {tick.label}
                </text>
              </g>
            ))}

            {/* AREA FILL */}

            {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}

            {/* PRIMARY TRAJECTORY LINE */}

            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke={CHART_COLORS.line}
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* HOVER CROSSHAIR */}

            {activePoint && (
              <line
                x1={activePoint.x}
                y1={14}
                x2={activePoint.x}
                y2={baselineY}
                stroke={CHART_COLORS.crosshair}
                strokeOpacity={0.65}
                strokeWidth={1}
                strokeDasharray="3 3"
              />
            )}

            {/* DATA NODES & X-AXIS LABELS */}

            {points.map((pt, idx) => {
              const isCritical = mode === "all" && pt.bucket.critical > 0;

              const isHovered = hoverIdx === idx;

              const showLabel =
                points.length <= 8 ||
                idx % 2 === 0 ||
                idx === points.length - 1;

              const colWidth =
                points.length > 1 ? 568 / (points.length - 1) : 568;

              return (
                <g key={pt.bucket.key}>
                  {/* X-AXIS DATE LABEL */}

                  {showLabel && (
                    <text
                      x={pt.x}
                      y={202}
                      textAnchor="middle"
                      className={`text-[10px] font-medium ${
                        isHovered
                          ? "fill-[var(--office-text)] font-bold"
                          : "fill-[var(--office-text-secondary)]"
                      }`}
                    >
                      {pt.bucket.label}
                    </text>
                  )}

                  {/* STANDARD & CRITICAL NODES */}

                  {pt.value > 0 && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHovered ? 5.5 : isCritical ? 4.5 : 3.5}
                      fill={
                        isCritical ? CHART_COLORS.critical : CHART_COLORS.line
                      }
                      stroke={CHART_COLORS.surface}
                      strokeWidth={2}
                    />
                  )}

                  {/* INVISIBLE HOVER COLUMN */}

                  <rect
                    x={pt.x - colWidth / 2}
                    y={10}
                    width={colWidth}
                    height={190}
                    fill="transparent"
                    className="cursor-crosshair"
                    onMouseEnter={() => setHoverIdx(idx)}
                  />
                </g>
              );
            })}
          </svg>
        </div>

        {/* ===================================
            CHART FOOTER & LEGEND
        =================================== */}

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--office-border)] pt-3 text-[11px] text-[color:var(--office-text-secondary)]">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--office-success)]" />
              Standard / High Severity
            </span>

            {mode === "all" && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--office-danger)]" />
                Critical Outbreak Node
              </span>
            )}
          </div>

          <span className="font-mono font-medium text-[color:var(--office-text)]">
            Peak: {yMax}
          </span>
        </div>
      </div>

      {/* =====================================
          RIGHT: CASE REVIEW & RESOLUTION
      ===================================== */}

      <div className={`${cardClass} lg:col-span-5`}>
        <div>
          {/* PIPELINE HEADER */}

          <p className={sectionLabelClass}>Validation Pipeline</p>

          <h2 className={sectionTitleClass}>Case Review &amp; Resolution</h2>

          {/* PIPELINE STAGES */}

          <div className="mt-5 divide-y divide-[var(--office-border)]">
            {pipelineStages.map((stage) => (
              <div key={stage.key} className="py-2.5 first:pt-0 last:pb-0">
                {/* STAGE LABEL & COUNT */}

                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[color:var(--office-text)]">
                    {stage.label}
                  </span>

                  <span className="font-mono text-xs font-bold tabular-nums text-[color:var(--office-text)]">
                    {stage.count}{" "}
                    <span className="font-normal text-[color:var(--office-text-secondary)]">
                      ({stage.percent}%)
                    </span>
                  </span>
                </div>

                {/* PIPELINE PROGRESS BAR */}

                <div
                  className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full"
                  style={{
                    backgroundColor:
                      "color-mix(in srgb, var(--office-surface) 88%, var(--office-text) 12%)",
                  }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${stage.percent}%`,
                      backgroundColor: PIPELINE_COLORS[stage.key],
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* PIPELINE FOOTER */}

        <p className="mt-4 border-t border-[var(--office-border)] pt-3 text-[11px] text-[color:var(--office-text-secondary)]">
          {rejectedCount > 0
            ? `${rejectedCount} invalid/rejected ${
                rejectedCount === 1 ? "report" : "reports"
              } excluded from outbreak totals.`
            : "No rejected reports in this reporting period."}
        </p>
      </div>
    </div>
  );
}
