import { useEffect, useMemo, useRef, useState } from "react";

import { AlertTriangle, ClipboardList, MapPin, Inbox } from "lucide-react";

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

/* =========================================
   REPORT STATUS STYLING
========================================= */

function getStatusClass(status: string): string {
  switch (status.toLowerCase()) {
    case "pending":
    case "needs_info":
      return "bg-(--expert-badge-warning-bg) text-(--expert-badge-warning-text)";

    case "under_review":
      return "bg-(--expert-badge-info-bg) text-(--expert-badge-info-text)";

    case "verified":
    case "resolved":
      return "bg-(--expert-badge-success-bg) text-(--expert-badge-success-text)";

    case "rejected":
      return "bg-(--expert-badge-danger-bg) text-(--expert-badge-danger-text)";

    default:
      return "bg-(--expert-badge-neutral-bg) text-(--expert-badge-neutral-text)";
  }
}

/* =========================================
   VERIFICATION WORKSPACE TABS
========================================= */

const WORKSPACE_TABS = [
  {
    key: "verification",
    label: "1. Field Checklist & Findings",
    icon: ClipboardList,
  },
  {
    key: "farmer",
    label: "2. Farmer Report & GPS",
    icon: MapPin,
  },
] as const;

/* =========================================
   ASSIGNED VERIFICATIONS WORKSPACE
========================================= */

