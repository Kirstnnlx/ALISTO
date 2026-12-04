import { useEffect, useMemo, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";

import AlistoLogo from "../AlistoLogo";

import {
  Bell,
  CalendarClock,
  CheckCheck,
  ClipboardList,
  FilePlus2,
  House,
  LogOut,
  Megaphone,
  PackageCheck,
  UserCheck,
  UserRound,
} from "lucide-react";

import { signOut } from "../../lib/services/auth";
import { supabase } from "../../lib/supabase";
import {
  fetchFarmerNotifications,
  markAllFarmerNotificationsRead,
  markNotificationRead,
  subscribeToFarmerNotifications,
  type FarmerNotification,
  type NotificationCategory,
} from "../../lib/services/notifications";

type NavigationItem = {
  label: string;
  path: string;
  icon: typeof House;
};

const navigationItems: NavigationItem[] = [
  {
    label: "Home",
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

function formatRelativeTime(isoDate: string): string {
  const timestamp = new Date(isoDate).getTime();
  if (Number.isNaN(timestamp)) return "";

  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSeconds < 60) return "Ngayon lang";

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return new Date(isoDate).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
  });
}

function CategoryIcon({ category }: { category: NotificationCategory }) {
  switch (category) {
    case "expert_assigned":
      return <UserCheck size={16} strokeWidth={2} aria-hidden="true" />;
    case "revisit":
      return <CalendarClock size={16} strokeWidth={2} aria-hidden="true" />;
    case "resource":
      return <PackageCheck size={16} strokeWidth={2} aria-hidden="true" />;
    case "bulletin":
      return <Megaphone size={16} strokeWidth={2} aria-hidden="true" />;
    case "report_status":
    default:
      return <ClipboardList size={16} strokeWidth={2} aria-hidden="true" />;
  }
}

