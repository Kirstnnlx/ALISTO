import { useEffect, useMemo, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";

import AlistoLogo from "../AlistoLogo";

import {
  Bell,
  CalendarClock,
  CheckCheck,
  ChevronRight,
  ClipboardList,
  FilePlus2,
  House,
  MapPin,
  Megaphone,
  PackageCheck,
  UserCheck,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

import {
  fetchFarmerNotifications,
  markAllFarmerNotificationsRead,
  markNotificationRead,
  subscribeToFarmerNotifications,
  type FarmerNotification,
  type NotificationCategory,
} from "../../lib/services/notifications";

/* =========================================
   NAVIGATION ITEMS
========================================= */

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

const OCVAS_LOGO_PATH = "/images/office/OCVAS-logo.png";

/* =========================================
   NOTIFICATION CATEGORY STYLES
========================================= */

type NotificationMeta = {
  Icon: LucideIcon;
  label: string;
  color: string;
};

function getNotificationMeta(category: NotificationCategory): NotificationMeta {
  switch (category) {
    case "bulletin":
      return {
        Icon: Megaphone,
        label: "Abiso ng OCVAS",
        color: "#C62828",
      };

    case "expert_assigned":
      return {
        Icon: UserCheck,
        label: "Naitalagang Eksperto",
        color: "#397DA8",
      };

    case "revisit":
      return {
        Icon: CalendarClock,
        label: "Nakatakdang Pagbisita",
        color: "#B57928",
      };

    case "resource":
      return {
        Icon: PackageCheck,
        label: "Tulong sa Sakahan",
        color: "#527C35",
      };

    case "report_status":
    default:
      return {
        Icon: ClipboardList,
        label: "Update sa Ulat",
        color: "#694A79",
      };
  }
}

/* =========================================
   NOTIFICATION TIME FORMATTING

   Short and compact timestamps:
   5m ago, 8h ago, 2d ago
========================================= */

function formatRelativeTime(isoDate: string): string {
  const timestamp = new Date(isoDate).getTime();

  if (Number.isNaN(timestamp)) return "";

  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));

  if (diffSeconds < 60) {
    return "Ngayon lang";
  }

  const diffMinutes = Math.floor(diffSeconds / 60);

  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);

  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }

  const diffDays = Math.floor(diffHours / 24);

  if (diffDays < 7) {
    return `${diffDays}d ago`;
  }

  return new Date(isoDate).toLocaleDateString("fil-PH", {
    month: "short",
    day: "numeric",
    timeZone: "Asia/Manila",
  });
}

/* =========================================
   INDIVIDUAL NOTIFICATION ITEM
========================================= */

