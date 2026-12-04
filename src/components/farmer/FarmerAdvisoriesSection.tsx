import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Megaphone,
  X,
} from "lucide-react";

import type { OcvasBulletinItem } from "../../lib/services/farmer";

/* =========================================
   TYPES
========================================= */

type FarmerOcvasAdvisoriesSectionProps = {
  bulletins: OcvasBulletinItem[];
  barangay: string | null;
};

type FormattedBlock =
  | { type: "paragraph"; text: string }
  | { type: "list"; items: string[] };

/* =========================================
   COLORS
========================================= */

const ADVISORY_RED = "#C62828";
const BUTTON_GREEN = "#4A6A22";

/* =========================================
   BULLETIN CATEGORY STYLES
========================================= */

function getBulletinBadge(rawType: string): {
  label: string;
  bg: string;
  color: string;
  border: string;
} {
  const normalized = rawType.trim().toLowerCase();

  if (
    normalized.includes("pest") ||
    normalized.includes("disease") ||
    normalized.includes("outbreak") ||
    normalized.includes("peste")
  ) {
    return {
      label: "Babala sa Peste",
      bg: "#FBE9E6",
      color: "#992E22",
      border: "#E9C0B8",
    };
  }

  if (
    normalized.includes("weather") ||
    normalized.includes("typhoon") ||
    normalized.includes("rain") ||
    normalized.includes("panahon") ||
    normalized.includes("bagyo")
  ) {
    return {
      label: "Abiso sa Panahon",
      bg: "#FEF1DC",
      color: "#8D5317",
      border: "#E8CCA2",
    };
  }

  if (
    normalized.includes("resource") ||
    normalized.includes("aid") ||
    normalized.includes("seed") ||
    normalized.includes("tulong") ||
    normalized.includes("ayuda")
  ) {
    return {
      label: "Tulong at Binhi",
      bg: "#EAF3DF",
      color: "#435E1E",
      border: "#C3D8A8",
    };
  }

  return {
    label: "Abiso ng OCVAS",
    bg: "#F5EFE3",
    color: "#6A5037",
    border: "#E1D3BC",
  };
}

/* =========================================
   DATE FORMATTING
========================================= */

