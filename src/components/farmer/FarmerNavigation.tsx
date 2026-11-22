
import { useState } from "react";
import {
  NavLink,
  useLocation,
  useNavigate,
} from "react-router-dom";

import AlistoLogo from "../AlistoLogo";

import {
  Bell,
  ClipboardList,
  FilePlus2,
  House,
  LogOut,
  UserRound,
} from "lucide-react";

import { signOut } from "../../lib/services/auth";

type NavigationItem = {
  label: string;
  path: string;
  icon: typeof House;
};

const navigationItems: NavigationItem[] = [
  {
    label: "Dashboard",
    path: "/farmer/dashboard",
    icon: House,
  },
  {
    label: "Mag-ulat",
    path: "/farmer/report",
    icon: FilePlus2,
  },
  {
    label: "Aking mga Ulat",
    path: "/farmer/reports",
    icon: ClipboardList,
  },
  {
    label: "Profile",
    path: "/farmer/profile",
    icon: UserRound,
  },
];

export default function FarmerNavigation() {
  const navigate = useNavigate();
  const location = useLocation();

  const [isLoggingOut, setIsLoggingOut] =
    useState(false);

  const activeIndex = navigationItems.findIndex(
    (item) =>
      location.pathname === item.path ||
      location.pathname.startsWith(`${item.path}/`)
  );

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
      {/* =====================================
          TOP NAVIGATION
          ===================================== */}
      <header className="relative z-50 w-full pl-3 pr-5 pt-5 sm:px-10 lg:px-16">
        <div className="mx-auto flex max-w-[1450px] items-center justify-between gap-3">
          {/* OFFICIAL ALIS'TO LOGO */}
          <NavLink
            to="/farmer/dashboard"
            aria-label="ALIS'TO Dashboard"
            className="flex min-w-0 items-center transition-opacity duration-200 hover:opacity-85"
          >
            <AlistoLogo
              width={125}
              className="w-[125px] sm:w-[155px] lg:w-[175px]"
            />
          </NavLink>

          {/* DESKTOP NAVIGATION */}
          <nav
            aria-label="Pangunahing nabigasyon"
            className="hidden items-center gap-1 lg:flex"
          >
            {navigationItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-semibold transition-all duration-300 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#603D59] ${
                      isActive
                        ? "bg-[#603D59] text-white shadow-[0_5px_15px_rgba(73,61,80,0.22)]"
                        : "text-[#493D50] hover:-translate-y-0.5 hover:bg-[#FFF1D3]"
                    }`
                  }
                >
                  <Icon
                    size={17}
                    strokeWidth={1.9}
                    aria-hidden="true"
                  />

                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* RIGHT-SIDE CONTROLS */}
          <div className="flex shrink-0 items-center gap-2">
            {/* NOTIFICATIONS PLACEHOLDER */}
            <button
              type="button"
              disabled
              aria-label="Mga abiso"
              title="Malapit nang maging available ang mga abiso"
              className="flex h-11 w-11 cursor-not-allowed items-center justify-center rounded-full border border-[#E9DCC8] bg-[#FFFCF7]/75 text-[#493D50] opacity-80 backdrop-blur-sm"
            >
              <Bell size={21} strokeWidth={1.8} />
            </button>

            {/* LOGOUT */}
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              aria-label={
                isLoggingOut
                  ? "Nagla-logout..."
                  : "Mag-logout"
              }
              title="Mag-logout"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E9DCC8] bg-[#FFFCF7]/75 text-[#493D50] backdrop-blur-sm transition-all duration-200 hover:bg-[#FFF1D3] hover:shadow-md active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#603D59] disabled:cursor-wait disabled:opacity-60"
            >
              <LogOut size={19} strokeWidth={1.8} />
            </button>
          </div>
        </div>
      </header>

      {/* =====================================
          MOBILE / TABLET BOTTOM NAVIGATION
          ===================================== */}
      <nav
        aria-label="Nabigasyon sa mobile"
        className="fixed bottom-3 left-3 right-3 z-50 lg:hidden"
      >
        <div className="relative mx-auto max-w-[440px]">
          {/* FLOATING CREAM BAR */}
          <div className="pointer-events-none absolute inset-0 rounded-[22px] border border-[#E9DCC8] bg-[#FFFCF7]/95 shadow-[0_8px_28px_rgba(73,61,80,0.17)] backdrop-blur-xl" />

          {/* MOVING ACTIVE CIRCLE */}
          {activeIndex >= 0 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-[12px] z-10 flex h-[48px] w-[48px] items-center justify-center transition-[left] duration-300 ease-in-out motion-reduce:transition-none"
              style={{
                left: `calc((100% - 16px) * ${
                  (activeIndex + 0.5) / navigationItems.length
                } + 8px)`,
                transform: "translateX(-50%)",
              }}
            >
              <div className="flex h-[48px] w-[48px] items-center justify-center rounded-full border-[3px] border-[#E7A83D] bg-[#493D50] text-[#FFF8EC] shadow-[0_4px_10px_rgba(73,61,80,0.20)]">
                {(() => {
                  const ActiveIcon =
                    navigationItems[activeIndex].icon;

                  return (
                    <ActiveIcon
                      size={21}
                      strokeWidth={2.2}
                    />
                  );
                })()}
              </div>
            </div>
          )}

          {/* NAVIGATION ITEMS */}
          <div className="relative grid grid-cols-4 gap-1 px-2">
            {navigationItems.map((item, index) => {
              const Icon = item.icon;
              const isActive = index === activeIndex;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end
                  aria-label={item.label}
                  className="group relative flex h-[65px] min-w-0 flex-col items-center justify-end pb-3 transition-transform duration-200 active:scale-95 focus-visible:rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#603D59]"
                >
                  {/* INACTIVE ICON */}
                  <span
                    className={`absolute top-[12px] flex h-[26px] w-[26px] items-center justify-center transition-all duration-200 ${
                      isActive
                        ? "scale-75 opacity-0"
                        : "scale-100 text-[#8D857C] opacity-100 group-hover:-translate-y-0.5 group-hover:text-[#603D59]"
                    }`}
                  >
                    <Icon
                      size={21}
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  </span>

                  {/* NAVIGATION LABEL */}
                  <span
                    className={`whitespace-nowrap text-center text-[9px] leading-tight transition-colors duration-300 ${
                      isActive
                        ? "font-bold text-[#493D50]"
                        : "font-medium text-[#8D857C] group-hover:font-semibold group-hover:text-[#603D59]"
                    }`}
                  >
                    {item.label}
                  </span>
                </NavLink>
              );
            })}
          </div>
        </div>
      </nav>
    </>
  );
}
