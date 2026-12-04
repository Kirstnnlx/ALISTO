import { useState, useMemo } from "react";
import {
  Cpu,
  Camera,
  ImageOff,
  Zap,
  Loader2,
  Ban,
  UserX,
  CalendarClock,
} from "lucide-react";

import { supabase } from "../../../lib/supabase";

import {
  assignExpertToReport,
  confirmReportSeverity,
  type OfficeReportItem,
} from "../../../lib/services/office";

import { REPORT_CONFLICT_MESSAGE } from "../../../lib/services/office/officeActions";
import { formatAuditDateTime } from "../../../lib/services/office/officeHelpers";

import {
  parseExpertNotes,
  serializeExpertNotes,
} from "../../../lib/services/expert";

import type { ExpertWithCaseload } from "../dashboard/FieldExpertsList";

const SEVERITY_OPTIONS = ["Critical", "High", "Moderate", "Low"] as const;

type SeverityLevel = (typeof SEVERITY_OPTIONS)[number];

const REJECTION_REASONS = [
  "Duplicate report",
  "Outside Batangas City jurisdiction",
  "Non-agricultural / invalid submission",
  "Insufficient or unclear evidence",
] as const;

interface ReportReviewTabProps {
  report: OfficeReportItem;
  experts: ExpertWithCaseload[];
  officerId?: string;
  onRefresh: () => Promise<void>;
}

