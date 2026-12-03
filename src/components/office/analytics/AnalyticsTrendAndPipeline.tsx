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

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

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

    path += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(
      1
    )} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return path;
}

export default function AnalyticsTrendAndPipeline({
  trendBuckets,
  pipelineStages,
  topThreatName,
  rejectedCount,
}: AnalyticsTrendAndPipelineProps) {
  const [mode, setMode] = useState<"all" | "top_threat">("all");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const gradientId = useId();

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
        mode === "all" ? b.total : b.topThreatCount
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
        return { x, y, bucket, value: val };
      });

      const smooth = buildSmoothPath(pts);
      const area =
        pts.length > 0
          ? `${smooth} L ${pts[pts.length - 1].x.toFixed(
              1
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
      {/* Left: Epidemiological Trajectory SVG Chart */}
      <div className="flex flex-col justify-between rounded-2xl border border-alisto-surface-border bg-white p-5 shadow-2xs lg:col-span-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-alisto-muted">
              Epidemiological Trajectory
            </p>
            <h2 className="mt-0.5 font-display text-base font-bold text-alisto-primary">
              {mode === "all"
                ? "Field Reports Over Time"
                : `Top Threat: ${topThreatName}`}
            </h2>
          </div>

          <div className="inline-flex rounded-xl border border-alisto-surface-border/80 bg-alisto-pill-bg/65 p-0.5">
            <button
              type="button"
              onClick={() => setMode("all")}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                mode === "all"
                  ? "bg-white text-alisto-primary shadow-2xs"
                  : "text-alisto-muted hover:text-alisto-primary"
              }`}
            >
              All Cases
            </button>
            <button
              type="button"
              onClick={() => setMode("top_threat")}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                mode === "top_threat"
                  ? "bg-white text-alisto-primary shadow-2xs"
                  : "text-alisto-muted hover:text-alisto-primary"
              }`}
            >
              Top Threat
            </button>
          </div>
        </div>

        {/* SVG Area & Line Plot */}
        <div className="relative mt-4">
          {activePoint && (
            <div className="pointer-events-none absolute top-1 right-2 z-10 rounded-xl border border-alisto-bubble-border bg-alisto-bubble-bg px-3 py-1.5 text-[11px] shadow-xs">
              <div className="font-bold text-alisto-primary">
                {activePoint.bucket.label} • {activePoint.value}{" "}
                {activePoint.value === 1 ? "report" : "reports"}
              </div>
              <div className="text-alisto-muted">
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
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#493d50" stopOpacity="0.18" />
                <stop offset="85%" stopColor="#a66f66" stopOpacity="0.04" />
                <stop offset="100%" stopColor="#faf9f5" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Horizontal Reference Gridlines */}
            {[
              { label: yMax, y: 18, dashed: true },
              { label: midTick, y: (18 + baselineY) / 2, dashed: true },
              { label: 0, y: baselineY, dashed: false },
            ].map((tick) => (
              <g key={tick.y}>
                <line
                  x1={34}
                  y1={tick.y}
                  x2={602}
                  y2={tick.y}
                  stroke={tick.dashed ? "#e8e2d9" : "#d5c9b8"}
                  strokeWidth={1}
                  strokeDasharray={tick.dashed ? "4 4" : undefined}
                />
                <text
                  x={26}
                  y={tick.y + 3.5}
                  textAnchor="end"
                  className="fill-alisto-muted font-mono text-[10px]"
                >
                  {tick.label}
                </text>
              </g>
            ))}

            {/* Area Fill & Primary Plum Trajectory Stroke */}
            {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke="#493d50"
                strokeWidth={2.5}
                strokeLinecap="round"
              />
            )}

            {/* Snapping Vertical Crosshair */}
            {activePoint && (
              <line
                x1={activePoint.x}
                y1={14}
                x2={activePoint.x}
                y2={baselineY}
                stroke="#a66f66"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
            )}

            {/* Data Nodes + X-Axis Labels + Invisible Hover Columns */}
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
                  {showLabel && (
                    <text
                      x={pt.x}
                      y={202}
                      textAnchor="middle"
                      className={`text-[10px] font-medium ${
                        isHovered
                          ? "fill-alisto-primary font-bold"
                          : "fill-alisto-muted"
                      }`}
                    >
                      {pt.bucket.label}
                    </text>
                  )}

                  {pt.value > 0 && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHovered ? 5.5 : isCritical ? 4.5 : 3.5}
                      fill={isCritical ? "#b3261e" : "#493d50"}
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                  )}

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

        {/* Footer Legend */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-alisto-border pt-3 text-[11px] text-alisto-muted">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-alisto-primary" />
              Standard / High Severity
            </span>
            {mode === "all" && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-alisto-danger" />
                Critical Outbreak Node
              </span>
            )}
          </div>
          <span className="font-mono font-medium">Peak: {yMax}</span>
        </div>
      </div>

      {/* Right: Case Triage & Resolution Pipeline */}
      <div className="flex flex-col justify-between rounded-2xl border border-alisto-surface-border bg-white p-5 shadow-2xs lg:col-span-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-alisto-muted">
            Validation Pipeline
          </p>
          <h2 className="mt-0.5 font-display text-base font-bold text-alisto-primary">
            Case Review &amp; Resolution
          </h2>

          <div className="mt-5 divide-y divide-alisto-border">
            {pipelineStages.map((stage) => (
              <div key={stage.key} className="py-2.5 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-alisto-text">
                    {stage.label}
                  </span>
                  <span className="font-mono text-xs font-bold text-alisto-primary tabular-nums">
                    {stage.count}{" "}
                    <span className="font-normal text-alisto-muted">
                      ({stage.percent}%)
                    </span>
                  </span>
                </div>

                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-alisto-pill-bg/70">
                  <div
                    style={{ width: `${stage.percent}%` }}
                    className={`h-full rounded-full transition-all duration-300 ${
                      stage.key === "resolved"
                        ? "bg-alisto-success"
                        : stage.key === "verified"
                          ? "bg-alisto-danger"
                          : stage.key === "rejected"
                            ? "bg-alisto-stepper-line"
                            : "bg-alisto-primary"
                    }`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-4 border-t border-alisto-border pt-3 text-[11px] text-alisto-muted">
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