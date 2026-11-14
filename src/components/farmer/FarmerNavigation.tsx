
import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Bell,
  ClipboardList,
  FilePlus2,
  House,
  LogOut,
  Sprout,
  UserRound,
} from "lucide-react";

import { signOut } from "../../lib/services/auth";

type NavigationItem = {
  label: string;
  path: string;
  icon: typeof House;
  available: boolean;
};

const navigationItems: NavigationItem[] = [
  {
    label: "Dashboard",
    path: "/farmer/dashboard",
    icon: House,
    available: true,
  },
  {
    label: "Mag-ulat",
    path: "/farmer/report",
    icon: FilePlus2,
    available: false,
  },
  {
    label: "Aking mga Ulat",
    path: "/farmer/reports",
    icon: ClipboardList,
    available: false,
  },
  {
    label: "Profile",
    path: "/farmer/profile",
    icon: UserRound,
    available: false,
  },
];

export default function FarmerNavigation() {
  const navigate = useNavigate();

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    try {
      await signOut();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Failed to log out:", error);
      setIsLoggingOut(false);
    }
  }

  return (
    <>
      {/* ======================================
          FLOATING TOP NAVIGATION
          ====================================== */}
      <header className="relative z-50 w-full bg-transparent px-4 pt-5 sm:px-8 lg:px-10">
        <div className="mx-auto flex min-h-[76px] max-w-[1720px] items-center justify-between gap-5 rounded-[26px] border border-white/80 bg-white/85 px-5 py-3 shadow-[0_12px_35px_rgba(73,61,80,0.12)] backdrop-blur-xl lg:px-8">
          {/* ALIS'TO logo */}
          <NavLink
            to="/farmer/dashboard"
            className="flex shrink-0 items-center gap-3"
            aria-label="ALIS'TO Dashboard"
          >
            <div className="flex h-[52px] w-[52px] items-center justify-center rounded-[15px] bg-[#493D50] text-white">
              <Sprout size={27} strokeWidth={1.8} />
            </div>

            <div className="hidden sm:block">
              <p className="font-[family-name:var(--font-display)] text-[23px] font-extrabold leading-none tracking-tight text-[#493D50]">
                ALIS'TO
              </p>

              <p className="mt-1.5 text-[9px] font-extrabold uppercase tracking-[0.16em] text-[#95866E]">
                Katuwang sa Pagsasaka
              </p>
            </div>
          </NavLink>

          {/* Desktop navigation links */}
          <nav
            aria-label="Pangunahing nabigasyon"
            className="hidden items-center gap-1 rounded-[20px] bg-[#F7F5F0]/85 p-1.5 lg:flex"
          >
            {navigationItems.map((item) => {
              const Icon = item.icon;

              if (!item.available) {
                return (
                  <span
                    key={item.path}
                    aria-disabled="true"
                    title="Hindi pa available"
                    className="flex cursor-not-allowed items-center gap-2 rounded-[15px] px-4 py-3 text-sm font-semibold text-[#99938A]"
                  >
                    <Icon size={19} strokeWidth={1.8} />
                    {item.label}
                  </span>
                );
              }

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-[15px] px-4 py-3 text-sm font-semibold transition-all ${
                      isActive
                        ? "bg-white/95 text-[#493D50] shadow-[0_3px_12px_rgba(73,61,80,0.08)]"
                        : "text-[#817B72] hover:bg-white/70 hover:text-[#493D50]"
                    }`
                  }
                >
                  <Icon size={19} strokeWidth={1.8} />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          {/* Right-side actions */}
          <div className="flex shrink-0 items-center gap-3">
            {/* Notification icon */}
            <button
              type="button"
              aria-label="Mga abiso"
              title="Mga abiso"
              disabled
              className="flex h-11 w-11 cursor-not-allowed items-center justify-center rounded-full border border-[#E9E3D9] bg-white/80 text-[#493D50] opacity-70"
            >
              <Bell size={21} strokeWidth={1.8} />
            </button>

            {/* Logout */}
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#493D50] px-5 py-3 text-sm font-bold text-white shadow-[0_5px_14px_rgba(73,61,80,0.18)] transition-colors hover:bg-[#62516A] disabled:cursor-wait disabled:opacity-70"
            >
              <LogOut size={19} strokeWidth={1.9} />

              <span className="hidden sm:inline">
                {isLoggingOut
                  ? "Naglo-logout..."
                  : "Mag-logout"}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* ======================================
          MOBILE BOTTOM NAVIGATION
          ====================================== */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-3 left-3 right-3 z-50 rounded-[22px] border border-[#E9E3D9] bg-white/95 px-2 py-2 shadow-[0_8px_30px_rgba(73,61,80,0.16)] backdrop-blur-xl lg:hidden"
      >
        <div className="grid grid-cols-4 gap-1">
          {navigationItems.map((item) => {
            const Icon = item.icon;

            if (!item.available) {
              return (
                <div
                  key={item.path}
                  aria-disabled="true"
                  className="flex min-h-[57px] flex-col items-center justify-center gap-1 rounded-xl text-[#AAA49A]"
                >
                  <Icon size={20} strokeWidth={1.8} />

                  <span className="text-center text-[10px] font-semibold">
                    {item.label}
                  </span>
                </div>
              );
            }

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end
                className={({ isActive }) =>
                  `flex min-h-[57px] flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
                    isActive
                      ? "bg-[#F1EBF1] text-[#493D50]"
                      : "text-[#827A73] hover:bg-[#F7F5F0]"
                  }`
                }
              >
                <Icon size={20} strokeWidth={1.8} />

                <span className="text-center text-[10px] font-semibold">
                  {item.label}
                </span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </>
  );
}
