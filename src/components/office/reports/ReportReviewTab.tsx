import { useState, useMemo } from "react";
import { Cpu, Camera, ImageOff, Zap, Loader2 } from "lucide-react";
import {
  assignExpertToReport,
  confirmReportSeverity,
  type OfficeReportItem,
} from "../../../lib/services/office";
import type { ExpertWithCaseload } from "../FieldExpertsList";

const SEVERITY_OPTIONS = ["Critical", "High", "Moderate", "Low"] as const;
type SeverityLevel = (typeof SEVERITY_OPTIONS)[number];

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

  const handleConfirmSeverity = async () => {
    setSavingAction("severity");
    setFeedback(null);
    try {
      await confirmReportSeverity(report.id, currentSeverity, officerId);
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
      await assignExpertToReport(report.id, currentExpertId, officerId);
      await onRefresh();
      setSelectedExpertId(null);
      const chosen = experts.find((e) => e.id === currentExpertId);
      setFeedback({
        reportId: report.id,
        type: "success",
        message: `Assigned ${chosen?.full_name ?? "specialist"} to ${report.reference_code
          }.`,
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
      await assignExpertToReport(
        report.id,
        recommendedMatch.expert.id,
        officerId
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

  return (
    <div className="space-y-4">
      {activeFeedback && (
        <div
          role="alert"
          className={`rounded-xl border p-3 text-xs font-medium ${activeFeedback.type === "success"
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
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${report.severity_confirmed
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

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <select
            aria-label="Severity level"
            value={currentSeverity}
            onChange={(e) =>
              setSelectedSeverity(e.target.value as SeverityLevel)
            }
            className="rounded-xl border border-alisto-surface-border bg-white px-3 py-1.5 text-xs font-semibold text-alisto-primary focus:border-alisto-terracotta focus:outline-none"
          >
            {SEVERITY_OPTIONS.map((sev) => (
              <option key={sev} value={sev}>
                {sev}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={savingAction === "severity"}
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

      {/* Specialist Assignment (Grouped by Specialization, No Date, No Surveillance) */}
      <div className="space-y-3 rounded-2xl border border-alisto-surface-border bg-alisto-bubble-bg p-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-alisto-primary">
            Specialist Assignment (Auto-Match or Manual)
          </span>
          {recommendedMatch && (
            <button
              type="button"
              disabled={savingAction === "auto-expert"}
              onClick={handleAutoAssign}
              className="inline-flex items-center gap-1 rounded-xl bg-alisto-terracotta-dark px-3 py-1.5 text-[11.5px] font-semibold text-alisto-cream hover:opacity-90 disabled:opacity-50"
            >
              <Zap size={12} />
              <span>Auto-Assign Best Specialist</span>
            </button>
          )}
        </div>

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
            value={currentExpertId}
            onChange={(e) => setSelectedExpertId(e.target.value)}
            className="rounded-xl border border-alisto-surface-border bg-white px-3 py-2 text-xs font-medium text-alisto-primary focus:border-alisto-terracotta focus:outline-none sm:col-span-8"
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
            disabled={savingAction === "expert"}
            onClick={handleAssignManual}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-alisto-primary px-4 py-2 text-xs font-semibold text-alisto-cream hover:bg-alisto-plum disabled:opacity-50 sm:col-span-4"
          >
            {savingAction === "expert" && (
              <Loader2 size={12} className="animate-spin" />
            )}
            <span>Assign Selected</span>
          </button>
        </div>
      </div>
    </div>
  );
}