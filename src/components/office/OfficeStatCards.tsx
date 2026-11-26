import { FileText, Clock, CheckCircle2 } from "lucide-react";
import type { OfficeDashboardStats } from "../../lib/services/officeReport";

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
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {/* Total Farmer Reports */}
      <div className="rounded-2xl border border-alisto-surface-border bg-alisto-surface p-5 shadow-xs">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-alisto-muted">
              Total Farmer Reports
            </p>
            <p className="mt-2 font-display text-3xl font-extrabold text-alisto-primary">
              {loading ? "—" : String(stats.totalReports).padStart(2, "0")}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-alisto-pill-bg text-alisto-primary">
            <FileText size={18} />
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between text-xs">
          <span className="text-alisto-muted">Batangas City</span>
          <span className="font-semibold text-alisto-leaf">
            +{stats.weeklyNew} this week
          </span>
        </div>
      </div>

      {/* Pending Review */}
      <div className="rounded-2xl border border-alisto-surface-border bg-alisto-surface p-5 shadow-xs">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-alisto-muted">
              Pending Review
            </p>
            <p className="mt-2 font-display text-3xl font-extrabold text-alisto-terracotta-dark">
              {loading ? "—" : String(stats.pendingReview).padStart(2, "0")}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-alisto-terracotta/15 text-alisto-terracotta-dark">
            <Clock size={18} />
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between text-xs">
          <span className="text-alisto-muted">Awaiting OCVAS review</span>
          <span className="font-semibold text-alisto-terracotta-dark">
            {stats.pendingReview > 0 ? "Action needed" : "All caught up"}
          </span>
        </div>
      </div>

      {/* Verified & Approved */}
      <div className="rounded-2xl border border-alisto-surface-border bg-alisto-surface p-5 shadow-xs">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-alisto-muted">
              Verified &amp; Approved
            </p>
            <p className="mt-2 font-display text-3xl font-extrabold text-alisto-leaf">
              {loading ? "—" : String(stats.verifiedApproved).padStart(2, "0")}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-alisto-leaf/15 text-alisto-leaf">
            <CheckCircle2 size={18} />
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between text-xs">
          <span className="text-alisto-muted">Validated reports</span>
          <span className="font-semibold text-alisto-leaf">
            {fulfillmentRate}% rate
          </span>
        </div>
      </div>
    </div>
  );
}