function NotificationItem({
  item,
  onClick,
}: {
  item: FarmerNotification;
  onClick: () => void;
}) {
  const isUnread = !item.read_at;

  const { Icon, label, color } = getNotificationMeta(item.category);

  const relativeTime = formatRelativeTime(item.created_at);

  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        group relative flex w-full
        cursor-pointer items-start
        gap-3 px-4 py-3.5
        text-left transition-colors
        duration-200
        hover:bg-[#F7F3EF]
        focus-visible:outline
        focus-visible:outline-2
        focus-visible:-outline-offset-2
        focus-visible:outline-alisto-primary
        ${isUnread ? "bg-[#FFF8F4]" : "bg-white"}
      `}
    >
      {/* UNREAD LEFT ACCENT */}

      {isUnread && (
        <span
          aria-hidden="true"
          className="
            absolute bottom-0 left-0 top-0
            w-[3px] bg-[#C62828]
          "
        />
      )}

      {/* =====================================
          SOLID CIRCULAR CATEGORY ICON
      ===================================== */}

      <div
        style={{
          backgroundColor: color,
          color: "#FFFFFF",
        }}
        className="
          mt-0.5 flex h-10 w-10 shrink-0
          items-center justify-center
          rounded-full
          sm:h-11 sm:w-11
        "
      >
        <Icon
          size={20}
          strokeWidth={2.1}
          color="#FFFFFF"
          style={{
            color: "#FFFFFF",
            stroke: "#FFFFFF",
          }}
          aria-hidden="true"
        />
      </div>

      {/* =====================================
          NOTIFICATION CONTENT
      ===================================== */}

      <div className="min-w-0 flex-1">
        {/* CATEGORY, TIMESTAMP AND UNREAD INDICATOR */}

        <div className="flex items-center justify-between gap-2">
          <span
            style={{
              color,
              fontWeight: 700,
            }}
            className="
      text-[10px]
      uppercase tracking-[0.045em]
      leading-snug
      sm:text-[11px]
    "
          >
            {label}
          </span>

          <div className="flex shrink-0 items-center gap-2">
            {relativeTime && (
              <span
                className="
          whitespace-nowrap
          text-[10px]
          font-normal
          text-[#857C73]
          sm:text-[11px]
        "
              >
                {relativeTime}
              </span>
            )}

            {isUnread && (
              <span
                aria-label="Hindi pa nababasa"
                className="
          h-2 w-2 shrink-0
          rounded-full bg-[#C62828]
        "
              />
            )}
          </div>
        </div>

        {/* NOTIFICATION TITLE */}

        <p
          className={`
            mt-1 wrap-break-word
            text-[13px] leading-[1.4]
            text-alisto-primary
            sm:text-[14px]
            ${isUnread ? "font-bold" : "font-semibold"}
          `}
        >
          {item.title}
        </p>

        {/* MESSAGE PREVIEW */}

        {item.body && (
          <p
            className="
              mt-1.5 line-clamp-2
              wrap-break-word
              text-[12px] leading-relaxed
              text-alisto-earth
              sm:text-[13px]
            "
          >
            {item.body}
          </p>
        )}

        {/* ===================================
            LOCATION, TIME AND ARROW
        =================================== */}

        <div className="mt-2 flex items-end justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            {/* BARANGAY */}

            {item.barangay && (
              <span
                className="
                  inline-flex min-w-0
                  items-center gap-1
                  text-[11px] font-medium
                  text-alisto-earth
                "
              >
                <MapPin
                  size={13}
                  strokeWidth={2.2}
                  color="#C62828"
                  style={{
                    color: "#C62828",
                    stroke: "#C62828",
                  }}
                  className="shrink-0"
                  aria-hidden="true"
                />

                <span className="wrap-break-word">Brgy. {item.barangay}</span>
              </span>
            )}
          </div>

          {/* NAVIGATION ARROW */}

          {(item.report_id || item.bulletin_id) && (
            <ChevronRight
              size={17}
              strokeWidth={1.8}
              className="
                shrink-0 text-alisto-primary
                transition-transform
                duration-200
                group-hover:translate-x-0.5
              "
              aria-hidden="true"
            />
          )}
        </div>
      </div>
    </button>
  );
}

/* =========================================
   FARMER NAVIGATION
========================================= */

export default function FarmerNavigation() {
  const navigate = useNavigate();
  const location = useLocation();

  const [userId, setUserId] = useState<string | null>(null);

  const [notifications, setNotifications] = useState<FarmerNotification[]>([]);

  const [isLoadingNotifs, setIsLoadingNotifs] = useState(false);

  const [isOpen, setIsOpen] = useState(false);

  const [isMarkingAll, setIsMarkingAll] = useState(false);

  const [filterMode, setFilterMode] = useState<"all" | "unread">("all");

  const dropdownRef = useRef<HTMLDivElement | null>(null);

  /* =========================================
     ACTIVE NAVIGATION TAB
  ========================================= */

  const activeIndex = navigationItems.findIndex(
    (item) =>
      location.pathname === item.path ||
      location.pathname.startsWith(`${item.path}/`),
  );

  /* =========================================
     NOTIFICATION COUNTS AND FILTERS
  ========================================= */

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

  /* =========================================
     LOAD USER AND NOTIFICATIONS
  ========================================= */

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

  /* =========================================
     REAL-TIME NOTIFICATIONS
  ========================================= */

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
          if (prev.some((item) => item.id === incoming.id)) {
            return prev;
          }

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

  /* =========================================
     CLOSE NOTIFICATION DROPDOWN
  ========================================= */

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

  /* =========================================
     OPEN NOTIFICATION
  ========================================= */

  async function handleNotificationClick(item: FarmerNotification) {
    if (!item.read_at) {
      const readTimestamp = new Date().toISOString();

      setNotifications((prev) =>
        prev.map((n) =>
          n.id === item.id
            ? {
                ...n,
                read_at: readTimestamp,
              }
            : n,
        ),
      );

      await markNotificationRead(item.id);
    }

    setIsOpen(false);

    if (item.report_id) {
      navigate("/farmer/reports", {
        state: {
          highlightReportId: item.report_id,
        },
      });
    } else if (item.bulletin_id) {
      navigate("/farmer/dashboard", {
        state: {
          highlightBulletinId: item.bulletin_id,
        },
      });
    }
  }

  /* =========================================
     MARK ALL NOTIFICATIONS AS READ
  ========================================= */

  async function handleMarkAllRead() {
    if (unreadCount === 0 || isMarkingAll) {
      return;
    }

    setIsMarkingAll(true);

    const readTimestamp = new Date().toISOString();

    setNotifications((prev) =>
      prev.map((n) =>
        n.read_at
          ? n
          : {
              ...n,
              read_at: readTimestamp,
            },
      ),
    );

    try {
      await markAllFarmerNotificationsRead();
    } finally {
      setIsMarkingAll(false);
    }
  }

  /* =========================================
     MAIN INTERFACE
  ========================================= */

  return (
    <>
      {/* =====================================
          TOP NAVIGATION
      ===================================== */}

      <header className="relative z-50 w-full pl-3 pr-5 pt-5 sm:px-10 lg:px-16">
        <div className="mx-auto flex max-w-362.5 items-center justify-between gap-3">
          {/* =================================
              OFFICIAL OCVAS AND ALIS'TO LOGOS
          ================================= */}

          <NavLink
            to="/farmer/dashboard"
            onClick={() => setIsOpen(false)}
            aria-label="OCVAS at ALIS'TO — Home"
            className="
              flex min-w-0 items-center gap-1
              transition-opacity duration-200
              hover:opacity-85
            "
          >
            {/* OCVAS LOGO */}

            <div
              className="
                relative flex
                h-11 w-[48px] shrink-0
                items-center justify-center
                overflow-hidden
                sm:h-12 sm:w-[56px]
              "
            >
              <img
                src={OCVAS_LOGO_PATH}
                alt="OCVAS"
                className="
                  absolute left-1/2 top-1/2
                  w-[80px] max-w-none
                  -translate-x-1/2
                  -translate-y-1/2
                  object-contain
                  sm:w-[92px]
                "
              />
            </div>

            {/* LOGO SEPARATOR */}

            <span
              aria-hidden="true"
              className="
                h-7 w-px shrink-0
                bg-[#C9B9A3]
              "
            />

            {/* ALIS'TO LOGO */}

            <AlistoLogo
              width={125}
              className="
                w-31.25
                sm:w-38.75
                lg:w-[135px]
                xl:w-[175px]
              "
            />
          </NavLink>

          {/* =================================
              DESKTOP NAVIGATION
          ================================= */}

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
                    `flex items-center gap-2
                    rounded-full px-4 py-2.5
                    text-[13px] font-semibold
                    transition-all duration-300 ease-out
                    focus-visible:outline
                    focus-visible:outline-offset-2
                    focus-visible:outline-[#603D59]
                    ${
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

          {/* =================================
              RIGHT-SIDE CONTROLS
          ================================= */}

          <div className="flex shrink-0 items-center">
            <div ref={dropdownRef} className="relative">
              {/* NOTIFICATION BELL */}

              <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                aria-expanded={isOpen}
                aria-controls={isOpen ? "farmer-notification-panel" : undefined}
                aria-label={
                  unreadCount > 0
                    ? `Mga abiso (${unreadCount} hindi pa nababasa)`
                    : "Mga abiso"
                }
                title="Mga abiso"
                className="
                  relative flex h-11 w-11
                  cursor-pointer
                  items-center justify-center
                  rounded-full
                  border border-[#E9DCC8]
                  bg-[#FFFCF7]/85
                  text-alisto-primary
                  backdrop-blur-sm
                  transition-all duration-200
                  hover:bg-[#FFF1D3]
                  hover:shadow-md
                  active:scale-95
                  focus-visible:outline
                  focus-visible:outline-offset-2
                  focus-visible:outline-[#603D59]
                "
              >
                <Bell size={21} strokeWidth={1.8} aria-hidden="true" />

                {/* RED UNREAD COUNT */}

                {unreadCount > 0 && (
                  <span
                    style={{
                      backgroundColor: "#C62828",
                      color: "#FFFFFF",
                    }}
                    className="
                      absolute -right-1 -top-1
                      flex h-5 min-w-5
                      items-center justify-center
                      rounded-full px-1
                      text-[10px] font-bold
                      leading-none
                      ring-2 ring-white
                    "
                  >
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              {/* =================================
                  NOTIFICATION PANEL
              ================================= */}

              {isOpen && (
                <div
                  id="farmer-notification-panel"
                  role="region"
                  aria-labelledby="notification-panel-title"
                  className="
                    fixed inset-x-3 top-20
                    z-[70] mx-auto
                    flex w-auto max-w-sm
                    max-h-[calc(100dvh-12rem)]
                    flex-col overflow-hidden
                    rounded-[16px]
                    border border-[#DDD3C9]
                    bg-white
                    shadow-[0_16px_45px_rgba(73,61,80,0.20)]
                    sm:absolute
                    sm:inset-x-auto
                    sm:right-0 sm:top-14
                    sm:mx-0
                    sm:w-[420px]
                    sm:max-w-none
                    sm:max-h-[min(580px,calc(100dvh-7rem))]
                  "
                >
                  {/* =============================
                      NOTIFICATION PANEL HEADER
                  ============================= */}

                  <header className="shrink-0 bg-white px-4 pb-3 pt-4 sm:px-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h2
                          id="notification-panel-title"
                          className="
                            font-display
                            text-[20px]
                            font-extrabold
                            leading-tight
                            tracking-tight
                            text-alisto-primary
                            sm:text-[22px]
                          "
                        >
                          Mga Abiso
                        </h2>

                        <p
                          aria-live="polite"
                          className="
                            mt-1 text-[12px]
                            leading-snug
                            text-alisto-earth
                          "
                        >
                          {unreadCount > 0
                            ? `May ${unreadCount} bagong abiso para sa iyo.`
                            : "Walang bagong abiso sa ngayon."}
                        </p>
                      </div>

                      {/* CLOSE PANEL */}

                      <button
                        type="button"
                        onClick={() => setIsOpen(false)}
                        aria-label="Isara ang mga abiso"
                        className="
                          flex h-8 w-8 shrink-0
                          cursor-pointer
                          items-center justify-center
                          rounded-full
                          text-alisto-muted
                          transition-colors
                          hover:bg-[#F1ECE7]
                          hover:text-alisto-primary
                        "
                      >
                        <X size={19} strokeWidth={1.9} aria-hidden="true" />
                      </button>
                    </div>

                    {/* ===========================
                        COMPACT FILTER BUTTONS
                    =========================== */}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5">
                      <div
                        role="group"
                        aria-label="I-filter ang mga abiso"
                        className="flex items-center gap-1.5"
                      >
                        {/* LAHAT */}

                        <button
                          type="button"
                          aria-pressed={filterMode === "all"}
                          onClick={() => setFilterMode("all")}
                          style={{
                            fontSize: "12px",
                            fontWeight: 600,
                            lineHeight: "16px",
                          }}
                          className={`
                            inline-flex
                            min-h-[32px]
                            cursor-pointer
                            items-center justify-center
                            whitespace-nowrap
                            rounded-[8px] border
                            px-2.5 py-1
                            transition-colors
                            ${
                              filterMode === "all"
                                ? "border-alisto-primary bg-alisto-primary text-white"
                                : "border-[#E2DAD1] bg-white text-alisto-earth hover:bg-[#F7F3EF]"
                            }
                          `}
                        >
                          Lahat ({notifications.length})
                        </button>

                        {/* BAGO */}

                        <button
                          type="button"
                          aria-pressed={filterMode === "unread"}
                          onClick={() => setFilterMode("unread")}
                          style={{
                            fontSize: "12px",
                            fontWeight: 600,
                            lineHeight: "16px",
                          }}
                          className={`
                            inline-flex
                            min-h-[32px]
                            cursor-pointer
                            items-center justify-center
                            gap-1
                            whitespace-nowrap
                            rounded-[8px] border
                            px-2.5 py-1
                            transition-colors
                            ${
                              filterMode === "unread"
                                ? "border-alisto-primary bg-alisto-primary text-white"
                                : "border-[#E2DAD1] bg-white text-alisto-earth hover:bg-[#F7F3EF]"
                            }
                          `}
                        >
                          Bago
                          {unreadCount > 0 && (
                            <span
                              style={{
                                fontSize: "11px",
                                fontWeight: 700,
                                lineHeight: "16px",
                              }}
                              className={
                                filterMode === "unread"
                                  ? "text-white"
                                  : "text-[#C62828]"
                              }
                            >
                              ({unreadCount})
                            </span>
                          )}
                        </button>
                      </div>

                      {/* BASAHIN LAHAT */}

                      <button
                        type="button"
                        onClick={() => void handleMarkAllRead()}
                        disabled={unreadCount === 0 || isMarkingAll}
                        style={{
                          color: "#4A6A22",
                          fontSize: "11px",
                          fontWeight: 600,
                          lineHeight: "16px",
                        }}
                        className="
                          inline-flex min-h-[32px]
                          shrink-0 cursor-pointer
                          items-center justify-center
                          gap-1 rounded-[7px]
                          whitespace-nowrap
                          px-1.5 py-1
                          transition-colors
                          hover:bg-[#F0F5E8]
                          disabled:cursor-not-allowed
                          disabled:opacity-40
                        "
                      >
                        <CheckCheck
                          size={14}
                          strokeWidth={2}
                          className="shrink-0"
                          aria-hidden="true"
                        />

                        {isMarkingAll ? "Sandali..." : "Basahin lahat"}
                      </button>
                    </div>
                  </header>

                  {/* HEADER DIVIDER */}

                  <div className="h-px shrink-0 bg-[#E9E2DA]" />

                  {/* =============================
                      SCROLLABLE NOTIFICATION LIST
                  ============================= */}

                  <div
                    className="
                      min-h-0 flex-1
                      divide-y divide-[#EDE7E0]
                      overflow-y-auto
                      overscroll-contain
                      bg-white
                      sm:max-h-[430px]
                    "
                  >
                    {/* LOADING STATE */}

                    {isLoadingNotifs ? (
                      <div
                        role="status"
                        className="
                          flex flex-col
                          items-center justify-center
                          gap-3 px-4 py-10
                          text-center
                        "
                      >
                        <div
                          aria-hidden="true"
                          className="
                            h-6 w-6
                            animate-spin
                            rounded-full
                            border-2
                            border-[#E5D9CE]
                            border-t-alisto-primary
                          "
                        />

                        <p className="text-[12px] text-alisto-earth">
                          Kinukuha ang mga abiso...
                        </p>
                      </div>
                    ) : visibleNotifications.length === 0 ? (
                      /* =========================
                          EMPTY STATE
                      ========================= */

                      <div
                        className="
                          flex flex-col
                          items-center justify-center
                          px-5 py-10
                          text-center
                        "
                      >
                        {/* EMPTY STATE ICON */}

                        <div
                          className="
                            flex h-14 w-14
                            items-center justify-center
                            rounded-full
                            bg-[#A69A8D]
                            text-white
                          "
                        >
                          {filterMode === "unread" ? (
                            <CheckCheck
                              size={26}
                              strokeWidth={1.8}
                              aria-hidden="true"
                            />
                          ) : (
                            <Bell
                              size={26}
                              strokeWidth={1.8}
                              aria-hidden="true"
                            />
                          )}
                        </div>

                        {/* EMPTY STATE HEADING */}

                        <p
                          className="
                            mt-4 font-display
                            text-[15px] font-bold
                            text-alisto-primary
                          "
                        >
                          {filterMode === "unread"
                            ? "Wala nang bagong abiso"
                            : "Wala pang abiso"}
                        </p>

                        {/* EMPTY STATE DESCRIPTION */}

                        <p
                          className="
                            mt-1.5 max-w-[240px]
                            text-[12px]
                            leading-relaxed
                            text-alisto-earth
                          "
                        >
                          {filterMode === "unread"
                            ? "Nabasa mo na ang lahat ng abiso."
                            : "Dito makikita ang mga update sa iyong ulat at mga abiso ng OCVAS."}
                        </p>

                        {/* VIEW ALL */}

                        {filterMode === "unread" &&
                          notifications.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setFilterMode("all")}
                              className="
                                mt-4 inline-flex
                                min-h-[36px]
                                cursor-pointer
                                items-center
                                justify-center gap-1.5
                                rounded-[8px]
                                border border-[#C9B9A3]
                                bg-white px-3 py-1.5
                                text-[12px]
                                font-semibold
                                text-alisto-primary
                                transition-colors
                                hover:bg-[#F7F3EF]
                              "
                            >
                              Tingnan lahat
                              <ChevronRight size={15} aria-hidden="true" />
                            </button>
                          )}
                      </div>
                    ) : (
                      /* =========================
                          INDIVIDUAL NOTIFICATIONS
                      ========================= */

                      visibleNotifications.map((item) => (
                        <NotificationItem
                          key={item.id}
                          item={item}
                          onClick={() => void handleNotificationClick(item)}
                        />
                      ))
                    )}
                  </div>

                  {/* =============================
                      PANEL FOOTER
                  ============================= */}

                  {visibleNotifications.length > 0 && !isLoadingNotifs && (
                    <footer
                      className="
                          shrink-0
                          border-t border-[#E9E2DA]
                          bg-white px-4 py-2.5
                          text-center
                        "
                    >
                      <p
                        className="
                            text-[10px]
                            font-medium
                            text-alisto-muted
                            sm:text-[11px]
                          "
                      >
                        {visibleNotifications.length}{" "}
                        {filterMode === "unread" ? "bagong abiso" : "abiso"}
                      </p>
                    </footer>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* =====================================
          MOBILE / TABLET BOTTOM NAVIGATION

          Existing design retained.
      ===================================== */}

      <nav
        aria-label="Nabigasyon sa mobile"
        className="
          fixed bottom-3 left-3 right-3
          z-50 lg:hidden
        "
      >
        <div className="relative mx-auto max-w-110">
          {/* FLOATING CREAM BAR */}

          <div
            className="
              pointer-events-none absolute inset-0
              rounded-[22px]
              border border-[#E9DCC8]
              bg-[#FFFCF7]/95
              shadow-[0_8px_28px_rgba(73,61,80,0.17)]
              backdrop-blur-xl
            "
          />

          {/* =================================
              MOVING ACTIVE CIRCLE
          ================================= */}

          {activeIndex >= 0 && (
            <div
              aria-hidden="true"
              className="
                pointer-events-none
                absolute -top-3 z-10
                flex h-12 w-12
                items-center justify-center
                transition-[left]
                duration-300 ease-in-out
                motion-reduce:transition-none
              "
              style={{
                left: `calc((100% - 16px) * ${
                  (activeIndex + 0.5) / navigationItems.length
                } + 8px)`,
                transform: "translateX(-50%)",
              }}
            >
              <div
                className="
                  flex h-12 w-12
                  items-center justify-center
                  rounded-full
                  border-[3px] border-[#E7A83D]
                  bg-alisto-primary
                  text-[#FFF8EC]
                  shadow-[0_4px_10px_rgba(73,61,80,0.20)]
                "
              >
                {(() => {
                  const ActiveIcon = navigationItems[activeIndex].icon;

                  return <ActiveIcon size={21} strokeWidth={2.2} />;
                })()}
              </div>
            </div>
          )}

          {/* =================================
              BOTTOM NAVIGATION ITEMS
          ================================= */}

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
                  className="
                    group relative flex
                    h-16.25 min-w-0 flex-col
                    items-center justify-end
                    pb-3
                    transition-transform duration-200
                    active:scale-95
                    focus-visible:rounded-lg
                    focus-visible:outline
                    focus-visible:outline-[#603D59]
                  "
                >
                  {/* INACTIVE ICON */}

                  <span
                    className={`
                      absolute top-3
                      flex h-6.5 w-6.5
                      items-center justify-center
                      transition-all duration-200
                      ${
                        isActive
                          ? "scale-75 opacity-0"
                          : "scale-100 text-[#8D857C] opacity-100 group-hover:-translate-y-0.5 group-hover:text-[#603D59]"
                      }
                    `}
                  >
                    <Icon size={21} strokeWidth={1.8} aria-hidden="true" />
                  </span>

                  {/* NAVIGATION LABEL */}

                  <span
                    className={`
                      whitespace-nowrap
                      text-center text-[9px]
                      leading-tight
                      transition-colors duration-300
                      ${
                        isActive
                          ? "font-bold text-alisto-primary"
                          : "font-medium text-[#8D857C] group-hover:font-semibold group-hover:text-[#603D59]"
                      }
                    `}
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
