import { ClipboardCheck, CalendarDays, LogOut } from "lucide-react";

export type ExpertNavSection = "verifications" | "schedule";

interface ExpertSidebarProps {
  activeSection: ExpertNavSection;
  onSelectSection: (section: ExpertNavSection) => void;
  assignedCount: number;
  expertName: string;
  expertRole: string;
  onSignOut: () => void;
}

export default function ExpertSidebar({
  activeSection,
  onSelectSection,
  assignedCount,
  expertName,
  expertRole,
  onSignOut,
}: ExpertSidebarProps) {
  const initials =
    expertName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0]?.toUpperCase() ?? "")
      .join("") || "FE";

  return (
    <aside className="flex w-full shrink-0 flex-col justify-between border-b border-white/10 bg-alisto-primary text-alisto-cream lg:w-64 lg:border-r lg:border-b-0">
      {/* Top Profile & Navigation */}
      <div className="space-y-5 p-4">
        <div className="flex items-center gap-3 px-1">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-alisto-terracotta font-display text-xs font-extrabold text-white">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate font-display text-sm font-bold text-alisto-cream">
              {expertName}
            </div>
            <div className="truncate text-[11px] text-alisto-cream/75">
              {expertRole}
            </div>
          </div>
        </div>

        <nav
          aria-label="Field Expert Navigation"
          className="flex gap-1.5 overflow-x-auto lg:flex-col lg:overflow-x-visible"
        >
          <button
            type="button"
            onClick={() => onSelectSection("verifications")}
            className={`flex shrink-0 items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition lg:w-full lg:shrink ${
              activeSection === "verifications"
                ? "bg-alisto-cream text-alisto-plum shadow-2xs"
                : "text-alisto-cream/85 hover:bg-white/10"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2">
              <ClipboardCheck size={16} className="shrink-0" />
              <span className="truncate">Assigned Verifications</span>
            </span>
            {assignedCount > 0 && (
              <span className="shrink-0 rounded-full bg-alisto-terracotta px-2 py-0.5 text-[10.5px] font-bold text-white">
                {assignedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectSection("schedule")}
            className={`flex shrink-0 items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition lg:w-full lg:shrink ${
              activeSection === "schedule"
                ? "bg-alisto-cream text-alisto-plum shadow-2xs"
                : "text-alisto-cream/85 hover:bg-white/10"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2">
              <CalendarDays size={16} className="shrink-0" />
              <span className="truncate">Field Schedule</span>
            </span>
          </button>
        </nav>
      </div>

      {/* Footer */}
      <div className="space-y-3 border-t border-white/15 p-4">
        <div className="px-1 text-[11px] text-alisto-cream/75">
          Batangas City Field Verification Unit
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-alisto-cream transition hover:bg-white/20"
        >
          <LogOut size={14} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}