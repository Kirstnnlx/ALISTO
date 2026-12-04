import { Users, MapPin, ArrowRight } from "lucide-react";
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
    (a, b) => b.activeCases - a.activeCases,
  );

  return (
    <div className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-[10px] border border-[var(--office-border-strong)] bg-[var(--office-panel-tint)] p-3.5 shadow-[var(--office-shadow-sm)] xl:absolute xl:inset-0">
      {/* SECTION HEADER */}

      <div className="mb-3 flex shrink-0 items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold text-[color:var(--office-text)]">
            Field Experts List
          </h2>

          <p className="mt-1 text-[11px] text-[color:var(--office-text-secondary)]">
            Active specialists ({experts.length}) &amp; caseload
          </p>
        </div>

        <Users
          size={25}
          strokeWidth={1.7}
          aria-hidden="true"
          className="shrink-0 text-[color:var(--office-primary)]"
        />
      </div>

      {/* SCROLLABLE EXPERT LIST */}

      <div className="office-experts-scroll min-h-0 max-h-135 flex-1 space-y-2.5 overflow-y-auto pr-1.5 xl:max-h-none">
        {sortedExperts.length === 0 && !loading ? (
          <div className="rounded-lg border border-dashed border-[var(--office-border-strong)] bg-[var(--office-surface-subtle)] p-5 text-center text-xs text-[color:var(--office-text-muted)]">
            No active experts found in{" "}
            <code className="font-mono">profiles</code>.
          </div>
        ) : (
          sortedExperts.map((expert) => (
            <div
              key={expert.id}
              className="rounded-lg border border-[var(--office-border-strong)] bg-[var(--office-surface)] p-3 transition-colors duration-200 hover:border-[var(--office-primary)]"
            >
              {/* EXPERT NAME AND CASELOAD */}

              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="font-display text-sm font-bold leading-snug text-[color:var(--office-text)]">
                    {expert.full_name}
                  </div>

                  <div className="mt-1 text-[11px] font-medium leading-relaxed text-[color:var(--office-text-secondary)]">
                    {expert.specialization || "General Agricultural Specialist"}
                  </div>
                </div>

                {/* OUTLINED CASELOAD INDICATOR */}

                <span
                  className={`shrink-0 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                    expert.activeCases >= 3
                      ? "border-[var(--office-warning-border)] bg-[var(--office-warning-bg)] text-[color:var(--office-warning)]"
                      : "border-[var(--office-success-border)] bg-[var(--office-success-bg)] text-[color:var(--office-success)]"
                  }`}
                >
                  {expert.activeCases}{" "}
                  {expert.activeCases === 1 ? "Active Case" : "Active Cases"}
                </span>
              </div>

              {/* BARANGAY COVERAGE */}

              {expert.assigned_barangays.length > 0 && (
                <div className="mt-2 flex items-start gap-1.5">
                  <MapPin
                    size={13}
                    strokeWidth={1.8}
                    aria-hidden="true"
                    className="mt-0.5 shrink-0 text-[color:var(--office-primary)]"
                  />

                  <p className="text-[11px] leading-relaxed text-[color:var(--office-text-secondary)]">
                    <span className="font-semibold text-[color:var(--office-text)]">
                      Coverage ({expert.assigned_barangays.length}):
                    </span>{" "}
                    {expert.assigned_barangays.slice(0, 3).join(", ")}
                    {expert.assigned_barangays.length > 3 &&
                      ` +${expert.assigned_barangays.length - 3} more`}
                  </p>
                </div>
              )}

              {/* DUTY STATUS AND ASSIGN CASE */}

              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[var(--office-border)] pt-2.5 text-[11px]">
                <span
                  className={`inline-flex items-center gap-1.5 font-medium ${
                    expert.dutyStatus === "In Field"
                      ? "text-[color:var(--office-warning)]"
                      : "text-[color:var(--office-success)]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      expert.dutyStatus === "In Field"
                        ? "bg-[var(--office-warning)]"
                        : "bg-[var(--office-success)]"
                    }`}
                  />

                  {expert.dutyStatus}
                </span>

                <button
                  type="button"
                  onClick={() => onAssignCase(expert.id)}
                  className="group inline-flex cursor-pointer items-center gap-1 font-semibold text-[color:var(--office-primary)] transition-colors hover:text-[color:var(--office-primary-hover)]"
                >
                  Assign Case
                  <ArrowRight
                    size={13}
                    strokeWidth={1.8}
                    aria-hidden="true"
                    className="transition-transform duration-200 motion-safe:group-hover:translate-x-0.5"
                  />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
