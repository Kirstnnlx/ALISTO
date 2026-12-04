import { useEffect, useRef, useState } from "react";

import {
  ClipboardCheck,
  CalendarDays,
  LogOut,
  ChevronsUpDown,
  Moon,
  Sun,
} from "lucide-react";

import type { ExpertAssignedCase } from "../../../lib/services/expert";

export type ExpertNavSection = "verifications" | "schedule";

interface ExpertSidebarProps {
  activeSection: ExpertNavSection;
  onSelectSection: (section: ExpertNavSection) => void;
  cases?: ExpertAssignedCase[];
  assignedCount?: number;
  expertName: string;
  expertRole: string;
  onSignOut: () => void;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
}

const CLOSED_STATUSES = new Set(["resolved", "rejected"]);

const NAV_ITEMS = [
  {
    key: "verifications",
    label: "Assigned Verifications",
    icon: ClipboardCheck,
  },
  {
    key: "schedule",
    label: "Field Schedule",
    icon: CalendarDays,
  },
] as const;

/* =========================================
   EXPERT SIDEBAR
========================================= */

export default function ExpertSidebar({
  activeSection,
  onSelectSection,
  cases,
  assignedCount = 0,
  expertName,
  expertRole,
  onSignOut,
  darkMode = false,
  onToggleDarkMode,
}: ExpertSidebarProps) {
  const [profileOpen, setProfileOpen] = useState(false);

  const profileRef = useRef<HTMLDivElement>(null);

  /* =========================================
     ACTIVE ASSIGNED REPORT COUNT
  ========================================= */

  const activeCount = cases
    ? cases.filter((c) => !CLOSED_STATUSES.has(c.status.toLowerCase())).length
    : assignedCount;

  /* =========================================
     EXPERT PROFILE INITIALS
  ========================================= */

  const initials =
    expertName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0]?.toUpperCase() ?? "")
      .join("") || "FE";

  /* =========================================
     PROFILE MENU DISMISSAL
  ========================================= */

  useEffect(() => {
    if (!profileOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setProfileOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setProfileOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);

      document.removeEventListener("keydown", handleEscape);
    };
  }, [profileOpen]);

  /* =========================================
     SIDEBAR LAYOUT
  ========================================= */

  return (
    <aside className="flex w-full shrink-0 flex-col border border-l-0 border-[var(--expert-sidebar-border)] bg-[var(--expert-sidebar)] text-[color:var(--expert-sidebar-text)] lg:h-full lg:w-64 lg:rounded-r-[14px] lg:shadow-[var(--expert-shadow-md)]">
      {/* =====================================
          INSTITUTIONAL BRANDING
      ===================================== */}

      <header className="px-4 pb-4 pt-5 text-center">
        {/* OCVAS AND ALIS'TO LOGOS */}

        <div className="flex items-center justify-center gap-1">
          {/* OCVAS LOGO */}

          <div className="relative flex h-11 w-[76px] shrink-0 items-center justify-center overflow-hidden">
            <img
              src="/images/office/OCVAS-logo.png"
              alt="OCVAS Logo"
              className="absolute left-1/2 top-1/2 w-[110px] max-w-none -translate-x-1/2 -translate-y-1/2 object-contain"
            />
          </div>

          {/* ALIS'TO LOGO */}

          <div className="-ml-2 flex h-11 w-[100px] shrink-0 items-center justify-center">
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

        {/* CENTERED OFFICE IDENTIFICATION */}

        <div className="mt-3 px-1 text-center">
          <h2 className="font-display text-[15px] font-extrabold leading-tight tracking-tight text-[color:var(--expert-sidebar-text)]">
            Batangas City
          </h2>

          <p className="mt-1 text-[10px] font-medium leading-relaxed text-[color:var(--expert-sidebar-muted)]">
            Office of the City Veterinarian
            <br />
            and Agricultural Services
          </p>

          <p className="mt-2 text-[10px] font-semibold tracking-wide text-[#A8CDB7]">
            Field Verification Unit
          </p>
        </div>
      </header>

      {/* BRAND DIVIDER */}

      <div className="mx-5 border-t border-[var(--expert-sidebar-border)]" />

      {/* =====================================
          WORKSPACE NAVIGATION
      ===================================== */}

      <nav
        aria-label="Field Expert Navigation"
        className="min-h-0 flex-1 px-3 py-4 lg:overflow-y-auto"
      >
        {/* NAVIGATION SECTION LABEL */}

        <p className="mb-3 px-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--expert-sidebar-muted)]">
          Workspace
        </p>

        {/* NAVIGATION ITEMS */}

        <div className="flex gap-1.5 overflow-x-auto lg:flex-col lg:overflow-x-visible">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.key;

            const Icon = item.icon;

            return (
              <button
                key={item.key}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => onSelectSection(item.key)}
                className={`flex min-h-[43px] shrink-0 cursor-pointer items-center justify-between gap-2 rounded-[6px] border-0 px-2.5 py-2.5 text-left font-semibold transition-colors lg:w-full ${
                  isActive
                    ? "bg-[var(--expert-sidebar-active)] text-[color:var(--expert-sidebar-active-text)]"
                    : "bg-transparent text-[color:var(--expert-sidebar-muted)] hover:bg-[var(--expert-sidebar-hover)] hover:text-[color:var(--expert-sidebar-text)]"
                }`}
                style={{
                  fontSize: "12px",
                  lineHeight: "18px",
                }}
              >
                {/* ICON AND LABEL */}

                <span className="flex min-w-0 items-center gap-2.5">
                  <Icon
                    size={17}
                    strokeWidth={1.8}
                    className={`shrink-0 ${
                      isActive
                        ? "text-[#DCEFE3]"
                        : "text-[color:var(--expert-sidebar-muted)]"
                    }`}
                    aria-hidden="true"
                  />

                  <span>{item.label}</span>
                </span>

                {/* ACTIVE CASE COUNT */}

                {item.key === "verifications" && activeCount > 0 && (
                  <span
                    title="Active reports requiring attention"
                    className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full border border-[#6D593B] bg-[#473D30] px-1 text-[10px] font-bold tabular-nums text-[#E4BD7F]"
                  >
                    {activeCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* =====================================
          EXPERT PROFILE FOOTER
      ===================================== */}

      <footer className="border-t border-[var(--expert-sidebar-border)] px-3 py-2.5">
        <div ref={profileRef} className="relative">
          {/* =================================
              PROFILE POPUP MENU
          ================================= */}

          {profileOpen && (
            <div
              id="expert-profile-actions"
              className="absolute bottom-full left-0 right-0 z-50 mb-2 overflow-hidden rounded-[8px] border border-[var(--expert-sidebar-border)] bg-[var(--expert-sidebar)] shadow-[var(--expert-shadow-lg)]"
            >
              {/* PROFILE INFORMATION */}

              <div className="border-b border-[var(--expert-sidebar-border)] px-3 py-3">
                <p className="break-words text-[12px] font-bold text-[color:var(--expert-sidebar-text)]">
                  {expertName}
                </p>

                <p className="mt-1 break-words text-[11px] leading-relaxed text-[color:var(--expert-sidebar-muted)]">
                  {expertRole}
                </p>
              </div>

              {/* =================================
                  DARK MODE TOGGLE
              ================================= */}

              {onToggleDarkMode && (
                <div className="border-b border-[var(--expert-sidebar-border)] p-1.5">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={darkMode}
                    onClick={onToggleDarkMode}
                    className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[6px] border-0 bg-transparent px-2.5 py-2 text-left font-medium text-[color:var(--expert-sidebar-text)] transition-colors hover:bg-[var(--expert-sidebar-hover)]"
                    style={{
                      fontSize: "12px",
                      lineHeight: "18px",
                    }}
                  >
                    {/* DARK MODE LABEL */}

                    <span className="flex items-center gap-2">
                      {darkMode ? (
                        <Moon
                          size={15}
                          strokeWidth={1.8}
                          className="shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <Sun
                          size={15}
                          strokeWidth={1.8}
                          className="shrink-0"
                          aria-hidden="true"
                        />
                      )}

                      <span>Dark Mode</span>
                    </span>

                    {/* TOGGLE SWITCH */}

                    <span
                      aria-hidden="true"
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                        darkMode ? "bg-[#30755D]" : "bg-[#65757D]"
                      }`}
                    >
                      <span
                        className={`absolute left-0 h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
                          darkMode ? "translate-x-[19px]" : "translate-x-[3px]"
                        }`}
                      />
                    </span>
                  </button>
                </div>
              )}

              {/* =================================
                  SIGN OUT
              ================================= */}

              <div className="p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onSignOut();
                  }}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-[6px] border-0 bg-transparent px-2.5 py-2 text-left font-medium text-[#EFA39B] transition-colors hover:bg-[#47302F]"
                  style={{
                    fontSize: "12px",
                    lineHeight: "18px",
                  }}
                >
                  <LogOut size={15} strokeWidth={1.8} aria-hidden="true" />

                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}

          {/* =================================
              PROFILE MENU TRIGGER
          ================================= */}

          <button
            type="button"
            aria-label="Open expert profile menu"
            aria-expanded={profileOpen}
            aria-controls={profileOpen ? "expert-profile-actions" : undefined}
            onClick={() => setProfileOpen((prev) => !prev)}
            className={`flex w-full cursor-pointer items-center gap-2.5 rounded-[8px] border-0 px-2 py-2 text-left transition-colors ${
              profileOpen
                ? "bg-[var(--expert-sidebar-hover)]"
                : "bg-transparent hover:bg-[var(--expert-sidebar-hover)]"
            }`}
          >
            {/* EXPERT AVATAR */}

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[#567968] bg-[#354A45] font-display text-[12px] font-extrabold text-[#B9E4CA]">
              {initials}
            </div>

            {/* EXPERT NAME AND SPECIALIZATION */}

            <div className="min-w-0 flex-1">
              <p
                title={expertName}
                className="truncate text-[12px] font-bold leading-tight text-[color:var(--expert-sidebar-text)]"
              >
                {expertName}
              </p>

              <p
                title={expertRole}
                className="mt-1 line-clamp-2 text-[10px] font-medium leading-tight text-[color:var(--expert-sidebar-muted)]"
              >
                {expertRole}
              </p>
            </div>

            {/* PROFILE MENU ICON */}

            <ChevronsUpDown
              size={14}
              strokeWidth={1.8}
              className="shrink-0 text-[color:var(--expert-sidebar-muted)]"
              aria-hidden="true"
            />
          </button>
        </div>
      </footer>
    </aside>
  );
}
