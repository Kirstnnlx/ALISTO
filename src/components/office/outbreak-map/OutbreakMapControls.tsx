import {
  Layers,
  Radio,
  RefreshCw,
  Search,
  ChevronDown,
  ChevronRight,
  LayoutGrid,
} from "lucide-react";

import type {
  MapLayerMode,
  SurveillanceFilter,
} from "../../../lib/services/office";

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

/* STATUS FILTER COLORS */

const FILTER_COLORS = {
  all: {
    accent: "var(--office-text)",
    activeBackground: "#24343D",
  },
  active_outbreak: {
    accent: "var(--office-danger)",
    activeBackground: "#AB3939",
  },
  in_field: {
    accent: "var(--office-info)",
    activeBackground: "#365F7D",
  },
  pending: {
    accent: "var(--office-warning)",
    activeBackground: "#986921",
  },
  resolved: {
    accent: "var(--office-success)",
    activeBackground: "#24634B",
  },
};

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
  const filters = [
    {
      key: "all",
      label: "All Active",
      count: totalValidCount,
    },
    {
      key: "active_outbreak",
      label: "Outbreaks",
    },
    {
      key: "in_field",
      label: "Field Inspection",
    },
    {
      key: "pending",
      label: "Pending Review",
    },
    {
      key: "resolved",
      label: "Resolved",
    },
  ] as const;

  const mapLayers = [
    {
      key: "street",
      label: "Street Map",
    },
    {
      key: "satellite",
      label: "Satellite",
    },
    {
      key: "topo",
      label: "Terrain",
    },
  ] as const;

  return (
    <>
      {/* PAGE HEADER */}

      <div className="space-y-2 border-b border-[var(--office-border)] pb-3">
        {/* BREADCRUMB */}

        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[color:var(--office-text-secondary)]">
          <LayoutGrid size={14} strokeWidth={1.8} aria-hidden="true" />

          <span>Workspace</span>

          <ChevronRight size={12} aria-hidden="true" />

          <span className="font-semibold text-[color:var(--office-primary)]">
            Outbreak Map
          </span>
        </div>

        {/* PAGE TITLE AND REFRESH */}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h1 className="font-display text-[24px] font-extrabold leading-tight tracking-tight text-[color:var(--office-text)]">
                Outbreak Surveillance
              </h1>

              {/* LIVE CONNECTION INDICATOR */}

              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${
                  isLiveConnected
                    ? "text-[color:var(--office-success)]"
                    : "text-[color:var(--office-text-muted)]"
                }`}
              >
                <Radio size={13} strokeWidth={2} aria-hidden="true" />

                {isLiveConnected ? "Live Monitoring" : "Not Live"}
              </span>
            </div>

            <p className="mt-0.5 text-[12px] leading-normal text-[color:var(--office-text-secondary)]">
              Monitor agricultural incidents and outbreak zones across Batangas
              City.
            </p>
          </div>

          {/* REFRESH BUTTON */}

          {onRefreshReports && (
            <button
              type="button"
              onClick={onRefreshReports}
              disabled={refreshing}
              aria-busy={refreshing}
              title="Refresh map data"
              className="group inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--office-border)] bg-[var(--office-surface)] px-3 py-1.5 text-[12px] font-semibold text-[color:var(--office-text)] transition-colors hover:border-[var(--office-primary)] hover:bg-[var(--office-surface-hover)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                strokeWidth={1.8}
                aria-hidden="true"
                className={`text-[color:var(--office-primary)] ${
                  refreshing
                    ? "animate-spin motion-reduce:animate-none"
                    : "transition-transform duration-300 motion-safe:group-hover:rotate-45"
                }`}
              />

              <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
            </button>
          )}
        </div>
      </div>

      {/* MAP FILTER CONTAINER */}

      <div className="space-y-3 rounded-[10px] border border-[var(--office-border-strong)] bg-[var(--office-surface)] p-3.5 shadow-[var(--office-shadow-sm)]">
        {/* STATUS FILTERS */}

        <div
          role="group"
          aria-label="Filter outbreak map by status"
          className="flex flex-wrap items-center gap-2"
        >
          {filters.map((item) => {
            const active = filterMode === item.key;
            const colors = FILTER_COLORS[item.key];

            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => onFilterModeChange(item.key)}
                style={{
                  backgroundColor: active ? colors.activeBackground : undefined,

                  borderColor: active
                    ? colors.activeBackground
                    : "var(--office-border-strong)",

                  borderTopColor: active
                    ? colors.activeBackground
                    : colors.accent,

                  color: active ? "#FFFFFF" : "var(--office-text)",
                }}
                className={`
                  inline-flex
                  h-10
                  cursor-pointer
                  items-center
                  justify-center
                  gap-2
                  whitespace-nowrap
                  rounded-[6px]
                  border
                  border-t-[3px]
                  px-3
                  text-xs
                  font-semibold
                  transition-all
                  duration-150
                  focus-visible:outline-2
                  focus-visible:outline-offset-2
                  focus-visible:outline-[var(--office-primary)]
                  ${
                    active
                      ? "shadow-2xs hover:brightness-110"
                      : "bg-[var(--office-surface)] hover:bg-[var(--office-surface-hover)]"
                  }
                `}
              >
                <span>{item.label}</span>

                {"count" in item && (
                  <span
                    style={{
                      backgroundColor: active
                        ? "rgba(255,255,255,0.18)"
                        : "var(--office-surface-subtle)",

                      borderColor: active
                        ? "rgba(255,255,255,0.4)"
                        : "var(--office-border-strong)",

                      color: active ? "#FFFFFF" : "var(--office-text)",
                    }}
                    className="inline-flex min-w-5 items-center justify-center rounded-[4px] border px-1.5 py-1 text-[10px] font-bold leading-none tabular-nums"
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* DIVIDER */}

        <div className="h-px bg-[var(--office-border)]" />

        {/* SEARCH AND MAP CONTROLS */}

        <div className="flex flex-wrap items-center gap-2.5">
          {/* SEARCH */}

          <div className="relative min-w-0 flex-[1_1_240px]">
            <Search
              size={16}
              strokeWidth={1.8}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[color:var(--office-text-muted)]"
            />

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Search barangay, crop, pest..."
              aria-label="Search outbreak map"
              className="h-10 w-full rounded-[6px] border border-[var(--office-border-strong)] bg-[var(--office-surface-subtle)] pl-9 pr-3 text-xs font-medium text-[color:var(--office-text)] transition-colors placeholder:text-[color:var(--office-text-muted)] hover:border-[var(--office-primary)] focus:border-[var(--office-primary)] focus:bg-[var(--office-surface)] focus:outline-none"
            />
          </div>

          {/* CROP FILTER */}

          <div className="relative">
            <select
              value={cropFilter}
              onChange={(e) => onCropFilterChange(e.target.value)}
              aria-label="Filter by crop"
              className="h-10 min-w-36 cursor-pointer appearance-none rounded-[6px] border border-[var(--office-border-strong)] bg-[var(--office-surface)] pl-3 pr-9 text-xs font-semibold text-[color:var(--office-text)] transition-colors hover:border-[var(--office-primary)] focus:border-[var(--office-primary)] focus:outline-none"
            >
              <option value="all">All Crops</option>

              {cropOptions.map((crop) => (
                <option key={crop} value={crop}>
                  {crop}
                </option>
              ))}
            </select>

            <ChevronDown
              size={15}
              strokeWidth={1.8}
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[color:var(--office-text)]"
            />
          </div>

          {/* CLUSTER ZONES TOGGLE */}

          <button
            type="button"
            onClick={onToggleClusterZones}
            aria-pressed={showClusterZones}
            title={
              showClusterZones ? "Hide outbreak zones" : "Show outbreak zones"
            }
            className={`
              inline-flex
              h-10
              shrink-0
              cursor-pointer
              items-center
              justify-center
              gap-2
              whitespace-nowrap
              rounded-[6px]
              border
              px-3
              text-xs
              font-semibold
              transition-colors
              ${
                showClusterZones
                  ? "border-[#30755D] bg-[#30755D] text-white hover:bg-[#28634F]"
                  : "border-[var(--office-border-strong)] bg-[var(--office-surface)] text-[color:var(--office-text)] hover:border-[var(--office-primary)]"
              }
            `}
          >
            <Layers size={15} strokeWidth={1.8} />

            <span>Zones ({telemetry.clusterCount})</span>
          </button>

          {/* MAP LAYER SELECTOR */}

          <div
            role="group"
            aria-label="Map display mode"
            className="inline-flex h-10 shrink-0 items-center gap-0.5 rounded-[6px] border border-[var(--office-border-strong)] bg-[var(--office-surface-subtle)] p-1"
          >
            {mapLayers.map((mode) => {
              const active = layerMode === mode.key;

              return (
                <button
                  key={mode.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onLayerModeChange(mode.key)}
                  className={`
                    inline-flex
                    h-full
                    cursor-pointer
                    items-center
                    justify-center
                    whitespace-nowrap
                    rounded-[4px]
                    px-3
                    text-[11px]
                    font-semibold
                    transition-colors
                    ${
                      active
                        ? "bg-[#30755D] text-white shadow-2xs"
                        : "text-[color:var(--office-text)] hover:bg-[var(--office-surface-hover)]"
                    }
                  `}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
