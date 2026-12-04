import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Calendar, MapPin, Megaphone, X } from "lucide-react";
import type { OcvasBulletinItem } from "../../lib/services/farmer";

type FarmerOcvasAdvisoriesSectionProps = {
  bulletins: OcvasBulletinItem[];
  barangay: string | null;
};

type FormattedBlock =
  | { type: "paragraph"; text: string }
  | { type: "list"; items: string[] };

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

function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("fil-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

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
      blocks.push({ type: "list", items: currentList });
      currentList = [];
    }
  };

  for (const line of lines) {
    const bulletMatch = line.match(/^(?:•|-|\*)\s+(.*)$/);
    if (bulletMatch) {
      currentList.push(bulletMatch[1].trim());
    } else {
      flushList();
      blocks.push({ type: "paragraph", text: line });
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

function AdvisoryModal({
  bulletin,
  barangay,
  onClose,
}: {
  bulletin: OcvasBulletinItem;
  barangay: string | null;
  onClose: () => void;
}) {
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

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
      role="dialog"
      aria-modal="true"
      aria-labelledby="advisory-modal-title"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "14px",
        backgroundColor: "rgba(42, 31, 45, 0.55)",
        backdropFilter: "blur(2px)",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "660px",
          maxHeight: "84vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          borderRadius: "22px",
          border: "1px solid #E7DCC8",
          backgroundColor: "#FFFDF9",
          boxShadow: "0 24px 60px rgba(42, 31, 45, 0.25)",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: "12px",
            padding: "16px 20px",
            borderBottom: "1px solid #EFE5D6",
            backgroundColor: "#FFF8EC",
          }}
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  padding: "3px 10px",
                  borderRadius: "9999px",
                  fontSize: "11px",
                  fontWeight: 700,
                  backgroundColor: badge.bg,
                  color: badge.color,
                  border: `1px solid ${badge.border}`,
                }}
              >
                <Megaphone size={12} strokeWidth={2.3} aria-hidden="true" />
                {badge.label}
              </span>

              {bulletin.referenceCode && (
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 500,
                    color: "#756353",
                  }}
                >
                  #{bulletin.referenceCode}
                </span>
              )}
            </div>

            <h3
              id="advisory-modal-title"
              style={{
                marginTop: "8px",
                marginBottom: 0,
                fontFamily: "var(--font-display, inherit)",
                fontSize: "clamp(18px, 4.5vw, 23px)",
                fontWeight: 800,
                lineHeight: 1.28,
                color: "#392C3D",
              }}
            >
              {bulletin.title}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Isara ang abiso"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: "34px",
              height: "34px",
              flexShrink: 0,
              borderRadius: "9999px",
              border: "1px solid #E7DCC8",
              backgroundColor: "#FFFDF9",
              color: "#493D50",
              cursor: "pointer",
              padding: 0,
            }}
          >
            <X size={17} strokeWidth={2.2} />
          </button>
        </div>

        {/* Scrollable Formatted Body */}
        <div
          style={{
            overflowY: "auto",
            padding: "18px 20px",
            flex: 1,
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              fontSize: "14.5px",
              lineHeight: 1.68,
              color: "#493D50",
            }}
          >
            {blocks.map((block, idx) => {
              if (block.type === "list") {
                return (
                  <ul
                    key={idx}
                    style={{
                      listStyleType: "disc",
                      paddingLeft: "20px",
                      margin: "2px 0",
                      display: "flex",
                      flexDirection: "column",
                      gap: "7px",
                    }}
                  >
                    {block.items.map((item, itemIdx) => (
                      <li
                        key={itemIdx}
                        style={{
                          display: "list-item",
                          color: "#3E3228",
                        }}
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                );
              }

              const isHeadingLine =
                block.text.length < 75 && block.text.endsWith(":");

              return (
                <p
                  key={idx}
                  style={
                    isHeadingLine
                      ? {
                          margin: "4px 0 0",
                          fontFamily: "var(--font-display, inherit)",
                          fontSize: "12.5px",
                          fontWeight: 800,
                          letterSpacing: "0.06em",
                          textTransform: "uppercase",
                          color: "#392C3D",
                        }
                      : { margin: 0 }
                  }
                >
                  {block.text}
                </p>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "10px",
            padding: "12px 20px",
            borderTop: "1px solid #EFE5D6",
            backgroundColor: "#FFF8EC",
            fontSize: "12px",
            fontWeight: 500,
            color: "#756353",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
              }}
            >
              <MapPin
                size={13}
                style={{ color: "#617D30", flexShrink: 0 }}
                aria-hidden="true"
              />
              <span>Para sa: {coverageLabel}</span>
            </span>

            {formattedDate && (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                }}
              >
                <Calendar
                  size={13}
                  style={{ color: "#C18C69", flexShrink: 0 }}
                  aria-hidden="true"
                />
                <span>{formattedDate}</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === "undefined") return modalContent;
  return createPortal(modalContent, document.body);
}

export default function FarmerOcvasAdvisoriesSection({
  bulletins,
  barangay,
}: FarmerOcvasAdvisoriesSectionProps) {
  const [selectedBulletin, setSelectedBulletin] =
    useState<OcvasBulletinItem | null>(null);

  if (bulletins.length === 0) {
    return null;
  }

  return (
    <section
      id="farmer-ocvas-advisories"
      aria-labelledby="farmer-advisories-title"
      className="
        scroll-mt-24 bg-[#FFFAF0]
        px-4 pb-24 pt-3
        sm:px-8 sm:pb-12 sm:pt-6
        lg:pb-10
      "
    >
      <div className="mx-auto max-w-280">
        {/* Section header */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 sm:mb-7 sm:items-end">
          <div className="min-w-0">
            <div className="mb-1.5 flex items-center gap-2 sm:mb-2 sm:gap-2.5">
              <span
                aria-hidden="true"
                className="h-0.5 w-5 shrink-0 bg-[#C18C69] sm:w-6"
              />
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#756353] sm:text-xs">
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
                text-[#392C3D]
              "
            >
              Mga Abiso para sa Sakahan
            </h2>
          </div>

          <span className="inline-flex shrink-0 items-center rounded-full border border-[#E7DCC8] bg-[#FFFDF9] px-3 py-1 text-[11px] font-bold text-[#493D50] sm:px-3.5 sm:text-xs">
            {bulletins.length}{" "}
            {bulletins.length === 1 ? "Bagong Abiso" : "Aktibong Abiso"}
          </span>
        </div>

        {/* Compact Preview Cards Grid */}
        <div
          className={`grid grid-cols-1 gap-3.5 sm:gap-5 ${
            bulletins.length > 1 ? "lg:grid-cols-2" : ""
          }`}
        >
          {bulletins.map((bulletin) => {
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
                key={bulletin.id}
                onClick={() => setSelectedBulletin(bulletin)}
                className="flex cursor-pointer flex-col justify-between rounded-2xl border border-[#E7DCC8] bg-[#FFFDF9] p-4 shadow-[0_6px_20px_rgba(73,61,80,0.06)] transition-all hover:border-[#D4C3A8] hover:shadow-[0_10px_24px_rgba(73,61,80,0.09)] sm:p-6"
              >
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      style={{
                        backgroundColor: badge.bg,
                        color: badge.color,
                        borderColor: badge.border,
                      }}
                      className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold"
                    >
                      <Megaphone size={11} strokeWidth={2.3} aria-hidden="true" />
                      {badge.label}
                    </span>

                    {formattedDate && (
                      <span className="shrink-0 text-[11px] font-medium text-[#756353] sm:text-xs">
                        {formattedDate}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2.5 font-display text-base font-extrabold leading-snug text-[#392C3D] sm:mt-3 sm:text-xl">
                    {bulletin.title}
                  </h3>

                  <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[#493D50] sm:min-h-[42px] sm:text-sm">
                    {previewText}
                  </p>
                </div>

                <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[#EFE5D6] pt-3 sm:mt-4 sm:pt-3.5">
                  <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-xs font-medium text-[#756353]">
                    <MapPin
                      size={13}
                      className="shrink-0 text-[#617D30]"
                      aria-hidden="true"
                    />
                    <span className="truncate">{coverageLabel}</span>
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedBulletin(bulletin);
                    }}
                    style={{
                      backgroundColor: "#617D30",
                      color: "#FFFAF0",
                      border: "none",
                      boxShadow: "none",
                    }}
                    className="shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-bold transition-opacity hover:opacity-90 sm:px-3.5 sm:py-1.5 sm:text-xs"
                  >
                    Basahin ang buo
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Popup Modal */}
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