function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString("fil-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/* =========================================
   ARTICLE CONTENT FORMATTING
========================================= */

function parseArticleBlocks(rawContent: string): FormattedBlock[] {
  const normalizedText = rawContent
    .replace(/\r\n/g, "\n")
    .replace(/\s+•\s+/g, "\n• ")
    .trim();

  const lines = normalizedText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const blocks: FormattedBlock[] = [];

  let currentList: string[] = [];

  const flushList = () => {
    if (currentList.length > 0) {
      blocks.push({
        type: "list",
        items: currentList,
      });

      currentList = [];
    }
  };

  for (const line of lines) {
    const bulletMatch = line.match(/^(?:•|-|\*)\s+(.*)$/);

    if (bulletMatch) {
      currentList.push(bulletMatch[1].trim());
    } else {
      flushList();

      blocks.push({
        type: "paragraph",
        text: line,
      });
    }
  }

  flushList();

  return blocks;
}

function buildPlainPreview(rawContent: string): string {
  const cleaned = rawContent
    .replace(/\r\n/g, " ")
    .replace(/\s*[•\-*]\s+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (cleaned.length <= 115) return cleaned;

  return `${cleaned.slice(0, 112).trimEnd()}...`;
}

/* =========================================
   FULL ADVISORY MODAL
========================================= */

function AdvisoryModal({
  bulletin,
  barangay,
  onClose,
}: {
  bulletin: OcvasBulletinItem;
  barangay: string | null;
  onClose: () => void;
}) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const dialogRef = useRef<HTMLDivElement>(null);

  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    closeButtonRef.current?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onCloseRef.current();
      }

      if (e.key === "Tab") {
        const elements = dialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], [tabindex="0"]',
        );

        if (!elements?.length) return;

        const first = elements[0];
        const last = elements[elements.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;

      window.removeEventListener("keydown", handleKeyDown);

      previousFocus?.focus();
    };
  }, []);

  const badge = getBulletinBadge(bulletin.bulletinType);

  const blocks = parseArticleBlocks(bulletin.content);

  const formattedDate = formatShortDate(bulletin.createdAt);

  const coverageLabel = bulletin.isCityWide
    ? "Buong Lungsod"
    : barangay
      ? `Brgy. ${barangay}`
      : bulletin.targetBarangays.join(", ");

  const modalContent = (
    <div
      onClick={onClose}
      className="
        fixed inset-0 z-[9999]
        flex items-center justify-center
        bg-[#2A1F2D]/55
        p-3.5 backdrop-blur-[2px]
      "
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="advisory-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="
          flex max-h-[84dvh]
          w-full max-w-[660px]
          flex-col overflow-hidden
          rounded-[18px]
          border border-[#E5D9CE]
          bg-white
          shadow-[0_24px_60px_rgba(42,31,45,0.25)]
        "
      >
        {/* MODAL HEADER */}

        <header
          className="
            flex shrink-0
            items-start justify-between
            gap-3 border-b border-[#EDE5DE]
            px-4 py-4
            sm:px-6 sm:py-5
          "
        >
          <div className="min-w-0 flex-1">
            {/* RED ADVISORY LABEL */}

            <div className="flex flex-wrap items-center gap-2">
              <span
                style={{
                  color: ADVISORY_RED,
                  fontWeight: 700,
                }}
                className="
                  inline-flex items-center
                  gap-2 text-[12px]
                  sm:text-[13px]
                "
              >
                <Megaphone
                  size={19}
                  strokeWidth={2.4}
                  color={ADVISORY_RED}
                  style={{
                    color: ADVISORY_RED,
                    stroke: ADVISORY_RED,
                  }}
                  className="shrink-0"
                  aria-hidden="true"
                />

                {badge.label}
              </span>

              {bulletin.referenceCode && (
                <span className="text-[11px] text-alisto-muted">
                  #{bulletin.referenceCode}
                </span>
              )}
            </div>

            {/* ARTICLE TITLE */}

            <h3
              id="advisory-modal-title"
              className="
                mt-3 font-display
                text-[19px] font-extrabold
                leading-snug tracking-tight
                text-alisto-primary
                sm:text-[23px]
              "
            >
              {bulletin.title}
            </h3>
          </div>

          {/* CLOSE BUTTON */}

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Isara ang abiso"
            className="
              flex h-9 w-9 shrink-0
              cursor-pointer items-center
              justify-center rounded-full
              border border-[#E5D9CE]
              bg-white text-alisto-primary
              transition-colors
              hover:bg-[#F5F0EB]
            "
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </header>

        {/* SCROLLABLE ARTICLE CONTENT */}

        <div
          tabIndex={0}
          aria-label="Nilalaman ng abiso"
          className="
            min-h-0 flex-1
            overflow-y-auto
            overscroll-contain
            px-4 py-4
            sm:px-6 sm:py-5
          "
        >
          <div
            className="
              space-y-3
              text-[14px]
              leading-[1.75]
              text-alisto-text
              sm:text-[15px]
            "
          >
            {blocks.map((block, index) => {
              if (block.type === "list") {
                return (
                  <ul
                    key={index}
                    className="
                      list-disc space-y-1.5
                      pl-5
                      marker:text-alisto-leaf
                    "
                  >
                    {block.items.map((item, itemIndex) => (
                      <li key={itemIndex}>{item}</li>
                    ))}
                  </ul>
                );
              }

              const isHeadingLine =
                block.text.length < 75 && block.text.endsWith(":");

              return (
                <p
                  key={index}
                  className={
                    isHeadingLine
                      ? "font-display text-[13px] font-bold uppercase tracking-wide text-alisto-primary"
                      : "wrap-break-word"
                  }
                >
                  {block.text}
                </p>
              );
            })}
          </div>
        </div>

        {/* MODAL FOOTER */}

        <footer
          className="
            flex shrink-0 flex-wrap
            items-center justify-between
            gap-2 border-t border-[#EDE5DE]
            bg-[#FAF8F5]
            px-4 py-3
            text-[12px]
            font-medium text-alisto-earth
            sm:px-6
          "
        >
          <span className="inline-flex items-center gap-1.5">
            {/* RED LOCATION ICON */}

            <MapPin
              size={18}
              strokeWidth={2.4}
              color={ADVISORY_RED}
              style={{
                color: ADVISORY_RED,
                stroke: ADVISORY_RED,
              }}
              className="shrink-0"
              aria-hidden="true"
            />

            <span>Para sa: {coverageLabel}</span>
          </span>

          {formattedDate && (
            <span className="inline-flex items-center gap-1.5">
              <Calendar
                size={14}
                className="shrink-0 text-alisto-terracotta"
                aria-hidden="true"
              />

              {formattedDate}
            </span>
          )}
        </footer>
      </div>
    </div>
  );

  if (typeof document === "undefined") {
    return modalContent;
  }

  return createPortal(modalContent, document.body);
}

/* =========================================
   INDIVIDUAL ADVISORY CARD
========================================= */

function AdvisoryCard({
  bulletin,
  barangay,
  onOpen,
}: {
  bulletin: OcvasBulletinItem;
  barangay: string | null;
  onOpen: () => void;
}) {
  const badge = getBulletinBadge(bulletin.bulletinType);

  const previewText = buildPlainPreview(bulletin.content);

  const formattedDate = formatShortDate(bulletin.createdAt);

  const coverageLabel = bulletin.isCityWide
    ? "Buong Lungsod"
    : barangay
      ? `Brgy. ${barangay}`
      : bulletin.targetBarangays.join(", ");

  return (
    <article
      className="
        flex h-full min-w-0 flex-col
        rounded-[15px]
        border border-[#D6C8B9]
        bg-white
        p-3.5
        shadow-[0_4px_12px_rgba(73,61,80,0.04)]
        transition-colors
        hover:border-[#BCA894]
        sm:p-5
      "
    >
      {/* =====================================
          CATEGORY AND DATE
      ===================================== */}

      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* RED ADVISORY LABEL */}

        <span
          style={{
            color: ADVISORY_RED,
            fontWeight: 700,
          }}
          className="
            inline-flex items-center
            gap-2
            text-[13px]
            sm:text-[14px]
          "
        >
          <Megaphone
            size={19}
            strokeWidth={2.4}
            color={ADVISORY_RED}
            style={{
              color: ADVISORY_RED,
              stroke: ADVISORY_RED,
            }}
            className="shrink-0"
            aria-hidden="true"
          />

          {badge.label}
        </span>

        {/* PUBLICATION DATE */}

        {formattedDate && (
          <span
            className="
              shrink-0 text-[11px]
              font-medium
              text-alisto-muted
              sm:text-[12px]
            "
          >
            {formattedDate}
          </span>
        )}
      </div>

      {/* =====================================
          ADVISORY TITLE
      ===================================== */}

      <h3
        className="
          mt-3 line-clamp-3
          min-h-[3.9em]
          wrap-break-word
          font-display
          text-[16px] font-extrabold
          leading-[1.3]
          tracking-tight
          text-alisto-primary
          sm:text-[19px]
        "
      >
        {bulletin.title}
      </h3>

      {/* =====================================
          SHORT PREVIEW
      ===================================== */}

      <p
        className="
          mt-2 line-clamp-2
          min-h-[3.2em]
          text-[13px]
          leading-[1.6]
          text-alisto-earth
          sm:text-[14px]
        "
      >
        {previewText}
      </p>

      {/* =====================================
          CARD FOOTER
      ===================================== */}

      <div className="mt-auto pt-3.5">
        <div
          className="
            flex flex-wrap
            items-center justify-between
            gap-2 border-t
            border-[#EDE5DE]
            pt-3
          "
        >
          {/* RED LOCATION ICON */}

          <span
            className="
              inline-flex min-w-0
              items-center gap-1.5
              text-[11px] font-medium
              text-alisto-earth
              sm:text-[12px]
            "
          >
            <MapPin
              size={18}
              strokeWidth={2.4}
              color={ADVISORY_RED}
              style={{
                color: ADVISORY_RED,
                stroke: ADVISORY_RED,
              }}
              className="shrink-0"
              aria-hidden="true"
            />

            <span className="wrap-break-word">{coverageLabel}</span>
          </span>

          {/* =================================
              READ FULL ADVISORY BUTTON

              Solid green background
              White bold text
              More noticeable arrow
          ================================= */}

          <button
            type="button"
            onClick={onOpen}
            aria-label={`Basahin ang buong abiso: ${bulletin.title}`}
            style={{
              backgroundColor: BUTTON_GREEN,
              color: "#FFFFFF",
              fontWeight: 700,
              fontSize: "13px",
              borderColor: BUTTON_GREEN,
            }}
            className="
              group inline-flex
              min-h-[44px] shrink-0
              cursor-pointer items-center
              justify-center gap-2
              whitespace-nowrap
              rounded-[9px]
              border
              px-3.5 py-2
              shadow-[0_3px_8px_rgba(74,106,34,0.18)]
              transition-all duration-200
              hover:brightness-110
              active:scale-[0.98]
              focus-visible:outline
              focus-visible:outline-2
              focus-visible:outline-offset-2
              focus-visible:outline-alisto-green
            "
          >
            Basahin ang buo
            <ArrowRight
              size={17}
              strokeWidth={2.2}
              color="#FFFFFF"
              style={{
                color: "#FFFFFF",
                stroke: "#FFFFFF",
              }}
              className="
                shrink-0 transition-transform
                group-hover:translate-x-1
              "
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </article>
  );
}

/* =========================================
   FARMER ADVISORIES SECTION
========================================= */

export default function FarmerOcvasAdvisoriesSection({
  bulletins,
  barangay,
}: FarmerOcvasAdvisoriesSectionProps) {
  const [selectedBulletin, setSelectedBulletin] =
    useState<OcvasBulletinItem | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);

  const [canScrollLeft, setCanScrollLeft] = useState(false);

  const [canScrollRight, setCanScrollRight] = useState(false);

  const carouselRef = useRef<HTMLDivElement>(null);

  /* LATEST ADVISORIES FIRST */

  const sortedBulletins = [...bulletins].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  const totalBulletins = sortedBulletins.length;

  const hasMultiple = totalBulletins > 1;

  /* =========================================
     CAROUSEL SCROLL POSITION
  ========================================= */

  useEffect(() => {
    const carousel = carouselRef.current;

    if (!carousel) {
      setActiveIndex(0);
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }

    function updateScrollState() {
      if (!carousel) return;

      const maximumScroll = carousel.scrollWidth - carousel.clientWidth;

      setCanScrollLeft(carousel.scrollLeft > 3);

      setCanScrollRight(carousel.scrollLeft < maximumScroll - 3);

      const cards = Array.from(carousel.children) as HTMLElement[];

      if (!cards.length) return;

      const firstOffset = cards[0].offsetLeft;

      let closestIndex = 0;
      let closestDistance = Infinity;

      cards.forEach((card, index) => {
        const cardPosition = card.offsetLeft - firstOffset;

        const distance = Math.abs(cardPosition - carousel.scrollLeft);

        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = index;
        }
      });

      setActiveIndex(closestIndex);
    }

    updateScrollState();

    carousel.addEventListener("scroll", updateScrollState, { passive: true });

    const resizeObserver = new ResizeObserver(updateScrollState);

    resizeObserver.observe(carousel);

    return () => {
      carousel.removeEventListener("scroll", updateScrollState);

      resizeObserver.disconnect();
    };
  }, [totalBulletins]);

  /* =========================================
     MANUAL CAROUSEL NAVIGATION
  ========================================= */

  function scrollCarousel(direction: -1 | 1) {
    const carousel = carouselRef.current;

    if (!carousel) return;

    const cards = Array.from(carousel.children) as HTMLElement[];

    if (!cards.length) return;

    const firstOffset = cards[0].offsetLeft;

    const maximumScroll = carousel.scrollWidth - carousel.clientWidth;

    const targetIndex = Math.max(
      0,
      Math.min(activeIndex + direction, cards.length - 1),
    );

    const targetPosition = cards[targetIndex].offsetLeft - firstOffset;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    carousel.scrollTo({
      left: Math.min(maximumScroll, Math.max(0, targetPosition)),
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }

  /* =========================================
     MAIN INTERFACE
  ========================================= */

  return (
    <section
      id="farmer-ocvas-advisories"
      aria-labelledby="farmer-advisories-title"
      className="
        scroll-mt-24 bg-[#FFFAF0]
        px-4 pb-8 pt-3
        sm:px-8 sm:pb-10 sm:pt-6
      "
    >
      <div className="mx-auto max-w-280">
        {/* ===================================
            SECTION HEADER
        =================================== */}

        <header className="mb-4 sm:mb-5">
          <div
            className="
              mb-1.5 flex items-center
              gap-2 sm:gap-2.5
            "
          >
            <span
              aria-hidden="true"
              className="
                h-0.5 w-5 shrink-0
                bg-alisto-terracotta
                sm:w-6
              "
            />

            <span
              className="
                text-[10px] font-semibold
                uppercase tracking-[0.12em]
                text-alisto-earth
                sm:text-[11px]
              "
            >
              Mula sa OCVAS Batangas
            </span>
          </div>

          <h2
            id="farmer-advisories-title"
            className="
              font-display
              text-[clamp(22px,6vw,34px)]
              font-extrabold
              leading-[1.15]
              tracking-tight
              text-alisto-primary
            "
          >
            Mga Abiso para sa Sakahan
          </h2>

          {/* ADVISORY COUNT */}

          {totalBulletins > 0 && (
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <span
                className="
                  inline-flex items-center
                  gap-1.5
                  text-[12px] font-semibold
                  text-alisto-green
                  sm:text-[13px]
                "
              >
                <span
                  aria-hidden="true"
                  className="
                    h-[7px] w-[7px]
                    rounded-full
                    bg-alisto-leaf
                  "
                />
                {totalBulletins}{" "}
                {totalBulletins === 1 ? "Aktibong Abiso" : "Aktibong mga Abiso"}
              </span>

              {hasMultiple && (canScrollLeft || canScrollRight) && (
                <span
                  className="
                      text-[11px]
                      font-medium tabular-nums
                      text-alisto-muted
                    "
                >
                  {activeIndex + 1} sa {totalBulletins}
                </span>
              )}
            </div>
          )}
        </header>

        {/* ===================================
            EMPTY STATE
        =================================== */}

        {totalBulletins === 0 && (
          <div
            className="
              flex items-center gap-3
              rounded-[15px]
              border border-dashed
              border-[#D6C8B9]
              bg-white p-4
              sm:p-5
            "
          >
            <Megaphone
              size={32}
              strokeWidth={1.5}
              className="
                shrink-0
                text-alisto-terracotta
              "
              aria-hidden="true"
            />

            <div className="min-w-0">
              <p
                className="
                  text-[14px] font-bold
                  text-alisto-primary
                "
              >
                Wala pang abiso
              </p>

              <p
                className="
                  mt-1 text-[12px]
                  leading-relaxed
                  text-alisto-earth
                "
              >
                Dito makikita ang mga bagong paalala mula sa OCVAS.
              </p>
            </div>
          </div>
        )}

        {/* ===================================
            SINGLE ADVISORY
        =================================== */}

        {totalBulletins === 1 && (
          <AdvisoryCard
            bulletin={sortedBulletins[0]}
            barangay={barangay}
            onOpen={() => setSelectedBulletin(sortedBulletins[0])}
          />
        )}

        {/* ===================================
            MULTIPLE ADVISORIES
        =================================== */}

        {hasMultiple && (
          <>
            <div
              ref={carouselRef}
              role="region"
              aria-label="Mga aktibong abiso"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.target !== e.currentTarget) {
                  return;
                }

                if (e.key === "ArrowRight") {
                  e.preventDefault();
                  scrollCarousel(1);
                }

                if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  scrollCarousel(-1);
                }
              }}
              className="
                relative flex items-stretch
                gap-3 overflow-x-auto
                overscroll-x-contain
                snap-x snap-mandatory
                pb-1
                [scrollbar-width:none]
                [&::-webkit-scrollbar]:hidden
                sm:gap-4
              "
            >
              {sortedBulletins.map((bulletin) => (
                <div
                  key={bulletin.id}
                  className="
                    flex min-w-0 shrink-0
                    basis-[88%]
                    snap-start
                    sm:basis-[calc((100%-1rem)/2)]
                  "
                >
                  <div className="w-full">
                    <AdvisoryCard
                      bulletin={bulletin}
                      barangay={barangay}
                      onOpen={() => setSelectedBulletin(bulletin)}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* =================================
                CAROUSEL CONTROLS
            ================================= */}

            {(canScrollLeft || canScrollRight) && (
              <div className="mt-3">
                <div
                  className="
                    flex items-center
                    justify-center gap-3
                  "
                >
                  {/* PREVIOUS ARROW */}

                  <button
                    type="button"
                    onClick={() => scrollCarousel(-1)}
                    disabled={!canScrollLeft}
                    aria-label="Naunang abiso"
                    className="
                      flex h-9 w-9
                      cursor-pointer
                      items-center justify-center
                      rounded-full
                      border border-[#C9B9A3]
                      bg-white
                      text-alisto-primary
                      transition-colors
                      hover:bg-[#F5F0EB]
                      disabled:cursor-not-allowed
                      disabled:opacity-35
                    "
                  >
                    <ChevronLeft size={19} strokeWidth={2} aria-hidden="true" />
                  </button>

                  {/* POSITION INDICATORS */}

                  {totalBulletins <= 5 ? (
                    <div
                      aria-hidden="true"
                      className="
                        flex items-center
                        justify-center gap-1.5
                      "
                    >
                      {sortedBulletins.map((bulletin, index) => (
                        <span
                          key={bulletin.id}
                          className={`
                              h-[7px] rounded-full
                              transition-all duration-200
                              ${
                                index === activeIndex
                                  ? "w-6 bg-alisto-primary"
                                  : "w-[7px] bg-[#D8CCC0]"
                              }
                            `}
                        />
                      ))}
                    </div>
                  ) : (
                    <span
                      className="
                        min-w-[48px]
                        text-center
                        text-[12px]
                        font-semibold
                        tabular-nums
                        text-alisto-earth
                      "
                    >
                      {activeIndex + 1}/{totalBulletins}
                    </span>
                  )}

                  {/* NEXT ARROW */}

                  <button
                    type="button"
                    onClick={() => scrollCarousel(1)}
                    disabled={!canScrollRight}
                    aria-label="Susunod na abiso"
                    className="
                      flex h-9 w-9
                      cursor-pointer
                      items-center justify-center
                      rounded-full
                      border border-[#C9B9A3]
                      bg-white
                      text-alisto-primary
                      transition-colors
                      hover:bg-[#F5F0EB]
                      disabled:cursor-not-allowed
                      disabled:opacity-35
                    "
                  >
                    <ChevronRight
                      size={19}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <p
                  className="
                    mt-1.5 text-center
                    text-[11px]
                    text-alisto-muted
                    sm:hidden
                  "
                >
                  I-swipe para makita ang iba pang abiso.
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* =====================================
          FULL ADVISORY POPUP
      ===================================== */}

      {selectedBulletin && (
        <AdvisoryModal
          bulletin={selectedBulletin}
          barangay={barangay}
          onClose={() => setSelectedBulletin(null)}
        />
      )}
    </section>
  );
}
