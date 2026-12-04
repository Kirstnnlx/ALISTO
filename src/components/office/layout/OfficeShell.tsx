import { useEffect, useState, type ReactNode } from "react";
import { Menu, X } from "lucide-react";

import OfficeSidebar, {
  type OfficeNavKey,
  type OfficeSidebarProps,
} from "./OfficeSidebar";

import "./OfficeTheme.css";

export type { OfficeNavKey };

interface OfficeShellProps extends OfficeSidebarProps {
  children: ReactNode;
}

export default function OfficeShell({
  activeNav,
  onNavigate,
  pendingCount,
  officerName,
  officerTitle,
  onSignOut,
  children,
}: OfficeShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem("alisto-office-theme") === "dark";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("alisto-office-theme", darkMode ? "dark" : "light");
    } catch {
      // Keep the current theme if storage is unavailable.
    }
  }, [darkMode]);

  const handleToggleDarkMode = () => {
    setDarkMode((prev) => !prev);
  };

  const handleNavigate = (nav: OfficeNavKey) => {
    onNavigate(nav);
    setMobileOpen(false);
  };

  return (
    <div
      data-office-theme={darkMode ? "dark" : "light"}
      className="
        office-shell
        flex min-h-screen
        bg-[var(--office-bg)]
        text-[color:var(--office-text)]
        print:block print:min-h-0 print:bg-white
      "
    >
      {/* DESKTOP FIXED SIDEBAR */}

      <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 print:hidden">
        <OfficeSidebar
          activeNav={activeNav}
          onNavigate={handleNavigate}
          pendingCount={pendingCount}
          officerName={officerName}
          officerTitle={officerTitle}
          onSignOut={onSignOut}
          darkMode={darkMode}
          onToggleDarkMode={handleToggleDarkMode}
        />
      </div>

      {/* MOBILE DRAWER */}

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden print:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />

          <div className="relative z-10 flex h-full">
            <OfficeSidebar
              activeNav={activeNav}
              onNavigate={handleNavigate}
              pendingCount={pendingCount}
              officerName={officerName}
              officerTitle={officerTitle}
              onSignOut={onSignOut}
            />

            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="
                m-3 flex h-9 w-9
                shrink-0 items-center justify-center
                rounded-full
                border border-[var(--office-border)]
                bg-[var(--office-surface)]
                text-[color:var(--office-text)]
                shadow-sm
                transition-colors
                hover:bg-[var(--office-surface-hover)]
              "
            >
              <X size={18} />
            </button>
          </div>
        </div>
      )}

      {/* MAIN CONTENT AREA */}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64 print:pl-0">
        {/* MOBILE TOP BAR */}

        <header
          className="
            flex items-center justify-between
            border-b border-[var(--office-border)]
            bg-[var(--office-surface)]
            px-4 py-3
            lg:hidden print:hidden
          "
        >
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-expanded={mobileOpen}
            className="
              flex items-center gap-2
              rounded-lg
              border border-[var(--office-border)]
              bg-[var(--office-surface)]
              px-3 py-1.5
              text-xs font-semibold
              text-[color:var(--office-text)]
              transition-colors
              hover:bg-[var(--office-surface-hover)]
            "
          >
            <Menu size={16} />
            <span>Menu</span>
          </button>

          <span
            className="
              text-sm font-bold
              tracking-tight
              text-[color:var(--office-text)]
            "
          >
            ALIS&apos;TO • OCVAS
          </span>
        </header>

        {/* PAGE CONTENT */}

        <main
          className="
            mx-auto w-full max-w-350
            flex-1 p-5 sm:p-7
            print:max-w-none print:p-0
          "
        >
          {children}
        </main>
      </div>
    </div>
  );
}
