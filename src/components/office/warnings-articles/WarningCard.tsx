import {
  AlertTriangle,
  Archive,
  CalendarClock,
  CheckCircle2,
  Clock,
  Edit3,
  FileText,
  MapPin,
  Users,
} from "lucide-react";

import type { OcvasBulletin } from "../../../lib/services/office/bulletins";

interface WarningCardProps {
  bulletin: OcvasBulletin;
  isBusy?: boolean;
  onEdit: (bulletin: OcvasBulletin) => void;
  onArchive: (bulletin: OcvasBulletin) => void;
}

/* =========================================
   DATE FORMATTING
========================================= */

function formatDate(iso: string | null): string {
  if (!iso) return "No expiry";

  const parsed = Date.parse(iso);

  if (Number.isNaN(parsed)) return "No expiry";

  return new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(parsed));
}

/* =========================================
   PUBLICATION ACTION STYLING
========================================= */

const actionClass =
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1 rounded-md border-0 bg-transparent px-2 py-1 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";

const pillClass =
  "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold leading-none";

/* =========================================
   WARNING / ARTICLE PUBLICATION
========================================= */

export default function WarningCard({
  bulletin,
  isBusy = false,
  onEdit,
  onArchive,
}: WarningCardProps) {
  const isEarlyWarning = bulletin.bulletin_type === "early_warning";

  /* =======================================
     PUBLICATION STATUS COLORS
  ======================================= */

  const lifecycleBadge = {
    active: {
      label: "Active",
      className: "bg-[#D5EFDF] text-[#24634B]",
      icon: CheckCircle2,
    },

    expiring_soon: {
      label: "Expiring Soon",
      className: "bg-[#FBE2B4] text-[#805315]",
      icon: Clock,
    },

    expired: {
      label: "Expired",
      className: "bg-[#E0E5EA] text-[#52636D]",
      icon: CalendarClock,
    },

    archived: {
      label: "Archived",
      className: "bg-[#E8E8E8] text-[#626262]",
      icon: Archive,
    },
  }[bulletin.lifecycle];

  const StatusIcon = lifecycleBadge.icon;

  return (
    <article className="min-w-0 bg-[var(--office-surface)] px-4 py-5 sm:px-5">
      {/* =====================================
          PUBLICATION IDENTIFIERS & ACTIONS
      ===================================== */}

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5">
        {/* REFERENCE CODE & BADGES */}

        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {/* REFERENCE CODE */}

          <span className="mr-1 font-mono text-[11px] font-semibold tracking-tight text-[color:var(--office-text-secondary)]">
            {bulletin.reference_code}
          </span>

          {/* PUBLICATION TYPE */}

          <span
            className={`${pillClass} ${
              isEarlyWarning
                ? "bg-[#F6D5D3] text-[#973D37]"
                : "bg-[#CDE8D8] text-[#24634B]"
            }`}
          >
            {isEarlyWarning ? (
              <AlertTriangle size={11} strokeWidth={2} className="shrink-0" />
            ) : (
              <FileText size={11} strokeWidth={2} className="shrink-0" />
            )}

            {isEarlyWarning ? "Early Warning" : "Reference Article"}
          </span>

          {/* PUBLICATION STATUS */}

          <span className={`${pillClass} ${lifecycleBadge.className}`}>
            <StatusIcon size={11} strokeWidth={2} className="shrink-0" />

            {lifecycleBadge.label}
          </span>
        </div>

        {/* ===================================
            EDIT & ARCHIVE ACTIONS
        =================================== */}

        <div className="flex shrink-0 items-center gap-1">
          {/* EDIT */}

          <button
            type="button"
            disabled={isBusy}
            onClick={() => onEdit(bulletin)}
            className={`${actionClass} text-[color:var(--office-text-secondary)] hover:bg-[var(--office-surface-hover)] hover:text-[color:var(--office-text)]`}
            style={{ fontSize: "11px" }}
          >
            <Edit3 size={13} strokeWidth={1.8} />

            <span>Edit</span>
          </button>

          {bulletin.status !== "archived" && (
            <>
              <div className="h-3.5 w-px bg-[var(--office-border)]" />

              {/* ARCHIVE */}

              <button
                type="button"
                disabled={isBusy}
                onClick={() => onArchive(bulletin)}
                className={`${actionClass} text-[color:var(--office-danger)] hover:bg-[var(--office-danger-bg)]`}
                style={{ fontSize: "11px" }}
              >
                <Archive size={13} strokeWidth={1.8} />

                <span>Archive</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* =====================================
          PUBLICATION HEADLINE
      ===================================== */}

      <h3 className="mt-3 break-words font-display text-[18px] font-extrabold leading-snug tracking-tight text-[color:var(--office-text)]">
        {bulletin.title}
      </h3>

      {/* =====================================
          ISSUING OFFICER & PUBLICATION DATE
      ===================================== */}

      <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] leading-relaxed text-[color:var(--office-text-secondary)]">
        <span>
          Issued by{" "}
          <strong className="font-semibold text-[color:var(--office-text)]">
            {bulletin.issued_by_name}
          </strong>
        </span>

        <span aria-hidden="true">•</span>

        <span>{formatDate(bulletin.created_at)}</span>
      </div>

      {/* =====================================
          COMPLETE PUBLICATION CONTENT
      ===================================== */}

      <p className="mt-3 whitespace-pre-line break-words text-[12px] leading-[1.85] text-[color:var(--office-text)]">
        {bulletin.content}
      </p>

      {/* =====================================
          PUBLICATION COVERAGE & METADATA
      ===================================== */}

      <div
        className="mt-4 space-y-3 rounded-md p-3.5"
        style={{
          backgroundColor:
            "color-mix(in srgb, var(--office-surface) 85%, var(--office-text) 15%)",
        }}
      >
        {/* TARGET BARANGAYS */}

        <div className="flex items-start gap-2.5">
          <MapPin
            size={17}
            strokeWidth={2}
            className="mt-0.5 shrink-0 text-[color:var(--office-success)]"
          />

          <div className="min-w-0 flex-1">
            <span className="block text-[12px] font-bold text-[color:var(--office-text)]">
              Target Barangays
            </span>

            <p className="mt-1 break-words text-[12px] font-medium leading-relaxed text-[color:var(--office-text)]">
              {bulletin.target_barangays.length > 0
                ? bulletin.target_barangays.join(", ")
                : "All Batangas City Barangays"}
            </p>
          </div>
        </div>

        {/* RECIPIENT COUNT & EXPIRATION */}

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[var(--office-border-strong)] pt-2.5">
          {/* TARGETED FARMERS */}

          <span className="inline-flex items-center gap-2 text-[12px] font-medium text-[color:var(--office-text)]">
            <Users
              size={16}
              strokeWidth={1.8}
              className="shrink-0 text-[color:var(--office-success)]"
            />

            <span>
              <strong className="font-bold">
                {bulletin.recipient_count.toLocaleString()}
              </strong>{" "}
              targeted farmer
              {bulletin.recipient_count === 1 ? "" : "s"}
            </span>
          </span>

          {/* EXPIRATION DATE */}

          {bulletin.expires_at && (
            <span className="inline-flex items-center gap-2 text-[12px] text-[color:var(--office-text)]">
              <CalendarClock
                size={16}
                strokeWidth={1.8}
                className="shrink-0 text-[color:var(--office-warning)]"
              />

              <span>
                Expires:{" "}
                <strong className="font-semibold">
                  {formatDate(bulletin.expires_at)}
                </strong>
              </span>
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