export default function AssignedVerificationsView({
  cases,
  onRefresh,
  initialSelectedCaseId = null,
}: AssignedVerificationsViewProps) {
  /* =========================================
     QUEUE FILTER AND CASE SELECTION
  ========================================= */

  const [queueFilter, setQueueFilter] = useState<ExpertQueueFilter>(() => {
    if (!initialSelectedCaseId) {
      return "ACTIVE";
    }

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
    initialSelectedCaseId,
  );

  const [activeTab, setActiveTab] = useState<ExpertCaseTab>("verification");

  /* =========================================
     BASELINE REPORT VERSION
  ========================================= */

  const [syncNextUpdate, setSyncNextUpdate] = useState(false);

  const [baselineVersion, setBaselineVersion] = useState<{
    caseId: string;
    updatedAt: string | null;
  } | null>(null);

  const onRefreshRef = useRef(onRefresh);

  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  /* =========================================
     FILTERED REPORT QUEUE
  ========================================= */

  const displayedCases = useMemo(() => {
    if (queueFilter === "ACTIVE") {
      return cases.filter(
        (c) => !["resolved", "rejected"].includes(c.status.toLowerCase()),
      );
    }

    return cases;
  }, [cases, queueFilter]);

  /* =========================================
     CURRENTLY SELECTED REPORT
  ========================================= */

  const activeCase = useMemo(() => {
    return (
      displayedCases.find((c) => c.id === selectedCaseId) ??
      displayedCases[0] ??
      null
    );
  }, [displayedCases, selectedCaseId]);

  const activeCaseId = activeCase?.id ?? null;

  const activeCaseUpdatedAt = activeCase?.updated_at ?? null;

  /* =========================================
     SYNCHRONIZE BASELINE VERSION
  ========================================= */

  if (!activeCaseId && baselineVersion !== null) {
    setBaselineVersion(null);
    if (syncNextUpdate) {
      setSyncNextUpdate(false);
    }
  } else if (activeCaseId && baselineVersion?.caseId !== activeCaseId) {
    setBaselineVersion({
      caseId: activeCaseId,
      updatedAt: activeCaseUpdatedAt,
    });
    setSyncNextUpdate(true);
  } else if (
    activeCaseId &&
    syncNextUpdate &&
    baselineVersion?.updatedAt !== activeCaseUpdatedAt
  ) {
    setSyncNextUpdate(false);
    setBaselineVersion({
      caseId: activeCaseId,
      updatedAt: activeCaseUpdatedAt,
    });
  }

  /* =========================================
     REFRESH SELECTED REPORT
  ========================================= */

  useEffect(() => {
    if (!activeCaseId) return;

    let cancelled = false;

    void onRefreshRef.current().catch(() => {
      if (!cancelled) {
        setSyncNextUpdate(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [activeCaseId]);

  /* =========================================
     REMOTE UPDATE DETECTION
  ========================================= */

  const hasRemoteUpdate =
    !syncNextUpdate &&
    Boolean(activeCase) &&
    Boolean(baselineVersion) &&
    baselineVersion?.caseId === activeCase?.id &&
    Boolean(baselineVersion?.updatedAt) &&
    Boolean(activeCase?.updated_at) &&
    baselineVersion?.updatedAt !== activeCase?.updated_at;

  const handleSyncAndRefresh = async () => {
    setSyncNextUpdate(true);

    try {
      await onRefresh();
    } catch (err) {
      setSyncNextUpdate(false);
      throw err;
    }
  };

  /* =========================================
     WORKSPACE LAYOUT
  ========================================= */

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
      {/* =====================================
          LEFT — ASSIGNED CASE QUEUE
      ===================================== */}

      <AssignedCasesList
        allCases={cases}
        displayedCases={displayedCases}
        queueFilter={queueFilter}
        onQueueFilterChange={setQueueFilter}
        selectedCaseId={activeCase?.id ?? null}
        onSelectCase={setSelectedCaseId}
      />

      {/* =====================================
          RIGHT — DETAIL WORKSPACE
      ===================================== */}

      {!activeCase ? (
        /* EMPTY STATE */

        <div className="flex min-h-[220px] flex-col items-center justify-center rounded-[10px] border border-(--expert-border-strong) bg-(--expert-surface) px-6 py-10 text-center shadow-(--expert-shadow-sm)">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-[8px] bg-(--expert-surface-subtle)">
            <Inbox
              size={22}
              strokeWidth={1.6}
              className="text-(--expert-text-secondary)"
              aria-hidden="true"
            />
          </div>

          <p className="text-[12px] font-medium text-(--expert-text-secondary)">
            No assigned verifications found.
          </p>
        </div>
      ) : (
        /* ACTIVE REPORT WORKSPACE */

        <div className="min-w-0 overflow-hidden rounded-[10px] border border-(--expert-border-strong) bg-(--expert-surface) shadow-(--expert-shadow-sm)">
          {/* =================================
              REPORT IDENTIFICATION HEADER
          ================================= */}

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--expert-border) px-4 py-4 sm:px-5">
            <div className="min-w-0 flex-1">
              {/* REFERENCE AND LOCATION */}

              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
                <span className="font-mono font-bold tracking-tight text-(--expert-text)">
                  {activeCase.reference_code}
                </span>

                <span className="text-(--expert-text-secondary)">
                  • Brgy. {activeCase.barangay}
                </span>
              </div>

              {/* REPORT TITLE */}

              <h2 className="mt-1.5 font-display text-[18px] font-extrabold capitalize leading-tight tracking-tight text-(--expert-text)">
                {activeCase.crop_type} — Field Verification
              </h2>
            </div>

            {/* REPORT STATUS */}

            <span
              className={`inline-flex min-h-[24px] shrink-0 items-center justify-center whitespace-nowrap rounded-full border-0 px-3 py-1 text-[11px] font-bold capitalize ${getStatusClass(
                activeCase.status,
              )}`}
            >
              {activeCase.status.toLowerCase() === "needs_info"
                ? "field inspection"
                : activeCase.status.replace(/_/g, " ")}
            </span>
          </div>

          {/* =================================
              REMOTE UPDATE WARNING
          ================================= */}

          {hasRemoteUpdate && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 border-b border-(--expert-warning-border) bg-(--expert-warning-bg) px-4 py-3 sm:px-5"
            >
              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                <AlertTriangle
                  size={17}
                  strokeWidth={1.8}
                  className="mt-0.5 shrink-0 text-(--expert-warning)"
                  aria-hidden="true"
                />

                <span className="text-[11px] font-medium leading-relaxed text-(--expert-text)">
                  Updated by OCVAS while you were reviewing. Your unsaved draft
                  is intact—sync before saving if needed.
                </span>
              </div>

              {/* ACKNOWLEDGE & SYNC */}

              <button
                type="button"
                onClick={() => void handleSyncAndRefresh()}
                className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[6px] border-0 bg-[#986921] px-3 py-1.5 font-semibold text-white transition-colors hover:bg-[#80571B]"
                style={{
                  fontSize: "11px",
                  lineHeight: "16px",
                }}
              >
                Acknowledge &amp; Sync
              </button>
            </div>
          )}

          {/* =================================
              VERIFICATION WORKSPACE TABS
          ================================= */}

          <div className="border-b border-(--expert-border) bg-(--expert-surface-subtle) px-3 py-2.5 sm:px-4">
            <div
              role="group"
              aria-label="Verification workspace views"
              className="flex gap-2 overflow-x-auto"
            >
              {WORKSPACE_TABS.map((tab) => {
                const isActive = activeTab === tab.key;

                const Icon = tab.icon;

                return (
                  <button
                    key={tab.key}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActiveTab(tab.key)}
                    className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-[6px] border px-3 py-2 font-semibold transition-colors ${
                      isActive
                        ? "border-(--expert-tab-active-border) bg-(--expert-tab-active-bg) text-(--expert-tab-active-text)"
                        : "border-(--expert-border) bg-(--expert-surface) text-(--expert-text-secondary) hover:border-(--expert-border-strong) hover:bg-(--expert-surface-hover) hover:text-(--expert-text)"
                    }`}
                    style={{
                      fontSize: "12px",
                      lineHeight: "18px",
                    }}
                  >
                    <Icon
                      size={15}
                      strokeWidth={1.8}
                      className="shrink-0"
                      aria-hidden="true"
                    />

                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* =================================
              ACTIVE TAB CONTENT
          ================================= */}

          <div className="min-w-0 bg-(--expert-surface) p-4 sm:p-5">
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