export default function FarmerNavigation() {
  const navigate = useNavigate();
  const location = useLocation();

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<FarmerNotification[]>([]);
  const [isLoadingNotifs, setIsLoadingNotifs] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [filterMode, setFilterMode] = useState<"all" | "unread">("all");

  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const activeIndex = navigationItems.findIndex(
    (item) =>
      location.pathname === item.path ||
      location.pathname.startsWith(`${item.path}/`),
  );

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.read_at).length,
    [notifications],
  );

  const visibleNotifications = useMemo(() => {
    if (filterMode === "unread") {
      return notifications.filter((item) => !item.read_at);
    }
    return notifications;
  }, [notifications, filterMode]);

  useEffect(() => {
    let isMounted = true;

    async function loadUserAndNotifications() {
      const { data } = await supabase.auth.getUser();
      const currentUserId = data.user?.id ?? null;

      if (!isMounted) return;
      setUserId(currentUserId);

      if (!currentUserId) {
        setNotifications([]);
        return;
      }

      setIsLoadingNotifs(true);
      const result = await fetchFarmerNotifications(currentUserId);
      if (!isMounted) return;

      if (!result.error) {
        setNotifications(result.data);
      }
      setIsLoadingNotifs(false);
    }

    void loadUserAndNotifications();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        const nextUserId = session?.user?.id ?? null;
        setUserId(nextUserId);
        if (!nextUserId) {
          setNotifications([]);
          setIsOpen(false);
        }
      },
    );

    return () => {
      isMounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!userId) return;

    let active = true;
    void fetchFarmerNotifications(userId).then((result) => {
      if (active && !result.error) {
        setNotifications(result.data);
      }
    });

    const unsubscribe = subscribeToFarmerNotifications(userId, {
      onInsert: (incoming) => {
        setNotifications((prev) => {
          if (prev.some((item) => item.id === incoming.id)) return prev;
          return [incoming, ...prev].slice(0, 25);
        });
      },
      onUpdate: (updated) => {
        setNotifications((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item)),
        );
      },
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [userId]);

  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  async function handleNotificationClick(item: FarmerNotification) {
    if (!item.read_at) {
      const readTimestamp = new Date().toISOString();
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === item.id ? { ...n, read_at: readTimestamp } : n,
        ),
      );
      await markNotificationRead(item.id);
    }

    setIsOpen(false);

    if (item.report_id) {
      navigate("/farmer/reports", {
        state: { highlightReportId: item.report_id },
      });
    } else if (item.bulletin_id) {
      navigate("/farmer/dashboard", {
        state: { highlightBulletinId: item.bulletin_id },
      });
    }
  }

  async function handleMarkAllRead() {
    if (unreadCount === 0 || isMarkingAll) return;

    setIsMarkingAll(true);
    const readTimestamp = new Date().toISOString();
    setNotifications((prev) =>
      prev.map((n) => (n.read_at ? n : { ...n, read_at: readTimestamp })),
    );

    await markAllFarmerNotificationsRead();
    setIsMarkingAll(false);
  }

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
        <div className="mx-auto flex max-w-362.5 items-center justify-between gap-3">
          {/* OFFICIAL ALIS'TO LOGO */}
          <NavLink
            to="/farmer/dashboard"
            onClick={() => setIsOpen(false)}
            aria-label="ALIS'TO Dashboard"
            className="flex min-w-0 items-center transition-opacity duration-200 hover:opacity-85"
          >
            <AlistoLogo
              width={125}
              className="w-31.25 sm:w-38.75 lg:w-[175px]"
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
                  onClick={() => setIsOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-semibold transition-all duration-300 ease-out focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-[#603D59] ${
                      isActive
                        ? "bg-[#603D59] text-white shadow-[0_5px_15px_rgba(73,61,80,0.22)]"
                        : "text-alisto-primary hover:-translate-y-0.5 hover:bg-[#FFF1D3]"
                    }`
                  }
                >
                  <Icon size={17} strokeWidth={1.9} aria-hidden="true" />

                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* RIGHT-SIDE CONTROLS */}
          <div className="flex shrink-0 items-center gap-2">
            {/* NOTIFICATIONS BELL + POPOVER */}
            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                aria-expanded={isOpen}
                aria-haspopup="menu"
                aria-label={
                  unreadCount > 0
                    ? `Mga abiso (${unreadCount} hindi pa nababasa)`
                    : "Mga abiso"
                }
                title="Mga abiso"
                className="relative flex h-11 w-11 items-center justify-center rounded-full border border-[#E9DCC8] bg-[#FFFCF7]/85 text-alisto-primary backdrop-blur-sm transition-all duration-200 hover:bg-[#FFF1D3] hover:shadow-md active:scale-95 focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-[#603D59]"
              >
                <Bell size={21} strokeWidth={1.8} />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex min-w-5 h-5 items-center justify-center rounded-full bg-[#603D59] px-1 text-[10px] font-bold leading-none text-white ring-2 ring-[#FFFCF7]">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              {isOpen && (
                <div
                  role="menu"
                  aria-label="Listahan ng mga abiso"
                  className="fixed inset-x-3 top-20 z-[70] mx-auto flex max-h-[calc(100dvh-12.5rem)] w-auto max-w-sm flex-col overflow-hidden rounded-2xl border border-[#E9DCC8] bg-[#FFFCF7] shadow-[0_14px_36px_rgba(73,61,80,0.22)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-13 sm:mx-0 sm:max-h-[calc(100dvh-6rem)] sm:w-96 sm:max-w-none"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE4D4] px-4 py-3">
                    <div className="min-w-0">
                      <h2 className="text-sm font-bold text-alisto-primary">
                        Mga Update
                      </h2>
                      <p className="text-[11px] text-[#7D746B]">
                        {unreadCount > 0
                          ? `${unreadCount} bagong update para sa 'yo`
                          : "Walang bagong unread na update"}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      disabled={unreadCount === 0 || isMarkingAll}
                      className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold text-[#603D59] transition-colors hover:bg-[#FFF1D3] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <CheckCheck size={14} aria-hidden="true" />
                      <span>Basahin lahat</span>
                    </button>
                  </div>

                  {/* FILTER TABS: LAHAT / UNREAD */}
                  <div
                    role="tablist"
                    aria-label="I-filter ang mga update"
                    className="flex shrink-0 items-center gap-1.5 border-b border-[#EFE4D4] bg-[#FAF4E8]/70 px-4 py-2"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={filterMode === "all"}
                      onClick={() => setFilterMode("all")}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                        filterMode === "all"
                          ? "bg-[#603D59] text-white"
                          : "text-[#6F655B] hover:bg-[#FFF1D3] hover:text-alisto-primary"
                      }`}
                    >
                      Lahat ({notifications.length})
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={filterMode === "unread"}
                      onClick={() => setFilterMode("unread")}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                        filterMode === "unread"
                          ? "bg-[#603D59] text-white"
                          : "text-[#6F655B] hover:bg-[#FFF1D3] hover:text-alisto-primary"
                      }`}
                    >
                      <span>Bago</span>
                      {unreadCount > 0 && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                            filterMode === "unread"
                              ? "bg-white/20 text-white"
                              : "bg-[#E7A83D]/25 text-[#603D59]"
                          }`}
                        >
                          {unreadCount}
                        </span>
                      )}
                    </button>
                  </div>

                  <div className="min-h-0 flex-1 divide-y divide-[#F4ECE0] overflow-y-auto sm:max-h-96">
                    {isLoadingNotifs ? (
                      <div className="px-4 py-8 text-center text-xs text-[#7D746B]">
                        Kinukuha ang mga update...
                      </div>
                    ) : visibleNotifications.length === 0 ? (
                      <div className="px-4 py-8 text-center">
                        <p className="text-xs font-semibold text-alisto-primary">
                          {filterMode === "unread"
                            ? "Walang unread na update sa ngayon"
                            : "Wala pang update sa ngayon"}
                        </p>
                        <p className="mt-1 text-[11px] text-[#7D746B]">
                          {filterMode === "unread"
                            ? "Nabasa mo na lahat ng bagong updates."
                            : "Dito lalabas ang updates sa ulat mo at mga bulletin."}
                        </p>
                        {filterMode === "unread" && notifications.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setFilterMode("all")}
                            className="mt-2.5 rounded-full bg-[#FFF1D3] px-3 py-1 text-[11px] font-semibold text-[#603D59] transition-colors hover:bg-[#FDE6B8]"
                          >
                            Tingnan lahat ({notifications.length})
                          </button>
                        )}
                      </div>
                    ) : (
                      visibleNotifications.map((item) => {
                        const isUnread = !item.read_at;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="menuitem"
                            onClick={() => void handleNotificationClick(item)}
                            className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FFF8EC] ${
                              isUnread ? "bg-[#FFF4DC]/65" : "bg-[#FFFCF7]"
                            }`}
                          >
                            <div
                              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                                isUnread
                                  ? "bg-[#603D59] text-white"
                                  : "bg-[#F3E9D8] text-[#603D59]"
                              }`}
                            >
                              <CategoryIcon category={item.category} />
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <p
                                  className={`text-xs leading-snug text-alisto-primary ${
                                    isUnread ? "font-bold" : "font-semibold"
                                  }`}
                                >
                                  {item.title}
                                </p>
                                <span className="shrink-0 text-[10px] text-[#8D857C]">
                                  {formatRelativeTime(item.created_at)}
                                </span>
                              </div>

                              <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[#5C534A]">
                                {item.body}
                              </p>

                              {item.barangay && (
                                <span className="mt-1 inline-block rounded-full bg-[#F5ECE0] px-2 py-0.5 text-[10px] font-medium text-[#6F655B]">
                                  Brgy. {item.barangay}
                                </span>
                              )}
                            </div>

                            {isUnread && (
                              <span
                                aria-label="Hindi pa nababasa"
                                className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#E7A83D]"
                              />
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* LOGOUT */}
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              aria-label={isLoggingOut ? "Nagla-logout..." : "Mag-logout"}
              title="Mag-logout"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E9DCC8] bg-[#FFFCF7]/75 text-alisto-primary backdrop-blur-sm transition-all duration-200 hover:bg-[#FFF1D3] hover:shadow-md active:scale-95 focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-[#603D59] disabled:cursor-wait disabled:opacity-60"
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
        <div className="relative mx-auto max-w-110">
          {/* FLOATING CREAM BAR */}
          <div className="pointer-events-none absolute inset-0 rounded-[22px] border border-[#E9DCC8] bg-[#FFFCF7]/95 shadow-[0_8px_28px_rgba(73,61,80,0.17)] backdrop-blur-xl" />

          {/* MOVING ACTIVE CIRCLE */}
          {activeIndex >= 0 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-3 z-10 flex h-12 w-12 items-center justify-center transition-[left] duration-300 ease-in-out motion-reduce:transition-none"
              style={{
                left: `calc((100% - 16px) * ${
                  (activeIndex + 0.5) / navigationItems.length
                } + 8px)`,
                transform: "translateX(-50%)",
              }}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full border-[3px] border-[#E7A83D] bg-alisto-primary text-[#FFF8EC] shadow-[0_4px_10px_rgba(73,61,80,0.20)]">
                {(() => {
                  const ActiveIcon = navigationItems[activeIndex].icon;

                  return <ActiveIcon size={21} strokeWidth={2.2} />;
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
                  onClick={() => setIsOpen(false)}
                  aria-label={item.label}
                  className="group relative flex h-16.25 min-w-0 flex-col items-center justify-end pb-3 transition-transform duration-200 active:scale-95 focus-visible:rounded-lg focus-visible:outline focus-visible:outline-[#603D59]"
                >
                  {/* INACTIVE ICON */}
                  <span
                    className={`absolute top-3 flex h-6.5 w-6.5 items-center justify-center transition-all duration-200 ${
                      isActive
                        ? "scale-75 opacity-0"
                        : "scale-100 text-[#8D857C] opacity-100 group-hover:-translate-y-0.5 group-hover:text-[#603D59]"
                    }`}
                  >
                    <Icon size={21} strokeWidth={1.8} aria-hidden="true" />
                  </span>

                  {/* NAVIGATION LABEL */}
                  <span
                    className={`whitespace-nowrap text-center text-[9px] leading-tight transition-colors duration-300 ${
                      isActive
                        ? "font-bold text-alisto-primary"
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