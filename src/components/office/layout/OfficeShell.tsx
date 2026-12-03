import { useState, type ReactNode } from "react";
import { Menu, X } from "lucide-react";
import OfficeSidebar, {
  type OfficeNavKey,
  type OfficeSidebarProps,
} from "./OfficeSidebar";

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

  const handleNavigate = (nav: OfficeNavKey) => {
    onNavigate(nav);
    setMobileOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-alisto-cream text-alisto-text print:block print:min-h-0 print:bg-white">
      {/* Desktop Fixed Sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 print:hidden">
        <OfficeSidebar
          activeNav={activeNav}
          onNavigate={handleNavigate}
          pendingCount={pendingCount}
          officerName={officerName}
          officerTitle={officerTitle}
          onSignOut={onSignOut}
        />
      </div>

      {/* Mobile Drawer */}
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
              className="m-3 flex h-9 w-9 items-center justify-center rounded-full bg-alisto-cream text-alisto-primary shadow"
            >
              <X size={18} />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:pl-64 print:pl-0">
        {/* Mobile Top Bar */}
        <header className="flex items-center justify-between border-b border-alisto-surface-border bg-alisto-surface px-4 py-3 lg:hidden print:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex items-center gap-2 rounded-lg border border-alisto-surface-border bg-white px-3 py-1.5 text-xs font-semibold text-alisto-primary"
          >
            <Menu size={16} />
            <span>Menu</span>
          </button>
          <span className="font-display text-sm font-bold text-alisto-primary">
            ALIS&apos;TO • OCVAS
          </span>
        </header>

        <main className="mx-auto w-full max-w-350 flex-1 p-5 sm:p-7 print:max-w-none print:p-0">
          {children}
        </main>
      </div>
    </div>
  );
}