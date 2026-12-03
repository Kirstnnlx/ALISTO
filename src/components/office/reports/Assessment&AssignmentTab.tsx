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
  const [selectedSeverity, setSelectedSeverity] = useState<SeverityLevel | null>(
    null
  );
  const [selectedExpertId, setSelectedExpertId] = useState<string | null>(null);
  const [savingAction, setSavingAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    reportId: string;
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Reject report state
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectReason, setRejectReason] = useState<string>(REJECTION_REASONS[0]);
  const [rejectDetails, setRejectDetails] = useState("");
  const [rejecting, setRejecting] = useState(false);

  const parsedExpertNotes = useMemo(
    () => parseExpertNotes(report.expert_notes, report.revisit_date),
    [report.expert_notes, report.revisit_date]
  );

  const assignedAtIso = useMemo(() => {
    const match = (report.expert_notes ?? "").match(
      /[Expert Assigned At]:\s*([^\n]+)/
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
    [experts, report.assigned_expert_id]
  );

  const hasActualExpertFindings = Boolean(
    parsedExpertNotes.findings || parsedExpertNotes.recommendedAction
  );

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
        (b) => b.toLowerCase() === report.barangay.toLowerCase()
      );

      if (coversReportBarangay) {
        score += 4;
        reasons.push(`Covers Brgy. ${report.barangay}`);
      }

      score -= exp.activeCases;
      reasons.push(
        `${exp.activeCases} active case${exp.activeCases === 1 ? "" : "s"}`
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

  const normalizedSeverity =
    (SEVERITY_OPTIONS.find(
      (s) => s.toLowerCase() === report.ai_severity.toLowerCase()
    ) as SeverityLevel) ?? "Moderate";

  const currentSeverity = selectedSeverity ?? normalizedSeverity;
  const currentExpertId = selectedExpertId ?? report.assigned_expert_id ?? "";
  const activeFeedback = feedback?.reportId === report.id ? feedback : null;
  const isClosed = ["rejected", "resolved"].includes(
    report.status.toLowerCase()
  );

  const canUnassign =
    Boolean(report.assigned_expert_id) &&
    !isClosed &&
    !hasActualExpertFindings;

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

  const handleConfirmSeverity = async () => {
    setSavingAction("severity");
    setFeedback(null);
    try {
      await verifyNoConcurrentEdit();
      await confirmReportSeverity(
        report.id,
        currentSeverity,
        officerId,
        report.updated_at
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
        report.updated_at
      );
      await onRefresh();
      setSelectedExpertId(null);
      const chosen = experts.find((e) => e.id === currentExpertId);
      setFeedback({
        reportId: report.id,
        type: "success",
        message: `${
          report.assigned_expert_id ? "Reassigned" : "Assigned"
        } ${chosen?.full_name ?? "specialist"} to ${report.reference_code}.`,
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
        report.updated_at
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

  const handleUnassignExpert = async () => {
    if (!canUnassign || !report.assigned_expert_id) return;
    setSavingAction("unassign-expert");
    setFeedback(null);
    try {
      const liveNotes = await verifyNoConcurrentEdit();
      const liveParsed = parseExpertNotes(liveNotes, report.revisit_date);
      if (liveParsed.findings || liveParsed.recommendedAction) {
        await onRefresh();
        throw new Error(
          "The Field Expert just logged on-site inspection findings. Unassigning is now locked to protect the audit record."
        );
      }

      const now = new Date().toISOString();
      const prevExpert = experts.find(
        (e) => e.id === report.assigned_expert_id
      );

      const nextStatus = ["under_review", "needs_info"].includes(
        report.status.toLowerCase()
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
          `Failed to update report status: ${reportError.message}`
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
            !line.startsWith("[Expert Assigned At]:")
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
          { onConflict: "report_id" }
        );

      if (assessError) {
        throw new Error(
          `Failed to record rejection reason: ${assessError.message}`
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
    <div className="space-y-4">
      {activeFeedback && (
        <div
          role="alert"
          className={`rounded-xl border p-3 text-xs font-medium ${
            activeFeedback.type === "success"
              ? "border-alisto-leaf/30 bg-alisto-leaf/10 text-alisto-leaf"
              : "border-alisto-danger/30 bg-alisto-danger/10 text-alisto-danger"
          }`}
        >
          {activeFeedback.message}
        </div>
      )}

      {/* AI Preliminary Severity Box */}
      <div className="space-y-2.5 rounded-2xl border border-alisto-leaf bg-alisto-olive/20 p-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-bold text-alisto-primary">
            <Cpu size={15} />
            <span>AI Preliminary Severity &amp; Classification</span>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              report.severity_confirmed
                ? "bg-green-100 text-green-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            {report.severity_confirmed
              ? "OCVAS Confirmed"
              : "Unverified AI Suggestion"}
          </span>
        </div>

        <p className="text-alisto-text/85">
          Category: <strong>{report.category}</strong> • Submitted on{" "}
          {new Date(report.created_at).toLocaleDateString("en-PH", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </p>

        {(report.ai_classification || report.ai_rationale) && (
          <div className="space-y-1 rounded-xl border border-alisto-leaf/30 bg-white/80 p-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-alisto-primary">
                Diagnosis:{" "}
                {report.ai_classification || "Preliminary Assessment"}
              </span>
              {typeof report.ai_confidence === "number" &&
                report.ai_confidence > 0 && (
                  <span className="rounded-full bg-alisto-olive/30 px-2 py-0.5 text-[11px] font-semibold text-alisto-primary">
                    {Math.round(report.ai_confidence)}% AI confidence
                  </span>
                )}
            </div>
            {report.ai_rationale && (
              <p className="leading-relaxed text-alisto-text/85">
                {report.ai_rationale}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <select
            aria-label="Severity level"
            disabled={isClosed}
            value={currentSeverity}
            onChange={(e) =>
              setSelectedSeverity(e.target.value as SeverityLevel)
            }
            className="rounded-xl border border-alisto-surface-border bg-white px-3 py-1.5 text-xs font-semibold text-alisto-primary focus:border-alisto-terracotta focus:outline-none disabled:opacity-50"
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
            className="inline-flex items-center gap-1.5 rounded-xl bg-alisto-leaf px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-alisto-green disabled:opacity-50"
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

      {/* Farmer & Location Info Grid */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-alisto-surface-border bg-alisto-bubble-bg p-4 text-xs sm:grid-cols-2">
        <div>
          <span className="block text-[11px] text-alisto-muted">
            Farmer Name
          </span>
          <strong className="text-alisto-text">{report.farmer_name}</strong>
        </div>
        <div>
          <span className="block text-[11px] text-alisto-muted">
            Profile-Verified Farm Location
          </span>
          <strong className="text-alisto-text">Brgy. {report.barangay}</strong>
        </div>
        <div>
          <span className="block text-[11px] text-alisto-muted">
            GPS Latitude / Longitude
          </span>
          <strong className="font-mono text-alisto-text">
            {report.latitude && report.longitude
              ? `${report.latitude.toFixed(4)}° N, ${report.longitude.toFixed(4)}° E`
              : "Not tagged"}
          </strong>
        </div>
        <div>
          <span className="block text-[11px] text-alisto-muted">
            Report Category
          </span>
          <strong className="text-alisto-text">{report.category}</strong>
        </div>
      </div>

      {/* Farmer Observation */}
      <div className="rounded-2xl border border-alisto-surface-border bg-alisto-bubble-bg p-4 text-xs">
        <span className="mb-1 block text-[11px] font-bold text-alisto-muted">
          Farmer Field Observation (Detalye ng Ulat)
        </span>
        <p className="leading-relaxed text-alisto-text">{report.description}</p>
      </div>

      {/* Photo Evidence */}
      <div className="flex items-center gap-3.5 rounded-2xl border border-alisto-surface-border bg-alisto-bubble-bg p-3.5">
        {report.photo_url ? (
          <a
            href={report.photo_url}
            target="_blank"
            rel="noreferrer"
            className="h-16 w-20 shrink-0 overflow-hidden rounded-xl border border-alisto-surface-border"
          >
            <img
              src={report.photo_url}
              alt={`${report.crop_type} evidence`}
              className="h-full w-full object-cover"
            />
          </a>
        ) : (
          <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-xl border border-alisto-surface-border bg-alisto-surface text-alisto-muted">
            <ImageOff size={18} />
          </div>
        )}
        <div className="text-xs">
          <div className="flex items-center gap-1.5 font-bold text-alisto-primary">
            <Camera size={14} />
            <span>Uploaded Crop Photo Evidence</span>
          </div>
          <p className="mt-0.5 text-[11px] text-alisto-muted">
            {report.photo_url
              ? "Click thumbnail to inspect full-resolution field photo"
              : "No photo attached to this report"}
          </p>
        </div>
      </div>

      {/* Specialist Assignment */}
      <div className="space-y-3 rounded-2xl border border-alisto-surface-border bg-alisto-bubble-bg p-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-alisto-primary">
            Specialist Assignment (Auto-Match or Manual)
          </span>
          {recommendedMatch && (
            <button
              type="button"
              disabled={isClosed || savingAction === "auto-expert"}
              onClick={handleAutoAssign}
              className="inline-flex items-center gap-1 rounded-xl bg-alisto-terracotta-dark px-3 py-1.5 text-[11.5px] font-semibold text-alisto-cream hover:opacity-90 disabled:opacity-50"
            >
              <Zap size={12} />
              <span>Auto-Assign Best Specialist</span>
            </button>
          )}
        </div>

        {/* Current Assignment & Date Banner */}
        {report.assigned_expert_id && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-[11.5px] text-emerald-950">
            <div>
              <strong>Currently Assigned:</strong>{" "}
              {assignedExpertObj?.full_name ?? "Assigned Field Specialist"}
            </div>
            {assignedAtIso && (
              <div className="inline-flex items-center gap-1 font-medium text-emerald-800">
                <CalendarClock size={12} />
                <span>Assigned: {formatAuditDateTime(assignedAtIso)}</span>
              </div>
            )}
          </div>
        )}

        {recommendedMatch && (
          <div className="rounded-xl border border-alisto-surface-border bg-white px-3 py-2 text-[11.5px]">
            <strong>Recommended Match:</strong>{" "}
            {recommendedMatch.expert.full_name}{" "}
            <span className="text-alisto-muted">
              ({recommendedMatch.reasonText})
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <select
            aria-label="Select Field Expert by specialization"
            disabled={isClosed}
            value={currentExpertId}
            onChange={(e) => setSelectedExpertId(e.target.value)}
            className={`rounded-xl border border-alisto-surface-border bg-white px-3 py-2 text-xs font-medium text-alisto-primary focus:border-alisto-terracotta focus:outline-none disabled:opacity-50 ${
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

          <button
            type="button"
            disabled={isClosed || savingAction === "expert"}
            onClick={handleAssignManual}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-alisto-primary px-4 py-2 text-xs font-semibold text-alisto-cream hover:bg-alisto-plum disabled:opacity-50 ${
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

          {canUnassign && (
            <button
              type="button"
              disabled={savingAction === "unassign-expert"}
              onClick={handleUnassignExpert}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-alisto-danger/40 bg-white px-3 py-2 text-xs font-semibold text-alisto-danger hover:bg-alisto-danger hover:text-white disabled:opacity-50 sm:col-span-3"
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

        {Boolean(report.assigned_expert_id) &&
          hasActualExpertFindings &&
          !isClosed && (
            <p className="text-[11px] text-alisto-muted">
              On-site inspection findings are already logged. Unassigning is
              locked to preserve the audit record; you may still{" "}
              <strong>Reassign</strong> to another specialist if needed.
            </p>
          )}
      </div>

      {/* OCVAS Report Rejection */}
      {!isClosed ? (
        <div className="rounded-2xl border border-alisto-danger/25 bg-alisto-danger/5 p-4 text-xs">
          {!showRejectBox ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong className="text-alisto-danger">
                  Invalid or Duplicate Report?
                </strong>
                <p className="mt-0.5 text-[11px] text-alisto-muted">
                  Close this submission without dispatching a field specialist.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRejectBox(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-alisto-danger/40 bg-white px-3.5 py-1.5 text-xs font-semibold text-alisto-danger hover:bg-alisto-danger hover:text-white"
              >
                <Ban size={13} />
                <span>Reject Report</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="font-bold text-alisto-danger">
                Reject Report ({report.reference_code})
              </div>

              <div className="flex flex-wrap gap-1.5">
                {REJECTION_REASONS.map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setRejectReason(reason)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      rejectReason === reason
                        ? "bg-alisto-danger text-white"
                        : "border border-alisto-surface-border bg-white text-alisto-text hover:bg-alisto-bubble-bg"
                    }`}
                  >
                    {reason}
                  </button>
                ))}
              </div>

              <textarea
                rows={2}
                value={rejectDetails}
                onChange={(e) => setRejectDetails(e.target.value)}
                placeholder="Optional note for farmer / audit log..."
                className="w-full rounded-xl border border-alisto-surface-border bg-white p-2.5 text-xs text-alisto-text focus:border-alisto-danger focus:outline-none"
              />

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={rejecting}
                  onClick={() => setShowRejectBox(false)}
                  className="rounded-xl border border-alisto-surface-border bg-white px-3 py-1.5 text-xs font-semibold text-alisto-muted hover:text-alisto-text"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={rejecting}
                  onClick={handleRejectReport}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-alisto-danger px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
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
          <div className="rounded-2xl border border-alisto-danger/25 bg-alisto-danger/5 p-4 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-alisto-danger">
              <Ban size={13} />
              <span>OCVAS Rejection Reason</span>
            </div>
            <p className="mt-1 leading-relaxed text-alisto-text">
              {parsedExpertNotes.rejectionReason}
            </p>
          </div>
        )
      )}
    </div>
  );
}