import {
  LayoutGrid,
  FileSpreadsheet,
  MapPin,
  Megaphone,
  BarChart3,
  LogOut,
} from "lucide-react";

export type OfficeNavKey =
  | "dashboard"
  | "reports"
  | "map"
  | "warnings"
  | "analytics";

export interface OfficeSidebarProps {
  activeNav: OfficeNavKey;
  onNavigate: (nav: OfficeNavKey) => void;
  pendingCount?: number;
  officerName?: string;
  officerTitle?: string;
  onSignOut?: () => void;
}

const NAV_ITEMS: Array<{
  key: OfficeNavKey;
  label: string;
  icon: typeof LayoutGrid;
}> = [
  { key: "dashboard", label: "Dashboard", icon: LayoutGrid },
  { key: "reports", label: "Reports & Resources", icon: FileSpreadsheet },
  { key: "map", label: "Outbreak Map", icon: MapPin },
  { key: "warnings", label: "Warnings & Articles", icon: Megaphone },
  { key: "analytics", label: "Analytics & AI", icon: BarChart3 },
];

export default function OfficeSidebar({
  activeNav,
  onNavigate,
  pendingCount = 0,
  officerName = "Engr. Corazon Magpantay",
  officerTitle = "OCVAS Supervising Agriculturist",
  onSignOut,
}: OfficeSidebarProps) {
  const initials = officerName
    .split(" ")
    .filter((word) => !word.endsWith("."))
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  return (
    <aside className="flex h-full w-64 flex-col bg-alisto-primary text-white">
      {/* Brand Header */}
      <div className="flex items-center gap-3 px-5 pt-6 pb-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-alisto-cream font-display text-xs font-extrabold tracking-tight text-alisto-primary shadow-sm">
          OCVAS
        </div>
        <div className="min-w-0">
          <div className="truncate font-display text-sm font-bold text-white">
            Batangas City
          </div>
          <div className="truncate text-xs text-white/70">
            Agricultural Office
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav
        aria-label="OCVAS Navigation"
        className="flex-1 space-y-1.5 px-3.5 py-2"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeNav === item.key;

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onNavigate(item.key)}
              className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                isActive
                  ? "bg-alisto-cream font-semibold text-alisto-primary shadow-sm"
                  : "text-white/85 hover:bg-alisto-plum hover:text-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  size={17}
                  className={isActive ? "text-alisto-primary" : "text-white/75"}
                />
                <span>{item.label}</span>
              </span>

              {item.key === "reports" && pendingCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-alisto-terracotta px-1.5 text-[11px] font-bold text-white">
                  {pendingCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Officer Profile & Sign Out Footer */}
      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-alisto-terracotta font-display text-xs font-bold text-white">
            {initials || "OC"}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold text-white">
              {officerName}
            </div>
            <div className="truncate text-[11px] text-white/65">
              {officerTitle}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-alisto-plum"
        >
          <LogOut size={14} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}