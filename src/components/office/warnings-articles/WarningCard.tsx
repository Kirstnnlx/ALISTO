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

export default function WarningCard({
  bulletin,
  isBusy = false,
  onEdit,
  onArchive,
}: WarningCardProps) {
  const isEarlyWarning = bulletin.bulletin_type === "early_warning";

  const lifecycleBadge = {
    active: {
      label: "Active",
      className: "border-emerald-200 bg-emerald-50 text-emerald-800",
      icon: CheckCircle2,
    },
    expiring_soon: {
      label: "Expiring Soon",
      className: "border-amber-200 bg-amber-50 text-amber-800",
      icon: Clock,
    },
    expired: {
      label: "Expired",
      className: "border-stone-300 bg-stone-100 text-stone-700",
      icon: CalendarClock,
    },
    archived: {
      label: "Archived",
      className: "border-stone-200 bg-stone-50 text-stone-500",
      icon: Archive,
    },
  }[bulletin.lifecycle];

  const StatusIcon = lifecycleBadge.icon;

  return (
    <article
      className={`rounded-2xl border p-4 transition ${
        bulletin.lifecycle === "archived" || bulletin.lifecycle === "expired"
          ? "border-alisto-surface-border/70 bg-white/65 opacity-85"
          : "border-alisto-surface-border bg-white shadow-xs"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-md bg-alisto-bubble-bg px-2 py-0.5 font-mono text-[11px] font-bold text-alisto-primary">
            {bulletin.reference_code}
          </span>

          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
              isEarlyWarning
                ? "border-red-200 bg-red-50 text-red-800"
                : "border-sky-200 bg-sky-50 text-sky-800"
            }`}
          >
            {isEarlyWarning ? (
              <AlertTriangle size={11} />
            ) : (
              <FileText size={11} />
            )}
            {isEarlyWarning ? "Early Warning" : "Reference Article"}
          </span>

          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${lifecycleBadge.className}`}
          >
            <StatusIcon size={11} />
            {lifecycleBadge.label}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onEdit(bulletin)}
            className="inline-flex items-center gap-1 rounded-lg border border-alisto-surface-border bg-white px-2.5 py-1 text-xs font-semibold text-alisto-primary transition hover:border-alisto-primary disabled:opacity-50"
          >
            <Edit3 size={12} />
            <span>Edit</span>
          </button>

          {bulletin.status !== "archived" && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onArchive(bulletin)}
              className="inline-flex items-center gap-1 rounded-lg border border-alisto-surface-border bg-white px-2.5 py-1 text-xs font-semibold text-alisto-muted transition hover:border-red-300 hover:text-red-700 disabled:opacity-50"
            >
              <Archive size={12} />
              <span>Archive</span>
            </button>
          )}
        </div>
      </div>

      <h3 className="mt-2.5 font-display text-base font-bold text-alisto-primary">
        {bulletin.title}
      </h3>

      <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-alisto-text">
        {bulletin.content}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-alisto-surface-border/70 pt-2.5 text-[11px] text-alisto-muted">
        <span className="inline-flex items-center gap-1 font-semibold text-alisto-primary">
          <MapPin size={12} className="text-alisto-terracotta-dark" />
          {bulletin.target_barangays.length > 0
            ? bulletin.target_barangays.join(", ")
            : "All Batangas City Barangays"}
        </span>

        <span className="inline-flex items-center gap-1 font-semibold text-alisto-earth">
          <Users size={12} />
          {bulletin.recipient_count.toLocaleString()} targeted farmer
          {bulletin.recipient_count === 1 ? "" : "s"}
        </span>

        {bulletin.expires_at && (
          <span className="inline-flex items-center gap-1">
            <CalendarClock size={12} />
            Expires: {formatDate(bulletin.expires_at)}
          </span>
        )}

        <span className="ml-auto">
          Issued by <strong>{bulletin.issued_by_name}</strong> •{" "}
          {formatDate(bulletin.created_at)}
        </span>
      </div>
    </article>
  );
}