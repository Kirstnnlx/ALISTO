import {
  ClipboardList,
  Clock,
  ShieldCheck,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

import type { OfficeDashboardStats } from "../../../lib/services/office";

interface OfficeStatCardsProps {
  stats: OfficeDashboardStats;
  loading: boolean;
}

export default function OfficeStatCards({
  stats,
  loading,
}: OfficeStatCardsProps) {
  const fulfillmentRate =
    stats.totalReports > 0
      ? Math.round((stats.verifiedApproved / stats.totalReports) * 100)
      : 0;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {/* TOTAL FARMER REPORTS */}

      <div className="rounded-[10px] border border-[var(--office-border-strong)] bg-[var(--office-surface)] p-3.5 shadow-[var(--office-shadow-sm)]">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[color:var(--office-text-secondary)]">
              Total Farmer Reports
            </p>

            <p className="mt-1.5 font-display text-[32px] font-extrabold leading-none tracking-tight tabular-nums text-[color:var(--office-text)]">
              {loading ? "—" : String(stats.totalReports).padStart(2, "0")}
            </p>
          </div>

          <ClipboardList
            size={27}
            strokeWidth={1.7}
            aria-hidden="true"
            className="shrink-0 text-[color:var(--office-text-secondary)]"
          />
        </div>

        <p className="mt-2 text-[11px] text-[color:var(--office-text-muted)]">
          Batangas City
        </p>

        <div className="mt-2.5 flex items-center gap-1.5 border-t border-[var(--office-border)] pt-2.5 text-[11px] font-semibold text-[color:var(--office-success)]">
          <TrendingUp size={14} strokeWidth={1.8} aria-hidden="true" />

          <span>+{stats.weeklyNew} this week</span>
        </div>
      </div>

      {/* PENDING REVIEW */}

      <div className="rounded-[10px] border border-[var(--office-border-strong)] bg-[var(--office-surface)] p-3.5 shadow-[var(--office-shadow-sm)]">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[color:var(--office-text-secondary)]">
              Pending Review
            </p>

            <p className="mt-1.5 font-display text-[32px] font-extrabold leading-none tracking-tight tabular-nums text-[color:var(--office-text)]">
              {loading ? "—" : String(stats.pendingReview).padStart(2, "0")}
            </p>
          </div>

          <Clock
            size={27}
            strokeWidth={1.7}
            aria-hidden="true"
            className="shrink-0 text-[color:var(--office-warning)]"
          />
        </div>

        <p className="mt-2 text-[11px] text-[color:var(--office-text-muted)]">
          Awaiting OCVAS review
        </p>

        <div
          className={`mt-2.5 flex items-center gap-1.5 border-t border-[var(--office-border)] pt-2.5 text-[11px] font-semibold ${
            stats.pendingReview > 0
              ? "text-[color:var(--office-warning)]"
              : "text-[color:var(--office-success)]"
          }`}
        >
          {stats.pendingReview > 0 ? (
            <AlertCircle size={14} strokeWidth={1.8} aria-hidden="true" />
          ) : (
            <CheckCircle2 size={14} strokeWidth={1.8} aria-hidden="true" />
          )}

          <span>
            {stats.pendingReview > 0 ? "Action needed" : "All caught up"}
          </span>
        </div>
      </div>

      {/* VERIFIED & APPROVED */}

      <div className="rounded-[10px] border border-[var(--office-border-strong)] bg-[var(--office-surface)] p-3.5 shadow-[var(--office-shadow-sm)]">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[color:var(--office-text-secondary)]">
              Verified &amp; Approved
            </p>

            <p className="mt-1.5 font-display text-[32px] font-extrabold leading-none tracking-tight tabular-nums text-[color:var(--office-text)]">
              {loading ? "—" : String(stats.verifiedApproved).padStart(2, "0")}
            </p>
          </div>

          <ShieldCheck
            size={27}
            strokeWidth={1.7}
            aria-hidden="true"
            className="shrink-0 text-[color:var(--office-success)]"
          />
        </div>

        <p className="mt-2 text-[11px] text-[color:var(--office-text-muted)]">
          Validated reports
        </p>

        <div className="mt-2.5 flex items-center gap-1.5 border-t border-[var(--office-border)] pt-2.5 text-[11px] font-semibold text-[color:var(--office-success)]">
          <CheckCircle2 size={14} strokeWidth={1.8} aria-hidden="true" />

          <span>{fulfillmentRate}% rate</span>
        </div>
      </div>
    </div>
  );
}
