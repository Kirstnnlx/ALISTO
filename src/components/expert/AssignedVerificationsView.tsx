import { useState, useMemo } from "react";
import AssignedCasesList from "./verifications/AssignedCasesList";
import ExpertChecklistTab from "./verifications/ExpertChecklistTab";
import ExpertFarmerReportTab from "./verifications/ExpertFarmerReportTab";
import type {
  ExpertAssignedCase,
  ExpertCaseTab,
  ExpertQueueFilter,
} from "../../lib/services/expert";

interface AssignedVerificationsViewProps {
  cases: ExpertAssignedCase[];
  onRefresh: () => Promise<void>;
  initialSelectedCaseId?: string | null;
}

export default function AssignedVerificationsView({
  cases,
  onRefresh,
  initialSelectedCaseId = null,
}: AssignedVerificationsViewProps) {
  const [queueFilter, setQueueFilter] = useState<ExpertQueueFilter>(() => {
    if (!initialSelectedCaseId) return "ACTIVE";
    const target = cases.find((c) => c.id === initialSelectedCaseId);
    if (
      target &&
      ["resolved", "rejected"].includes(target.status.toLowerCase())
    ) {
      return "ALL";
    }
    return "ACTIVE";
  });
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(
    initialSelectedCaseId
  );
  const [activeTab, setActiveTab] = useState<ExpertCaseTab>("verification");

  const displayedCases = useMemo(() => {
    if (queueFilter === "ACTIVE") {
      return cases.filter(
        (c) => !["resolved", "rejected"].includes(c.status.toLowerCase())
      );
    }
    return cases;
  }, [cases, queueFilter]);

  const activeCase = useMemo(() => {
    return (
      displayedCases.find((c) => c.id === selectedCaseId) ??
      displayedCases[0] ??
      null
    );
  }, [displayedCases, selectedCaseId]);

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[340px_1fr]">
      {/* Left Master Queue */}
      <AssignedCasesList
        allCases={cases}
        displayedCases={displayedCases}
        queueFilter={queueFilter}
        onQueueFilterChange={setQueueFilter}
        selectedCaseId={activeCase?.id ?? null}
        onSelectCase={setSelectedCaseId}
      />

      {/* Right Detail Workspace */}
      {!activeCase ? (
        <div className="rounded-2xl border border-alisto-surface-border bg-white p-10 text-center text-xs text-alisto-muted shadow-2xs">
          No assigned verifications found.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-alisto-surface-border bg-white shadow-2xs">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-alisto-surface-border px-5 py-4">
            <div>
              <div className="flex items-center gap-2 text-xs">
                <span className="font-mono font-bold text-alisto-primary">
                  {activeCase.reference_code}
                </span>
                <span className="text-alisto-muted">
                  • Brgy. {activeCase.barangay}
                </span>
              </div>
              <h2 className="mt-1 font-display text-base font-bold capitalize text-alisto-text">
                {activeCase.crop_type} — Field Verification
              </h2>
            </div>

            <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-[11px] font-bold capitalize text-sky-800">
              {activeCase.status.replace("_", " ")}
            </span>
          </div>

          {/* 2-Tab Navigation */}
          <div className="flex gap-5 overflow-x-auto border-b border-alisto-surface-border bg-alisto-bubble-bg px-5">
            <button
              type="button"
              onClick={() => setActiveTab("verification")}
              className={`border-b-2 py-3 text-xs font-semibold whitespace-nowrap transition ${
                activeTab === "verification"
                  ? "border-alisto-terracotta-dark text-alisto-text"
                  : "border-transparent text-alisto-muted hover:text-alisto-text"
              }`}
            >
              1. Field Checklist &amp; Findings
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("farmer")}
              className={`border-b-2 py-3 text-xs font-semibold whitespace-nowrap transition ${
                activeTab === "farmer"
                  ? "border-alisto-terracotta-dark text-alisto-text"
                  : "border-transparent text-alisto-muted hover:text-alisto-text"
              }`}
            >
              2. Farmer Report &amp; GPS
            </button>
          </div>

          {/* Tab Body */}
          <div className="p-5">
            {activeTab === "verification" ? (
              <ExpertChecklistTab
                key={activeCase.id}
                report={activeCase}
                onRefresh={onRefresh}
              />
            ) : (
              <ExpertFarmerReportTab report={activeCase} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}