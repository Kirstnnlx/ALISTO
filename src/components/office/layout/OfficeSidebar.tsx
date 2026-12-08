import { useEffect, useRef, useState } from "react";
import {
  LayoutGrid,
  FileSpreadsheet,
  MapPin,
  Megaphone,
  BarChart3,
  LogOut,
  ChevronUp,
  Moon,
} from "lucide-react";

/* =========================================
   NAVIGATION TYPES
========================================= */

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
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
}

/* =========================================
   NAVIGATION ITEMS
========================================= */

const NAV_ITEMS: Array<{
  key: OfficeNavKey;
  label: string;
  icon: typeof LayoutGrid;
}> = [
  {
    key: "dashboard",
    label: "Dashboard",
    icon: LayoutGrid,
  },
  {
    key: "reports",
    label: "Reports & Resources",
    icon: FileSpreadsheet,
  },
  {
    key: "map",
    label: "Outbreak Map",
    icon: MapPin,
  },
  {
    key: "warnings",
    label: "Warnings & Articles",
    icon: Megaphone,
  },
  {
    key: "analytics",
    label: "Analytics",
    icon: BarChart3,
  },
];

/* =========================================
   OFFICE SIDEBAR
========================================= */

export default function OfficeSidebar({
  activeNav,
  onNavigate,
  pendingCount = 0,
  officerName = "Engr. Corazon Magpantay",
  officerTitle = "OCVAS Supervising Agriculturist",
  onSignOut,
  darkMode = false,
  onToggleDarkMode,
}: OfficeSidebarProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!profileOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setProfileOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [profileOpen]);

  const initials = officerName
    .split(" ")
    .filter((word) => !word.endsWith("."))
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col overflow-hidden border border-l-0 border-[var(--office-sidebar-border)] bg-[var(--office-sidebar)] text-[color:var(--office-sidebar-text)] lg:rounded-r-[14px] lg:shadow-[var(--office-shadow-md)]">
      {/* =====================================
          BRAND HEADER
      ===================================== */}

      <div className="px-4 pb-4 pt-5">
        <div className="flex flex-col items-center text-center">
          {/* LOGOS */}

          <div className="flex items-center justify-center gap-0">
            {/* OCVAS LOGO */}

            <div className="relative flex h-[44px] w-[76px] shrink-0 items-center justify-center overflow-hidden">
              <img
                src="/images/office/OCVAS-logo.png"
                alt="OCVAS Logo"
                className="absolute left-1/2 top-1/2 w-[110px] max-w-none -translate-x-1/2 -translate-y-1/2 object-contain"
              />
            </div>

            {/* ALIS'TO LOGO */}

            <div className="-ml-2 flex h-[44px] w-[100px] shrink-0 items-center justify-center">
              <img
                src="/images/branding/ALISTO%20logo.png"
                alt="ALIS'TO Logo"
                className="h-full w-full object-contain"
                style={{
                  filter:
                    "drop-shadow(0.7px 0 0 white) drop-shadow(-0.7px 0 0 white) drop-shadow(0 0.7px 0 white) drop-shadow(0 -0.7px 0 white)",
                }}
              />
            </div>
          </div>

          {/* OFFICE IDENTIFICATION */}

          <div className="mt-2.5 text-center">
            <h2 className="font-display text-[15px] font-extrabold leading-tight tracking-tight text-white">
              Batangas City
            </h2>

            <p className="mt-1.5 text-[10px] font-medium leading-relaxed text-[color:var(--office-sidebar-muted)]">
              Office of the City Veterinarian
              <br />
              and Agricultural Services
            </p>
          </div>
        </div>
      </div>

      {/* BRAND SEPARATOR */}

      <div className="mx-5 h-px shrink-0 bg-[var(--office-sidebar-border)]" />

      {/* =====================================
          WORKSPACE NAVIGATION
      ===================================== */}

      <nav
        aria-label="OCVAS Navigation"
        className="min-h-0 flex-1 overflow-y-auto px-3 py-4"
      >
        <p className="mb-3 px-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--office-sidebar-muted)]">
          Workspace
        </p>

        <div className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.key;

            return (
              <button
                key={item.key}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => onNavigate(item.key)}
                className={`group flex min-h-[43px] w-full cursor-pointer items-center justify-between gap-1.5 rounded-[6px] px-2.5 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--office-sidebar-accent)] ${
                  isActive
                    ? "bg-[#37634F] font-semibold text-white"
                    : "font-medium text-[color:var(--office-sidebar-text)] hover:bg-[var(--office-sidebar-hover)] hover:text-white"
                }`}
                style={{
                  fontSize: "12px",
                  lineHeight: "18px",
                }}
              >
                {/* NAVIGATION ICON & LABEL */}

                <span className="flex min-w-0 flex-1 items-center gap-2.5">
                  <Icon
                    size={17}
                    strokeWidth={1.8}
                    aria-hidden="true"
                    className={`shrink-0 transition-colors ${
                      isActive
                        ? "text-[#DCEFE3]"
                        : "text-[color:var(--office-sidebar-muted)] group-hover:text-white"
                    }`}
                  />

                  <span className="leading-snug">{item.label}</span>
                </span>

                {/* PENDING REPORT NOTIFICATION */}

                {item.key === "reports" && pendingCount > 0 && (
                  <span
                    title={`${pendingCount} pending reports`}
                    className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full border border-[#6D593B] bg-[#473D30] px-1 text-[10px] font-bold tabular-nums text-[#E4BD7F]"
                  >
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* =====================================
          OFFICER PROFILE MENU
      ===================================== */}

      <div
        ref={profileRef}
        className="relative shrink-0 border-t border-[var(--office-sidebar-border)] px-3 py-2.5"
      >
        {/* PROFILE SETTINGS POPUP */}

        {profileOpen && (
          <div className="absolute bottom-full left-3 right-3 z-50 mb-2 overflow-hidden rounded-[8px] border border-[var(--office-sidebar-border)] bg-[var(--office-sidebar-hover)] p-1.5 shadow-xl">
            {/* DARK MODE */}

            <button
              type="button"
              role="switch"
              aria-checked={darkMode}
              onClick={onToggleDarkMode}
              className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-2.5 text-left font-medium text-[color:var(--office-sidebar-text)] transition-colors hover:bg-[var(--office-sidebar-active)]"
              style={{
                fontSize: "12px",
                lineHeight: "18px",
              }}
            >
              <span className="flex items-center gap-2.5">
                <Moon size={16} strokeWidth={1.8} aria-hidden="true" />

                <span>Dark Mode</span>
              </span>

              {/* DARK MODE TOGGLE SWITCH */}

              <span
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ${
                  darkMode
                    ? "bg-[var(--office-sidebar-accent)]"
                    : "bg-[#617078]"
                }`}
              >
                <span
                  className={`absolute h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    darkMode ? "translate-x-[19px]" : "translate-x-[3px]"
                  }`}
                />
              </span>
            </button>

            {/* POPUP SEPARATOR */}

            <div className="my-1 h-px bg-[var(--office-sidebar-border)]" />

            {/* SIGN OUT */}

            <button
              type="button"
              onClick={() => {
                setProfileOpen(false);
                onSignOut?.();
              }}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2.5 text-left font-medium text-[#F0A49B] transition-colors hover:bg-[#503638]"
              style={{
                fontSize: "12px",
                lineHeight: "18px",
              }}
            >
              <LogOut size={16} strokeWidth={1.8} aria-hidden="true" />

              <span>Sign Out</span>
            </button>
          </div>
        )}

        {/* ===================================
            CLICKABLE OFFICER PROFILE
        =================================== */}

        <button
          type="button"
          aria-expanded={profileOpen}
          aria-label="Officer profile settings"
          onClick={() => setProfileOpen((prev) => !prev)}
          className={`flex w-full cursor-pointer items-center gap-2.5 rounded-[6px] border px-2 py-2.5 text-left transition-colors duration-150 ${
            profileOpen
              ? "border-[var(--office-sidebar-border)] bg-[var(--office-sidebar-active)]"
              : "border-transparent hover:bg-[var(--office-sidebar-hover)]"
          }`}
        >
          {/* OFFICER AVATAR */}

          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#567968] bg-[#354A45] text-[11px] font-bold tracking-wide text-[#B9E4CA]">
            {initials || "OC"}
          </span>

          {/* OFFICER INFORMATION */}

          <span className="min-w-0 flex-1">
            <span
              title={officerName}
              className="block truncate text-[12px] font-semibold text-white"
            >
              {officerName}
            </span>

            <span
              title={officerTitle}
              className="mt-0.5 block truncate text-[10px] leading-relaxed text-[color:var(--office-sidebar-muted)]"
            >
              {officerTitle}
            </span>
          </span>

          {/* PROFILE MENU CHEVRON */}

          <ChevronUp
            size={14}
            strokeWidth={1.8}
            aria-hidden="true"
            className={`shrink-0 text-[color:var(--office-sidebar-muted)] transition-transform duration-200 ${
              profileOpen ? "rotate-180" : ""
            }`}
          />
        </button>
      </div>
    </aside>
  );
}
