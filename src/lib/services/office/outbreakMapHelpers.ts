import L from "leaflet";
import type { OfficeReportItem } from "./types";

export type MapLayerMode = "street" | "satellite" | "topo";
export type SurveillanceFilter =
  | "all"
  | "active_outbreak"
  | "in_field"
  | "pending"
  | "resolved";

export type TacticalTier = {
  key: "outbreak" | "in_field" | "pending" | "resolved";
  label: string;
  dotColor: string;
  radarColor: string;
  pulse: boolean;
  badgeClass: string;
};

export interface PlottedReport {
  report: OfficeReportItem;
  tier: TacticalTier;
  plotLat: number;
  plotLng: number;
  hasExactGps: boolean;
}

export function classifyReportTacticalTier(report: OfficeReportItem): TacticalTier {
  const status = report.status.toLowerCase();
  const severity = report.ai_severity.toLowerCase();

  if (status === "resolved") {
    return {
      key: "resolved",
      label: "Resolved",
      dotColor: "#15803D",
      radarColor: "rgba(21, 128, 61, 0.25)",
      pulse: false,
      badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    };
  }

  if (
    status === "verified" ||
    (report.severity_confirmed &&
      (severity === "critical" || severity === "high")) ||
    severity === "critical"
  ) {
    return {
      key: "outbreak",
      label: status === "verified" ? "Verified Outbreak" : "Critical Alert",
      dotColor: "#DC2626",
      radarColor: "rgba(220, 38, 38, 0.48)",
      pulse: true,
      badgeClass: "bg-red-50 text-red-700 border-red-200",
    };
  }

  if (status === "under_review" || status === "needs_info") {
    return {
      key: "in_field",
      label:
        status === "needs_info"
          ? "On-Site Inspection"
          : "Specialist Assigned",
      dotColor: "#EA580C",
      radarColor: "rgba(234, 88, 12, 0.38)",
      pulse: true,
      badgeClass: "bg-orange-50 text-orange-700 border-orange-200",
    };
  }

  return {
    key: "pending",
    label: "Pending Review",
    dotColor: "#D97706",
    radarColor: "rgba(217, 119, 6, 0.28)",
    pulse: false,
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  };
}

export function createTacticalMarkerIcon(
  tier: TacticalTier,
  isSelected: boolean
): L.DivIcon {
  const boxSize = isSelected ? 52 : 42;
  const coreSize = isSelected ? 18 : 14;

  const pulseMarkup = tier.pulse
    ? `
      <span class="alisto-radar-ring-1" style="
        position:absolute;
        inset:6px;
        border-radius:9999px;
        border:2px solid ${tier.dotColor};
        background:radial-gradient(circle, transparent 45%, ${tier.radarColor} 100%);
        box-shadow:0 0 12px ${tier.radarColor};
        pointer-events:none;
      "></span>
      <span class="alisto-radar-ring-2" style="
        position:absolute;
        inset:6px;
        border-radius:9999px;
        border:1.5px solid ${tier.dotColor};
        background:transparent;
        pointer-events:none;
      "></span>
    `
    : "";

  const selectionHalo = isSelected
    ? `
      <span style="
        position:absolute;
        inset:5px;
        border-radius:9999px;
        border:2px dashed ${tier.dotColor};
        box-shadow:0 0 14px ${tier.radarColor};
        pointer-events:none;
      "></span>
    `
    : "";

  return L.divIcon({
    className: "alisto-map-pin",
    iconSize: [boxSize, boxSize],
    iconAnchor: [boxSize / 2, boxSize / 2],
    html: `
      <div style="
        position:relative;
        width:${boxSize}px;
        height:${boxSize}px;
        display:flex;
        align-items:center;
        justify-content:center;
        cursor:pointer;
      ">
        ${pulseMarkup}
        ${selectionHalo}
        <span class="${tier.pulse ? "alisto-core-pulse" : ""}" style="
          position:relative;
          z-index:3;
          width:${coreSize}px;
          height:${coreSize}px;
          border-radius:9999px;
          background:${tier.dotColor};
          border:2.5px solid #ffffff;
          box-shadow:0 2px 8px rgba(0,0,0,0.4), 0 0 0 2px ${tier.radarColor};
        "></span>
      </div>
    `,
  });
}