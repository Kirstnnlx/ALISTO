import { Layers, Radio, RefreshCw, Search } from "lucide-react";
import type { MapLayerMode, SurveillanceFilter } from "../../../lib/services/office";

interface OutbreakMapControlsProps {
  isLiveConnected: boolean;
  telemetry: {
    activeOutbreaks: number;
    clusterCount: number;
    pending: number;
    affectedBarangayCount: number;
  };
  totalValidCount: number;
  filterMode: SurveillanceFilter;
  onFilterModeChange: (mode: SurveillanceFilter) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  cropFilter: string;
  onCropFilterChange: (crop: string) => void;
  cropOptions: string[];
  showClusterZones: boolean;
  onToggleClusterZones: () => void;
  layerMode: MapLayerMode;
  onLayerModeChange: (mode: MapLayerMode) => void;
  onRefreshReports?: () => void;
  refreshing?: boolean;
}

export default function OutbreakMapControls({
  isLiveConnected,
  telemetry,
  totalValidCount,
  filterMode,
  onFilterModeChange,
  searchQuery,
  onSearchQueryChange,
  cropFilter,
  onCropFilterChange,
  cropOptions,
  showClusterZones,
  onToggleClusterZones,
  layerMode,
  onLayerModeChange,
  onRefreshReports,
  refreshing = false,
}: OutbreakMapControlsProps) {
  return (
    <>
      {/* Top Executive Header + Right-Aligned Refresh Action */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-alisto-primary">
              Geospatial Outbreak Surveillance
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                isLiveConnected
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-alisto-surface-border bg-white text-alisto-muted"
              }`}
            >
              <Radio
                size={12}
                className={
                  isLiveConnected ? "animate-pulse text-emerald-600" : ""
                }
              />
              {isLiveConnected ? "Live Telemetry" : "Synced"}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-alisto-muted">
            Hybrid Haversine spatial clustering &amp; Gemini epidemiological radar across Batangas City • PII masked per RA 10173
          </p>
        </div>

        {onRefreshReports && (
          <button
            type="button"
            onClick={onRefreshReports}
            disabled={refreshing}
            title="Refresh map data"
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-alisto-surface-border bg-white px-3.5 py-2 text-xs font-semibold text-alisto-primary shadow-xs transition hover:border-alisto-primary disabled:opacity-50 sm:self-auto"
          >
            <RefreshCw
              size={13}
              className={refreshing ? "animate-spin" : ""}
            />
            <span>Refresh</span>
          </button>
        )}
      </div>

      {/* Interactive Command Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-alisto-surface-border bg-alisto-surface p-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: "all", label: `All Active (${totalValidCount})` },
              { key: "active_outbreak", label: "Pulsing Outbreaks" },
              { key: "in_field", label: "Field Inspection" },
              { key: "pending", label: "Pending Review" },
              { key: "resolved", label: "Resolved" },
            ] as const
          ).map((item) => {
            const active = filterMode === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onFilterModeChange(item.key)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-alisto-primary text-white shadow-xs"
                    : "border border-alisto-surface-border bg-white text-alisto-text hover:border-alisto-primary/40"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              size={13}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-alisto-muted"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Search barangay, crop, pest..."
              className="w-44 rounded-xl border border-alisto-surface-border bg-white py-1.5 pr-3 pl-8 text-xs text-alisto-text outline-none focus:border-alisto-primary sm:w-52"
            />
          </div>

          <select
            value={cropFilter}
            onChange={(e) => onCropFilterChange(e.target.value)}
            aria-label="Filter by crop"
            className="rounded-xl border border-alisto-surface-border bg-white px-3 py-1.5 text-xs font-semibold text-alisto-text outline-none focus:border-alisto-primary"
          >
            <option value="all">All Crops</option>
            {cropOptions.map((crop) => (
              <option key={crop} value={crop}>
                {crop}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onToggleClusterZones}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              showClusterZones
                ? "border-alisto-terracotta-dark/40 bg-alisto-bubble-bg text-alisto-primary"
                : "border-alisto-surface-border bg-white text-alisto-muted"
            }`}
          >
            <Layers size={13} />
            <span>Zones ({telemetry.clusterCount})</span>
          </button>

          <div className="flex items-center rounded-xl border border-alisto-surface-border bg-white p-0.5">
            {(
              [
                { key: "street", label: "Street Map" },
                { key: "satellite", label: "Satellite" },
                { key: "topo", label: "Terrain" },
              ] as const
            ).map((mode) => (
              <button
                key={mode.key}
                type="button"
                onClick={() => onLayerModeChange(mode.key)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  layerMode === mode.key
                    ? "bg-alisto-primary text-white"
                    : "text-alisto-muted hover:text-alisto-primary"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}