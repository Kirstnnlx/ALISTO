import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import AssignedCasesList from "./AssignedCasesList";
import ExpertChecklistTab from "./ExpertChecklistTab";
import ExpertFarmerReportTab from "./ExpertFarmerReportTab";
import type {
  ExpertAssignedCase,
  ExpertCaseTab,
  ExpertQueueFilter,
} from "../../../lib/services/expert";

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
  const [baselineVersion, setBaselineVersion] = useState<{
    caseId: string;
    updatedAt: string | null;
  } | null>(null);

  const onRefreshRef = useRef(onRefresh);
  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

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

  const activeCaseId = activeCase?.id ?? null;
  const activeCaseUpdatedAt = activeCase?.updated_at ?? null;

  // Sync baseline version when selected case changes (avoids setState in useEffect)
  if (!activeCaseId && baselineVersion !== null) {
    setBaselineVersion(null);
  } else if (activeCaseId && baselineVersion?.caseId !== activeCaseId) {
    setBaselineVersion({
      caseId: activeCaseId,
      updatedAt: activeCaseUpdatedAt,
    });
  }

  // Fresh read whenever the active case changes so expert never edits stale state
  useEffect(() => {
    if (!activeCaseId) return;
    void onRefreshRef.current().catch(() => {});
  }, [activeCaseId]);

  const hasRemoteUpdate =
    Boolean(activeCase) &&
    Boolean(baselineVersion) &&
    baselineVersion?.caseId === activeCase?.id &&
    Boolean(baselineVersion?.updatedAt) &&
    Boolean(activeCase?.updated_at) &&
    baselineVersion?.updatedAt !== activeCase?.updated_at;

  const handleSyncAndRefresh = async () => {
    await onRefresh();
    if (activeCase) {
      setBaselineVersion({
        caseId: activeCase.id,
        updatedAt: activeCase.updated_at ?? null,
      });
    }
  };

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

          {hasRemoteUpdate && (
            <div
              role="status"
              className="flex items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-5 py-2.5 text-xs text-amber-900"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle size={14} className="shrink-0 text-amber-700" />
                <span>
                  Updated by OCVAS while you were reviewing. Your unsaved draft
                  is intact—sync before saving if needed.
                </span>
              </div>
              <button
                type="button"
                onClick={() => void handleSyncAndRefresh()}
                className="shrink-0 rounded-lg bg-amber-800 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-900"
              >
                Acknowledge &amp; Sync
              </button>
            </div>
          )}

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
                onRefresh={handleSyncAndRefresh}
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