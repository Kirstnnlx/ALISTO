import { Users } from "lucide-react";
import type { OfficeExpertProfile } from "../../../lib/services/profile";

export interface ExpertWithCaseload extends OfficeExpertProfile {
  activeCases: number;
  dutyStatus: "In Field" | "Available";
}

interface FieldExpertsListsProps {
  experts: ExpertWithCaseload[];
  loading: boolean;
  onAssignCase: (expertId: string) => void;
}

export default function FieldExpertsList({
  experts,
  loading,
  onAssignCase,
}: FieldExpertsListsProps) {
  const sortedExperts = [...experts].sort(
    (a, b) => b.activeCases - a.activeCases
  );

  return (
    <div className="flex flex-col rounded-2xl border border-alisto-surface-border bg-alisto-surface p-5 shadow-xs xl:col-span-4">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="font-display text-base font-bold text-alisto-primary">
            Field Experts List
          </h2>
          <p className="text-xs text-alisto-muted">
            Active specialists ({experts.length}) &amp; caseload
          </p>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-alisto-pill-bg text-alisto-primary">
          <Users size={17} />
        </div>
      </div>

      <div className="flex-1 space-y-3.5 overflow-y-auto max-h-135 pr-1">
        {sortedExperts.length === 0 && !loading ? (
          <div className="rounded-xl border border-dashed border-alisto-surface-border bg-white p-6 text-center text-xs text-alisto-muted">
            No active experts found in{" "}
            <code className="font-mono">profiles</code>.
          </div>
        ) : (
          sortedExperts.map((expert) => (
            <div
              key={expert.id}
              className="rounded-xl border border-alisto-surface-border bg-white p-4 transition hover:border-alisto-primary/35"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-display text-sm font-bold text-alisto-primary">
                    {expert.full_name}
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-alisto-terracotta-dark">
                    {expert.specialization || "General Agricultural Specialist"}
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${expert.activeCases >= 3
                      ? "bg-alisto-amber/20 text-alisto-earth"
                      : "bg-alisto-leaf/15 text-alisto-leaf"
                    }`}
                >
                  {expert.activeCases}{" "}
                  {expert.activeCases === 1 ? "Active Case" : "Active Cases"}
                </span>
              </div>

              {expert.assigned_barangays.length > 0 && (
                <p className="mt-2 text-[11px] text-alisto-muted">
                  <span className="font-semibold text-alisto-text">
                    Coverage ({expert.assigned_barangays.length}):
                  </span>{" "}
                  {expert.assigned_barangays.slice(0, 3).join(", ")}
                  {expert.assigned_barangays.length > 3 &&
                    ` +${expert.assigned_barangays.length - 3} more`}
                </p>
              )}

              <div className="mt-3 flex items-center justify-between border-t border-alisto-surface-border pt-2.5 text-[11px]">
                <span className="flex items-center gap-1.5 font-medium text-alisto-muted">
                  <span
                    className={`h-2 w-2 rounded-full ${expert.dutyStatus === "In Field"
                        ? "bg-alisto-amber"
                        : "bg-alisto-leaf"
                      }`}
                  />
                  {expert.dutyStatus}
                </span>

                <button
                  type="button"
                  onClick={() => onAssignCase(expert.id)}
                  className="font-semibold text-alisto-primary underline-offset-2 hover:underline"
                >
                  Assign Case →
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}