export default function ReportReviewTab({
  report,
  experts,
  officerId,
  onRefresh,
}: ReportReviewTabProps) {
  const [selectedSeverity, setSelectedSeverity] =
    useState<SeverityLevel | null>(null);

  const [selectedExpertId, setSelectedExpertId] = useState<string | null>(null);

  const [savingAction, setSavingAction] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    reportId: string;
    type: "success" | "error";
    message: string;
  } | null>(null);

  /* REJECT REPORT STATE */

  const [showRejectBox, setShowRejectBox] = useState(false);

  const [rejectReason, setRejectReason] = useState<string>(
    REJECTION_REASONS[0],
  );

  const [rejectDetails, setRejectDetails] = useState("");

  const [rejecting, setRejecting] = useState(false);

  /* EXPERT NOTES */

  const parsedExpertNotes = useMemo(
    () => parseExpertNotes(report.expert_notes, report.revisit_date),
    [report.expert_notes, report.revisit_date],
  );

  const assignedAtIso = useMemo(() => {
    const match = (report.expert_notes ?? "").match(
      /[Expert Assigned At]:\s*([^\n]+)/,
    );

    return (
      match?.[1]?.trim() ||
      (report.assigned_expert_id ? report.assessment_updated_at : null)
    );
  }, [
    report.expert_notes,
    report.assigned_expert_id,
    report.assessment_updated_at,
  ]);

  const assignedExpertObj = useMemo(
    () => experts.find((e) => e.id === report.assigned_expert_id),
    [experts, report.assigned_expert_id],
  );

  const hasActualExpertFindings = Boolean(
    parsedExpertNotes.findings || parsedExpertNotes.recommendedAction,
  );

  /* GROUP EXPERTS BY SPECIALIZATION */

  const expertsBySpecialization = useMemo(() => {
    const groups = new Map<string, ExpertWithCaseload[]>();

    for (const exp of experts) {
      const spec = exp.specialization?.trim() || "General Field Specialist";

      const list = groups.get(spec) ?? [];

      list.push(exp);

      groups.set(spec, list);
    }

    return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [experts]);

  /* RECOMMENDED SPECIALIST MATCH */

  const recommendedMatch = useMemo(() => {
    if (experts.length === 0) return null;

    let best = experts[0];
    let bestScore = -999;
    let bestReasons: string[] = [];

    for (const exp of experts) {
      let score = 0;

      const reasons: string[] = [];

      const spec = (exp.specialization || "").toLowerCase();

      const cat = report.category.toLowerCase();

      if (
        (cat.includes("peste") &&
          (spec.includes("crop") || spec.includes("protection"))) ||
        (cat.includes("tubig") &&
          (spec.includes("engineer") || spec.includes("irrigation"))) ||
        (cat.includes("panahon") &&
          (spec.includes("horticulture") || spec.includes("calamity")))
      ) {
        score += 5;

        reasons.push("Specialization match");
      }

      const coversReportBarangay = exp.assigned_barangays.some(
        (b) => b.toLowerCase() === report.barangay.toLowerCase(),
      );

      if (coversReportBarangay) {
        score += 4;

        reasons.push(`Covers Brgy. ${report.barangay}`);
      }

      score -= exp.activeCases;

      reasons.push(
        `${exp.activeCases} active case${exp.activeCases === 1 ? "" : "s"}`,
      );

      if (score > bestScore) {
        bestScore = score;
        best = exp;
        bestReasons = reasons;
      }
    }

    return {
      expert: best,
      reasonText: bestReasons.join(" • "),
    };
  }, [report, experts]);

  /* CURRENT REPORT STATE */

  const normalizedSeverity =
    (SEVERITY_OPTIONS.find(
      (s) => s.toLowerCase() === report.ai_severity.toLowerCase(),
    ) as SeverityLevel) ?? "Moderate";

  const currentSeverity = selectedSeverity ?? normalizedSeverity;

  const currentExpertId = selectedExpertId ?? report.assigned_expert_id ?? "";

  const activeFeedback = feedback?.reportId === report.id ? feedback : null;

  const isClosed = ["rejected", "resolved"].includes(
    report.status.toLowerCase(),
  );

  const canUnassign =
    Boolean(report.assigned_expert_id) && !isClosed && !hasActualExpertFindings;

  /* CONCURRENT EDIT PROTECTION */

  const verifyNoConcurrentEdit = async (): Promise<string | null> => {
    const [{ data: liveReport }, { data: liveAssess }] = await Promise.all([
      supabase
        .from("incident_reports")
        .select("status, updated_at")
        .eq("id", report.id)
        .maybeSingle(),

      supabase
        .from("report_assessments")
        .select("updated_at, expert_notes")
        .eq("report_id", report.id)
        .maybeSingle(),
    ]);

    const reportVersionChanged =
      Boolean(report.updated_at) &&
      Boolean(liveReport?.updated_at) &&
      liveReport?.updated_at !== report.updated_at;

    const statusChanged =
      liveReport?.status &&
      liveReport.status.toLowerCase() !== report.status.toLowerCase();

    const assessmentChanged =
      Boolean(report.assessment_updated_at) &&
      Boolean(liveAssess?.updated_at) &&
      liveAssess?.updated_at !== report.assessment_updated_at;

    if (reportVersionChanged || statusChanged || assessmentChanged) {
      await onRefresh();

      setSelectedExpertId(null);
      setSelectedSeverity(null);

      throw new Error(REPORT_CONFLICT_MESSAGE);
    }

    return liveAssess?.expert_notes ?? report.expert_notes ?? "";
  };

  /* CONFIRM SEVERITY */

  const handleConfirmSeverity = async () => {
    setSavingAction("severity");
    setFeedback(null);

    try {
      await verifyNoConcurrentEdit();

      await confirmReportSeverity(
        report.id,
        currentSeverity,
        officerId,
        report.updated_at,
      );

      await onRefresh();

      setSelectedSeverity(null);

      setFeedback({
        reportId: report.id,
        type: "success",
        message: `Confirmed ${currentSeverity} severity for ${report.reference_code}.`,
      });
    } catch (err) {
      setFeedback({
        reportId: report.id,
        type: "error",
        message:
          err instanceof Error ? err.message : "Failed to confirm severity.",
      });
    } finally {
      setSavingAction(null);
    }
  };

  /* MANUAL SPECIALIST ASSIGNMENT */

  const handleAssignManual = async () => {
    if (!currentExpertId) {
      setFeedback({
        reportId: report.id,
        type: "error",
        message: "Please select a Field Expert first.",
      });

      return;
    }

    setSavingAction("expert");
    setFeedback(null);

    try {
      await verifyNoConcurrentEdit();

      await assignExpertToReport(
        report.id,
        currentExpertId,
        officerId,
        report.updated_at,
      );

      await onRefresh();

      setSelectedExpertId(null);

      const chosen = experts.find((e) => e.id === currentExpertId);

      setFeedback({
        reportId: report.id,
        type: "success",
        message: `${report.assigned_expert_id ? "Reassigned" : "Assigned"} ${
          chosen?.full_name ?? "specialist"
        } to ${report.reference_code}.`,
      });
    } catch (err) {
      setFeedback({
        reportId: report.id,
        type: "error",
        message:
          err instanceof Error ? err.message : "Failed to assign expert.",
      });
    } finally {
      setSavingAction(null);
    }
  };

  /* AUTOMATIC SPECIALIST ASSIGNMENT */

  const handleAutoAssign = async () => {
    if (!recommendedMatch) return;

    setSavingAction("auto-expert");
    setFeedback(null);

    try {
      await verifyNoConcurrentEdit();

      await assignExpertToReport(
        report.id,
        recommendedMatch.expert.id,
        officerId,
        report.updated_at,
      );

      await onRefresh();

      setSelectedExpertId(null);

      setFeedback({
        reportId: report.id,
        type: "success",
        message: `Auto-assigned ${recommendedMatch.expert.full_name} to ${report.reference_code}.`,
      });
    } catch (err) {
      setFeedback({
        reportId: report.id,
        type: "error",
        message:
          err instanceof Error ? err.message : "Failed to auto-assign expert.",
      });
    } finally {
      setSavingAction(null);
    }
  };

  /* UNASSIGN SPECIALIST */

  const handleUnassignExpert = async () => {
    if (!canUnassign || !report.assigned_expert_id) {
      return;
    }

    setSavingAction("unassign-expert");
    setFeedback(null);

    try {
      const liveNotes = await verifyNoConcurrentEdit();

      const liveParsed = parseExpertNotes(liveNotes, report.revisit_date);

      if (liveParsed.findings || liveParsed.recommendedAction) {
        await onRefresh();

        throw new Error(
          "The Field Expert just logged on-site inspection findings. Unassigning is now locked to protect the audit record.",
        );
      }

      const now = new Date().toISOString();

      const prevExpert = experts.find(
        (e) => e.id === report.assigned_expert_id,
      );

      const nextStatus = ["under_review", "needs_info"].includes(
        report.status.toLowerCase(),
      )
        ? "pending"
        : report.status;

      let lockQuery = supabase
        .from("incident_reports")
        .update({
          status: nextStatus,
          updated_at: now,
        })
        .eq("id", report.id);

      if (report.updated_at) {
        lockQuery = lockQuery.eq("updated_at", report.updated_at);
      }

      const { data: lockedRows, error: reportError } =
        await lockQuery.select("id");

      if (reportError) {
        throw new Error(
          `Failed to update report status: ${reportError.message}`,
        );
      }

      if (!lockedRows || lockedRows.length === 0) {
        await onRefresh();

        throw new Error(REPORT_CONFLICT_MESSAGE);
      }

      const existingNotes = (liveNotes ?? "")
        .split("\n")
        .filter(
          (line) =>
            !line.startsWith("[OCVAS Unassigned]:") &&
            !line.startsWith("[Expert Assigned At]:"),
        )
        .join("\n")
        .trim();

      const formattedDate = new Date().toLocaleDateString("en-PH", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });

      const unassignStamp = `[OCVAS Unassigned]: ${
        prevExpert?.full_name ?? "Field Specialist"
      } unassigned before field inspection on ${formattedDate}`;

      const updatedNotes = [existingNotes, unassignStamp]
        .filter(Boolean)
        .join("\n");

      const { error: assessError } = await supabase
        .from("report_assessments")
        .update({
          assigned_expert_id: null,
          expert_notes: updatedNotes,
          revisit_date: null,
          updated_at: now,
        })
        .eq("report_id", report.id);

      if (assessError) {
        throw new Error(`Failed to unassign expert: ${assessError.message}`);
      }

      await onRefresh();

      setSelectedExpertId(null);

      setFeedback({
        reportId: report.id,
        type: "success",
        message: `Unassigned ${
          prevExpert?.full_name ?? "Field Expert"
        } from ${report.reference_code} and returned case to pending queue.`,
      });
    } catch (err) {
      setFeedback({
        reportId: report.id,
        type: "error",
        message:
          err instanceof Error ? err.message : "Failed to unassign expert.",
      });
    } finally {
      setSavingAction(null);
    }
  };

  /* REJECT REPORT */

  const handleRejectReport = async () => {
    const finalReason = [rejectReason, rejectDetails.trim()]
      .filter(Boolean)
      .join(" — ");

    setRejecting(true);
    setFeedback(null);

    try {
      const liveNotes = await verifyNoConcurrentEdit();

      const liveParsed = parseExpertNotes(liveNotes, report.revisit_date);

      const now = new Date().toISOString();

      let lockQuery = supabase
        .from("incident_reports")
        .update({
          status: "rejected",
          updated_at: now,
        })
        .eq("id", report.id);

      if (report.updated_at) {
        lockQuery = lockQuery.eq("updated_at", report.updated_at);
      }

      const { data: lockedRows, error: reportError } =
        await lockQuery.select("id");

      if (reportError) {
        throw new Error(`Failed to reject report: ${reportError.message}`);
      }

      if (!lockedRows || lockedRows.length === 0) {
        await onRefresh();

        throw new Error(REPORT_CONFLICT_MESSAGE);
      }

      const updatedNotes = serializeExpertNotes({
        ...liveParsed,
        rejectionReason: finalReason,
      });

      const { error: assessError } = await supabase
        .from("report_assessments")
        .upsert(
          {
            report_id: report.id,
            assigned_expert_id: null,
            expert_notes: updatedNotes,
            revisit_date: null,
            updated_at: now,
          },
          {
            onConflict: "report_id",
          },
        );

      if (assessError) {
        throw new Error(
          `Failed to record rejection reason: ${assessError.message}`,
        );
      }

      setShowRejectBox(false);
      setRejectDetails("");

      await onRefresh();

      setFeedback({
        reportId: report.id,
        type: "success",
        message: `Marked ${report.reference_code} as Rejected.`,
      });
    } catch (err) {
      setFeedback({
        reportId: report.id,
        type: "error",
        message:
          err instanceof Error ? err.message : "Failed to reject report.",
      });
    } finally {
      setRejecting(false);
    }
  };

  return (
    <div className="space-y-4 text-[color:var(--office-text)]">
      {/* ACTION FEEDBACK */}

      {activeFeedback && (
        <div
          role="alert"
          className={`rounded-md border p-3 text-xs font-medium ${
            activeFeedback.type === "success"
              ? "border-[var(--office-success)] bg-[var(--office-success-bg)] text-[color:var(--office-success)]"
              : "border-[var(--office-danger)] bg-[var(--office-danger-bg)] text-[color:var(--office-danger)]"
          }`}
        >
          {activeFeedback.message}
        </div>
      )}

      {/* =========================================
          AI PRELIMINARY SEVERITY & CLASSIFICATION
      ========================================= */}

      <div className="space-y-2.5 rounded-[10px] border border-[var(--office-info)] bg-[var(--office-info-bg)] p-4 text-xs">
        {/* AI SECTION HEADER */}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-bold text-[color:var(--office-text)]">
            <Cpu
              size={16}
              className="shrink-0 text-[color:var(--office-info)]"
            />

            <span>AI Preliminary Severity &amp; Classification</span>
          </div>

          {/* VERIFICATION STATUS */}

          <span
            className={`rounded-md border px-2.5 py-0.5 text-[11px] font-bold ${
              report.severity_confirmed
                ? "border-[var(--office-success)] bg-[var(--office-success-bg)] text-[color:var(--office-success)]"
                : "border-[var(--office-warning)] bg-[var(--office-warning-bg)] text-[color:var(--office-warning)]"
            }`}
          >
            {report.severity_confirmed
              ? "OCVAS Confirmed"
              : "Unverified AI Suggestion"}
          </span>
        </div>

        {/* REPORT CATEGORY AND DATE */}

        <p className="text-[color:var(--office-text)]">
          Category: <strong>{report.category}</strong> • Submitted on{" "}
          {new Date(report.created_at).toLocaleDateString("en-PH", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </p>

        {/* AI DIAGNOSIS */}

        {(report.ai_classification || report.ai_rationale) && (
          <div className="space-y-1.5 rounded-md border border-[var(--office-info)] bg-[var(--office-surface)] p-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[color:var(--office-text)]">
                Diagnosis:{" "}
                {report.ai_classification || "Preliminary Assessment"}
              </span>

              {/* AI CONFIDENCE */}

              {typeof report.ai_confidence === "number" &&
                report.ai_confidence > 0 && (
                  <span className="rounded-md border border-[var(--office-info)] bg-[var(--office-info-bg)] px-2 py-0.5 text-[11px] font-semibold text-[color:var(--office-info)]">
                    {Math.round(report.ai_confidence)}% AI confidence
                  </span>
                )}
            </div>

            {/* AI RATIONALE */}

            {report.ai_rationale && (
              <p className="leading-relaxed text-[color:var(--office-text)]">
                {report.ai_rationale}
              </p>
            )}
          </div>
        )}

        {/* SEVERITY CONFIRMATION */}

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <select
            aria-label="Severity level"
            disabled={isClosed}
            value={currentSeverity}
            onChange={(e) =>
              setSelectedSeverity(e.target.value as SeverityLevel)
            }
            className="rounded-md border border-[var(--office-border-strong)] bg-[var(--office-surface)] px-3 py-1.5 text-xs font-semibold text-[color:var(--office-text)] focus:border-[var(--office-primary)] focus:outline-none disabled:opacity-50"
          >
            {SEVERITY_OPTIONS.map((sev) => (
              <option key={sev} value={sev}>
                {sev}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={isClosed || savingAction === "severity"}
            onClick={handleConfirmSeverity}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#30755D] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#28634F] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {savingAction === "severity" && (
              <Loader2 size={12} className="animate-spin" />
            )}

            <span>
              {report.severity_confirmed
                ? "Update Confirmed Severity"
                : "Confirm Severity Level"}
            </span>
          </button>
        </div>
      </div>

      {/* =========================================
          FARMER & LOCATION INFORMATION
      ========================================= */}

      <div className="grid grid-cols-1 gap-3 rounded-[10px] border border-[var(--office-border-strong)] bg-[var(--office-surface)] p-4 text-xs sm:grid-cols-2">
        {/* FARMER NAME */}

        <div>
          <span className="block text-[11px] text-[color:var(--office-text-secondary)]">
            Farmer Name
          </span>

          <strong className="text-[color:var(--office-text)]">
            {report.farmer_name}
          </strong>
        </div>

        {/* FARM LOCATION */}

        <div>
          <span className="block text-[11px] text-[color:var(--office-text-secondary)]">
            Profile-Verified Farm Location
          </span>

          <strong className="text-[color:var(--office-text)]">
            Brgy. {report.barangay}
          </strong>
        </div>

        {/* GPS COORDINATES */}

        <div>
          <span className="block text-[11px] text-[color:var(--office-text-secondary)]">
            GPS Latitude / Longitude
          </span>

          <strong className="font-mono text-[color:var(--office-text)]">
            {report.latitude && report.longitude
              ? `${report.latitude.toFixed(4)}° N, ${report.longitude.toFixed(4)}° E`
              : "Not tagged"}
          </strong>
        </div>

        {/* REPORT CATEGORY */}

        <div>
          <span className="block text-[11px] text-[color:var(--office-text-secondary)]">
            Report Category
          </span>

          <strong className="text-[color:var(--office-text)]">
            {report.category}
          </strong>
        </div>
      </div>

      {/* =========================================
          FARMER FIELD OBSERVATION
      ========================================= */}

      <div className="rounded-[10px] border border-[var(--office-border-strong)] bg-[var(--office-surface)] p-4 text-xs">
        <span className="mb-1 block text-[11px] font-bold text-[color:var(--office-text-secondary)]">
          Farmer Field Observation (Detalye ng Ulat)
        </span>

        <p className="leading-relaxed text-[color:var(--office-text)]">
          {report.description}
        </p>
      </div>

      {/* =========================================
          PHOTO EVIDENCE
      ========================================= */}

      <div className="flex items-center gap-3.5 rounded-[10px] border border-[var(--office-border-strong)] bg-[var(--office-surface)] p-3.5">
        {report.photo_url ? (
          <a
            href={report.photo_url}
            target="_blank"
            rel="noreferrer"
            className="h-16 w-20 shrink-0 overflow-hidden rounded-md border border-[var(--office-border-strong)]"
          >
            <img
              src={report.photo_url}
              alt={`${report.crop_type} evidence`}
              className="h-full w-full object-cover"
            />
          </a>
        ) : (
          <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-md border border-[var(--office-border-strong)] bg-[var(--office-surface-subtle)] text-[color:var(--office-text-secondary)]">
            <ImageOff size={18} />
          </div>
        )}

        <div className="text-xs">
          <div className="flex items-center gap-1.5 font-bold text-[color:var(--office-text)]">
            <Camera size={14} />

            <span>Uploaded Crop Photo Evidence</span>
          </div>

          <p className="mt-0.5 text-[11px] text-[color:var(--office-text-secondary)]">
            {report.photo_url
              ? "Click thumbnail to inspect full-resolution field photo"
              : "No photo attached to this report"}
          </p>
        </div>
      </div>

      {/* =========================================
          SPECIALIST ASSIGNMENT
      ========================================= */}

      <div className="space-y-3 rounded-[10px] border border-[var(--office-border-strong)] border-t-[3px] border-t-[var(--office-warning)] bg-[var(--office-surface)] p-4 text-xs">
        {/* ASSIGNMENT HEADER */}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-[color:var(--office-warning)]">
            Specialist Assignment (Auto-Match or Manual)
          </span>

          {/* AUTO ASSIGN BUTTON */}

          {recommendedMatch && (
            <button
              type="button"
              disabled={isClosed || savingAction === "auto-expert"}
              onClick={handleAutoAssign}
              className="inline-flex items-center gap-1 rounded-md bg-[#365F7D] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#294C66] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Zap size={12} />

              <span>Auto-Assign Best Specialist</span>
            </button>
          )}
        </div>

        {/* CURRENT ASSIGNMENT AND DATE */}

        {report.assigned_expert_id && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--office-success)] bg-[var(--office-success-bg)] px-3 py-2 text-[11.5px] text-[color:var(--office-text)]">
            <div>
              <strong>Currently Assigned:</strong>{" "}
              {assignedExpertObj?.full_name ?? "Assigned Field Specialist"}
            </div>

            {assignedAtIso && (
              <div className="inline-flex items-center gap-1 font-medium text-[color:var(--office-success)]">
                <CalendarClock size={12} />

                <span>Assigned: {formatAuditDateTime(assignedAtIso)}</span>
              </div>
            )}
          </div>
        )}

        {/* RECOMMENDED SPECIALIST */}

        {recommendedMatch && (
          <div className="rounded-md border border-[var(--office-border-strong)] bg-[var(--office-surface-subtle)] px-3 py-2 text-[11.5px] text-[color:var(--office-text)]">
            <strong>Recommended Match:</strong>{" "}
            {recommendedMatch.expert.full_name}{" "}
            <span className="text-[color:var(--office-text-secondary)]">
              ({recommendedMatch.reasonText})
            </span>
          </div>
        )}

        {/* MANUAL ASSIGNMENT CONTROLS */}

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          {/* SPECIALIST SELECT */}

          <select
            aria-label="Select Field Expert by specialization"
            disabled={isClosed}
            value={currentExpertId}
            onChange={(e) => setSelectedExpertId(e.target.value)}
            className={`rounded-md border border-[var(--office-border-strong)] bg-[var(--office-surface)] px-3 py-2 text-xs font-medium text-[color:var(--office-text)] focus:border-[var(--office-primary)] focus:outline-none disabled:opacity-50 ${
              canUnassign ? "sm:col-span-6" : "sm:col-span-8"
            }`}
          >
            <option value="">Select Field Expert...</option>

            {expertsBySpecialization.map(([specialization, list]) => (
              <optgroup key={specialization} label={specialization}>
                {list.map((exp) => (
                  <option key={exp.id} value={exp.id}>
                    {exp.full_name} ({exp.activeCases} active)
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          {/* ASSIGN OR REASSIGN */}

          <button
            type="button"
            disabled={isClosed || savingAction === "expert"}
            onClick={handleAssignManual}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md bg-[#986921] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#80561B] disabled:cursor-not-allowed disabled:opacity-50 ${
              canUnassign ? "sm:col-span-3" : "sm:col-span-4"
            }`}
          >
            {savingAction === "expert" && (
              <Loader2 size={12} className="animate-spin" />
            )}

            <span>
              {report.assigned_expert_id ? "Reassign" : "Assign Selected"}
            </span>
          </button>

          {/* UNASSIGN SPECIALIST */}

          {canUnassign && (
            <button
              type="button"
              disabled={savingAction === "unassign-expert"}
              onClick={handleUnassignExpert}
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--office-danger)] bg-[var(--office-surface)] px-3 py-2 text-xs font-semibold text-[color:var(--office-danger)] transition-colors hover:bg-[#AB3939] hover:text-white disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-3"
            >
              {savingAction === "unassign-expert" ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <UserX size={13} />
              )}

              <span>Unassign</span>
            </button>
          )}
        </div>

        {/* ASSIGNMENT LOCK NOTICE */}

        {Boolean(report.assigned_expert_id) &&
          hasActualExpertFindings &&
          !isClosed && (
            <p className="text-[11px] text-[color:var(--office-text-secondary)]">
              On-site inspection findings are already logged. Unassigning is
              locked to preserve the audit record; you may still{" "}
              <strong>Reassign</strong> to another specialist if needed.
            </p>
          )}
      </div>

      {/* =========================================
          OCVAS REPORT REJECTION
      ========================================= */}

      {!isClosed ? (
        <div className="rounded-[10px] border border-[var(--office-danger)] bg-[var(--office-danger-bg)] p-4 text-xs">
          {!showRejectBox ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong className="text-[color:var(--office-danger)]">
                  Invalid or Duplicate Report?
                </strong>

                <p className="mt-0.5 text-[11px] text-[color:var(--office-text-secondary)]">
                  Close this submission without dispatching a field specialist.
                </p>
              </div>

              {/* OPEN REJECTION FORM */}

              <button
                type="button"
                onClick={() => setShowRejectBox(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--office-danger)] bg-[var(--office-surface)] px-3.5 py-1.5 text-xs font-semibold text-[color:var(--office-danger)] transition-colors hover:bg-[#AB3939] hover:text-white"
              >
                <Ban size={13} />

                <span>Reject Report</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {/* REJECTION FORM HEADER */}

              <div className="font-bold text-[color:var(--office-danger)]">
                Reject Report ({report.reference_code})
              </div>

              {/* REJECTION REASONS */}

              <div className="flex flex-wrap gap-1.5">
                {REJECTION_REASONS.map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setRejectReason(reason)}
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      rejectReason === reason
                        ? "border-[#AB3939] bg-[#AB3939] text-white"
                        : "border-[var(--office-border-strong)] bg-[var(--office-surface)] text-[color:var(--office-text)] hover:bg-[var(--office-surface-hover)]"
                    }`}
                  >
                    {reason}
                  </button>
                ))}
              </div>

              {/* OPTIONAL REJECTION DETAILS */}

              <textarea
                rows={2}
                value={rejectDetails}
                onChange={(e) => setRejectDetails(e.target.value)}
                placeholder="Optional note for farmer / audit log..."
                className="w-full rounded-md border border-[var(--office-border-strong)] bg-[var(--office-surface)] p-2.5 text-xs text-[color:var(--office-text)] placeholder:text-[color:var(--office-text-secondary)] focus:border-[var(--office-danger)] focus:outline-none"
              />

              {/* REJECTION FORM ACTIONS */}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={rejecting}
                  onClick={() => setShowRejectBox(false)}
                  className="rounded-md border border-[var(--office-border-strong)] bg-[var(--office-surface)] px-3 py-1.5 text-xs font-semibold text-[color:var(--office-text-secondary)] transition-colors hover:text-[color:var(--office-text)] disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={rejecting}
                  onClick={handleRejectReport}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#AB3939] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#902F2F] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {rejecting && <Loader2 size={12} className="animate-spin" />}

                  <span>Confirm Rejection</span>
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        parsedExpertNotes.rejectionReason && (
          <div className="rounded-[10px] border border-[var(--office-danger)] bg-[var(--office-danger-bg)] p-4 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-[color:var(--office-danger)]">
              <Ban size={13} />

              <span>OCVAS Rejection Reason</span>
            </div>

            <p className="mt-1 leading-relaxed text-[color:var(--office-text)]">
              {parsedExpertNotes.rejectionReason}
            </p>
          </div>
        )
      )}
    </div>
  );
}
