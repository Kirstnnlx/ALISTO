// not final
// not yet integrated

import { MapPin, ArrowRight, Sprout, AlertTriangle } from "lucide-react";
import type { OutbreakMapCluster } from "../../lib/services/officeReport";

const PIN_POSITIONS = [
  { left: "44%", top: "34%" },
  { left: "64%", top: "52%" },
  { left: "31%", top: "66%" },
  { left: "55%", top: "25%" },
  { left: "72%", top: "38%" },
];

interface OutbreakMapOverviewProps {
  clusters: OutbreakMapCluster[];
  selectedCluster: OutbreakMapCluster | null;
  onSelectCluster: (cluster: OutbreakMapCluster) => void;
  onViewMore: () => void;
  loading: boolean;
}

export default function OutbreakMapOverview({
  clusters,
  selectedCluster,
  onSelectCluster,
  onViewMore,
  loading,
}: OutbreakMapOverviewProps) {
  return (
    <div className="flex-1 rounded-2xl border border-alisto-surface-border bg-alisto-surface p-5 shadow-xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold text-alisto-primary">
            Outbreak Map Overview
          </h2>
          <p className="text-xs text-alisto-muted">
            Grouped by Batangas City barangay • Select a marker to inspect
          </p>
        </div>

        <button
          type="button"
          onClick={onViewMore}
          className="inline-flex items-center gap-1.5 rounded-xl border border-alisto-primary/20 bg-white px-3.5 py-2 text-xs font-semibold text-alisto-primary hover:bg-alisto-primary hover:text-white"
        >
          <span>View More</span>
          <ArrowRight size={14} />
        </button>
      </div>

      {clusters.length === 0 && !loading ? (
        <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-alisto-surface-border bg-white text-xs text-alisto-muted">
          No reported barangay clusters yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="relative h-64 overflow-hidden rounded-xl border border-alisto-surface-border bg-[#efeae1] md:col-span-7">
            <svg
              className="h-full w-full opacity-55"
              viewBox="0 0 400 260"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M-10 45 Q 130 95, 250 60 T 420 110"
                stroke="#ffffff"
                strokeWidth="8"
              />
              <path
                d="M65 -10 Q 110 130, 95 270"
                stroke="#ffffff"
                strokeWidth="7"
              />
              <path
                d="M235 -10 Q 210 120, 275 270"
                stroke="#ffffff"
                strokeWidth="6"
              />
              <path
                d="M-10 185 Q 170 165, 415 215"
                stroke="#d5c9b8"
                strokeWidth="5"
              />
              <circle cx="255" cy="135" r="56" fill="#a66f66" fillOpacity="0.14" />
              <circle cx="176" cy="88" r="46" fill="#d99c65" fillOpacity="0.18" />
            </svg>

            <span className="absolute bottom-2.5 left-3 rounded-md bg-white/85 px-2 py-0.5 text-[10px] font-semibold text-alisto-earth backdrop-blur-xs">
              Batangas City Surveillance Zone
            </span>

            {clusters.map((cluster, idx) => {
              const isSelected = selectedCluster?.id === cluster.id;
              const pos = PIN_POSITIONS[idx % PIN_POSITIONS.length];
              return (
                <button
                  key={cluster.id}
                  type="button"
                  onClick={() => onSelectCluster(cluster)}
                  style={{ left: pos.left, top: pos.top }}
                  className={`group absolute -translate-x-1/2 -translate-y-1/2 transition-transform ${
                    isSelected ? "z-20 scale-105" : "z-10 hover:scale-105"
                  }`}
                >
                  <div
                    className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-left shadow-md ${
                      isSelected
                        ? "bg-alisto-primary text-white ring-2 ring-alisto-sand"
                        : "border border-alisto-surface-border bg-white text-alisto-primary"
                    }`}
                  >
                    <MapPin
                      size={14}
                      className={
                        isSelected
                          ? "text-alisto-sand"
                          : "text-alisto-terracotta-dark"
                      }
                    />
                    <div>
                      <div className="text-[10px] leading-none opacity-75">
                        {cluster.reportCount}{" "}
                        {cluster.reportCount === 1 ? "report" : "reports"}
                      </div>
                      <div className="font-display text-xs font-bold leading-tight">
                        {cluster.barangay}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {selectedCluster && (
            <div className="flex flex-col justify-between rounded-xl border border-alisto-surface-border bg-alisto-bubble-bg p-4 md:col-span-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-alisto-primary">
                    {selectedCluster.barangay}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      selectedCluster.severity === "Critical"
                        ? "bg-alisto-danger/10 text-alisto-danger"
                        : "bg-alisto-amber/20 text-alisto-earth"
                    }`}
                  >
                    {selectedCluster.severity}
                  </span>
                </div>

                <p className="mt-1.5 text-xs font-semibold text-alisto-terracotta-dark">
                  {selectedCluster.issue}
                </p>

                <dl className="mt-3 space-y-2 border-t border-alisto-surface-border pt-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="flex items-center gap-1.5 text-alisto-muted">
                      <Sprout size={13} />
                      <span>Primary Crop</span>
                    </dt>
                    <dd className="font-semibold text-alisto-text">
                      {selectedCluster.crop}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <dt className="flex items-center gap-1.5 text-alisto-muted">
                      <MapPin size={13} />
                      <span>GPS</span>
                    </dt>
                    <dd className="font-mono text-[11px] text-alisto-text">
                      {selectedCluster.coords}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <dt className="flex items-center gap-1.5 text-alisto-muted">
                      <AlertTriangle size={13} />
                      <span>Latest Status</span>
                    </dt>
                    <dd className="font-semibold capitalize text-alisto-leaf">
                      {selectedCluster.status.replace(/_/g, " ")}
                    </dd>
                  </div>
                </dl>
              </div>

              <button
                type="button"
                onClick={onViewMore}
                className="mt-4 w-full rounded-xl border border-alisto-surface-border bg-white py-2 text-xs font-semibold text-alisto-primary hover:border-alisto-primary"
              >
                Open Full Outbreak Map
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}