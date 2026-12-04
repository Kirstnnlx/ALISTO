import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  Check,
  ChevronDown,
  FileText,
  MapPin,
  Megaphone,
  Plus,
  Save,
  Search,
  X,
} from "lucide-react";
import {
  checkActiveZoneConflict,
  generateTopicArticleDraft,
  type BulletinDraftPayload,
  type BulletinType,
  type OcvasBulletin,
} from "../../../lib/services/office/bulletins";

interface WarningComposeFormProps {
  existingBulletins: OcvasBulletin[];
  incomingDraft: BulletinDraftPayload | null;
  editingBulletin: OcvasBulletin | null;
  availableBarangays: string[];
  submitting: boolean;
  onClearIncomingDraft: () => void;
  onCancelEdit: () => void;
  onEditExistingBulletin?: (bulletin: OcvasBulletin) => void;
  onSubmitPublish: (payload: {
    bulletinType: BulletinType;
    title: string;
    targetBarangays: string[];
    content: string;
    clusterKey: string | null;
    expiresAt: string | null;
  }) => Promise<void>;
  onSubmitUpdate: (payload: {
    id: string;
    expectedUpdatedAt: string;
    bulletinType: BulletinType;
    title: string;
    targetBarangays: string[];
    content: string;
    expiresAt: string | null;
  }) => Promise<void>;
}

function daysFromNowLocal(days: number): string {
  const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

function isoToLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

function formatBarangayLabel(name: string): string {
  const trimmed = name.trim();
  return /^brgy\.?\s+/i.test(trimmed) ? trimmed : `Brgy. ${trimmed}`;
}

export default function WarningComposeForm({
  existingBulletins,
  incomingDraft,
  editingBulletin,
  availableBarangays,
  submitting,
  onClearIncomingDraft,
  onCancelEdit,
  onEditExistingBulletin,
  onSubmitPublish,
  onSubmitUpdate,
}: WarningComposeFormProps) {
  const [bulletinType, setBulletinType] = useState<BulletinType>(() =>
    editingBulletin
      ? editingBulletin.bulletin_type
      : incomingDraft
        ? incomingDraft.bulletinType
        : "early_warning",
  );
  const [title, setTitle] = useState(
    () => editingBulletin?.title ?? incomingDraft?.title ?? "",
  );
  const [targetBarangays, setTargetBarangays] = useState<string[]>(
    () =>
      editingBulletin?.target_barangays ?? incomingDraft?.targetBarangays ?? [],
  );
  const [barangayInput, setBarangayInput] = useState("");
  const [isBarangayDropdownOpen, setIsBarangayDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const barangayDropdownRef = useRef<HTMLDivElement>(null);

  const [content, setContent] = useState(
    () => editingBulletin?.content ?? incomingDraft?.content ?? "",
  );
  const [clusterKey, setClusterKey] = useState<string | null>(
    () => editingBulletin?.cluster_key ?? incomingDraft?.clusterKey ?? null,
  );
  const [expiresLocal, setExpiresLocal] = useState<string>(() => {
    if (editingBulletin) return isoToLocalInput(editingBulletin.expires_at);
    if (incomingDraft) {
      return typeof incomingDraft.suggestedExpiryDays === "number"
        ? daysFromNowLocal(incomingDraft.suggestedExpiryDays)
        : "";
    }
    return daysFromNowLocal(7);
  });

  // Extension Guide Assistant controls
  const [aiTopic, setAiTopic] = useState("");
  const [availableSupplies, setAvailableSupplies] = useState("");
  const [isDraftingAi, setIsDraftingAi] = useState(false);
  const [confirmedScopeKey, setConfirmedScopeKey] = useState<string | null>(
    null,
  );
  const [formError, setFormError] = useState<string | null>(null);

  const currentScopeKey = useMemo(
    () =>
      `${bulletinType}:${clusterKey ?? ""}:${[...targetBarangays]
        .map((b) => b.trim().toLowerCase())
        .sort()
        .join(",")}`,
    [bulletinType, clusterKey, targetBarangays],
  );

  const confirmSeparateHazard = confirmedScopeKey === currentScopeKey;

  // Close custom barangay dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        barangayDropdownRef.current &&
        !barangayDropdownRef.current.contains(event.target as Node)
      ) {
        setIsBarangayDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredBarangays = useMemo(() => {
    const q = barangayInput.trim().toLowerCase();
    const selectedSet = new Set(
      targetBarangays.map((b) => b.trim().toLowerCase()),
    );

    return availableBarangays.filter((b) => {
      if (selectedSet.has(b.toLowerCase())) return false;
      if (!q) return true;
      return b.toLowerCase().includes(q);
    });
  }, [availableBarangays, barangayInput, targetBarangays]);

  const hasExactMatch = useMemo(() => {
    const q = barangayInput.trim().toLowerCase();
    if (!q) return true;
    return (
      availableBarangays.some((b) => b.toLowerCase() === q) ||
      targetBarangays.some((b) => b.toLowerCase() === q)
    );
  }, [availableBarangays, barangayInput, targetBarangays]);

  const zoneConflict = useMemo(
    () =>
      checkActiveZoneConflict(existingBulletins, {
        bulletinType,
        targetBarangays,
        clusterKey,
        excludeBulletinId: editingBulletin?.id ?? null,
      }),
    [
      existingBulletins,
      bulletinType,
      targetBarangays,
      clusterKey,
      editingBulletin?.id,
    ],
  );

  const handleAddBarangay = (name: string) => {
    const cleaned = name.trim();
    if (!cleaned) return;

    const canonical =
      availableBarangays.find(
        (b) => b.toLowerCase() === cleaned.toLowerCase(),
      ) ?? cleaned;

    if (
      !targetBarangays.some((b) => b.toLowerCase() === canonical.toLowerCase())
    ) {
      setTargetBarangays((prev) => [...prev, canonical]);
    }
    setBarangayInput("");
    setHighlightedIndex(0);
  };

  const handleBarangayKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const visibleOptions = filteredBarangays.slice(0, 12);
    const totalItems =
      visibleOptions.length + (barangayInput.trim() && !hasExactMatch ? 1 : 0);

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIsBarangayDropdownOpen(true);
      setHighlightedIndex((prev) =>
        totalItems > 0 ? (prev + 1) % totalItems : 0,
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIsBarangayDropdownOpen(true);
      setHighlightedIndex((prev) =>
        totalItems > 0 ? (prev - 1 + totalItems) % totalItems : 0,
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (isBarangayDropdownOpen && visibleOptions[highlightedIndex]) {
        handleAddBarangay(visibleOptions[highlightedIndex]);
      } else if (barangayInput.trim()) {
        handleAddBarangay(barangayInput);
      }
    } else if (e.key === "Escape") {
      setIsBarangayDropdownOpen(false);
    }
  };

  const handleGenerateTopicDraft = async () => {
    if (!aiTopic.trim()) {
      setFormError(
        "Enter a crop, livestock, or pest topic before generating a guide draft.",
      );
      return;
    }
    setIsDraftingAi(true);
    setFormError(null);
    try {
      const draft = await generateTopicArticleDraft({
        topic: aiTopic.trim(),
        targetBarangays,
        availableSupplies: availableSupplies.trim() || undefined,
      });
      setBulletinType("reference_article");
      setClusterKey(null);
      setTitle(draft.title);
      setContent(draft.content);
      setExpiresLocal("");
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to generate guide draft.",
      );
    } finally {
      setIsDraftingAi(false);
    }
  };

  const resetForm = () => {
    setTitle("");
    setTargetBarangays([]);
    setBarangayInput("");
    setIsBarangayDropdownOpen(false);
    setContent("");
    setClusterKey(null);
    setConfirmedScopeKey(null);
    setExpiresLocal(
      bulletinType === "early_warning" ? daysFromNowLocal(7) : "",
    );
    setFormError(null);
    onClearIncomingDraft();
    onCancelEdit();
  };

  const requiresSeparateHazardConfirmation =
    zoneConflict.hasConflict && !zoneConflict.isHardBlock;

  const canSubmit =
    !submitting &&
    !zoneConflict.isHardBlock &&
    (!requiresSeparateHazardConfirmation || confirmSeparateHazard);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!title.trim() || !content.trim()) {
      setFormError("Title and advisory content are required.");
      return;
    }

    if (bulletinType === "early_warning" && targetBarangays.length === 0) {
      setFormError("Select at least one target barangay for an Early Warning.");
      return;
    }

    if (zoneConflict.isHardBlock) {
      setFormError(
        `Active warning ${zoneConflict.conflictingBulletin?.reference_code} was already issued for this outbreak cluster. Edit or archive that alert first.`,
      );
      return;
    }

    if (requiresSeparateHazardConfirmation && !confirmSeparateHazard) {
      setFormError(
        "Confirm that this is a separate hazard from the existing active warning in these barangays before publishing.",
      );
      return;
    }

    const expiresAtIso = expiresLocal
      ? new Date(expiresLocal).toISOString()
      : null;

    try {
      if (editingBulletin) {
        await onSubmitUpdate({
          id: editingBulletin.id,
          expectedUpdatedAt: editingBulletin.updated_at,
          bulletinType,
          title: title.trim(),
          targetBarangays,
          content: content.trim(),
          expiresAt: expiresAtIso,
        });
      } else {
        await onSubmitPublish({
          bulletinType,
          title: title.trim(),
          targetBarangays,
          content: content.trim(),
          clusterKey: bulletinType === "early_warning" ? clusterKey : null,
          expiresAt: expiresAtIso,
        });
      }
      resetForm();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Unable to save bulletin.",
      );
    }
  };

  const visibleDropdownItems = filteredBarangays.slice(0, 12);

  const isEarlyWarning = bulletinType === "early_warning";

  const labelClass =
    "mb-1.5 block text-[12px] font-semibold text-[color:var(--office-text)]";

  const inputClass =
    "w-full min-w-0 rounded-md border border-[var(--office-border-strong)] bg-[var(--office-surface)] px-3 py-2 text-xs text-[color:var(--office-text)] placeholder:text-[color:var(--office-text-secondary)] transition-colors focus:border-[var(--office-primary)] focus:outline-none";

  const sectionClass = "space-y-2 border-t border-[var(--office-border)] pt-4";

  const tabClass =
    "relative flex cursor-pointer items-center justify-center gap-1.5 border-b-[3px] px-1.5 py-3 text-[11px] font-bold transition-colors";

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="min-w-0 rounded-[10px] border border-[var(--office-border-strong)] bg-[var(--office-surface)] text-[color:var(--office-text)]"
    >
      {/* =========================================
          PUBLISHING DESK HEADER
      ========================================= */}

      <div className="rounded-t-[9px] bg-[color:color-mix(in_srgb,#24343D_83%,var(--office-text)_17%)] px-4 py-4 text-white">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.09em] text-[#B8D2C5]">
              <Megaphone size={13} strokeWidth={1.8} className="shrink-0" />

              <span>
                {editingBulletin
                  ? `Editing ${editingBulletin.reference_code}`
                  : clusterKey
                    ? "Outbreak Cluster Draft"
                    : "OCVAS Bulletin Composer"}
              </span>
            </div>

            <h2 className="mt-1.5 font-display text-[19px] font-extrabold leading-tight tracking-tight text-white">
              {editingBulletin
                ? "Update Advisory"
                : "Publish Warning or Article"}
            </h2>
          </div>

          {(editingBulletin || incomingDraft) && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-white/25 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-white/10"
            >
              <X size={12} />

              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* =========================================
          BULLETIN TYPE TABS
      ========================================= */}

      <div className="grid grid-cols-2 gap-3 border-b border-[var(--office-border)] px-4">
        <button
          type="button"
          aria-pressed={isEarlyWarning}
          onClick={() => {
            setBulletinType("early_warning");

            if (!expiresLocal) {
              setExpiresLocal(daysFromNowLocal(7));
            }
          }}
          className={`${tabClass} ${
            isEarlyWarning
              ? "border-[#A54B43] text-[color:var(--office-danger)]"
              : "border-transparent text-[color:var(--office-text-secondary)] hover:text-[color:var(--office-text)]"
          }`}
        >
          <AlertTriangle size={14} strokeWidth={1.8} className="shrink-0" />

          <span>Early Warning</span>
        </button>

        <button
          type="button"
          aria-pressed={!isEarlyWarning}
          onClick={() => {
            setBulletinType("reference_article");
            setClusterKey(null);
            setExpiresLocal("");
          }}
          className={`${tabClass} ${
            !isEarlyWarning
              ? "border-[#30755D] text-[color:var(--office-success)]"
              : "border-transparent text-[color:var(--office-text-secondary)] hover:text-[color:var(--office-text)]"
          }`}
        >
          <FileText size={14} strokeWidth={1.8} className="shrink-0" />

          <span>Reference Article</span>
        </button>
      </div>

      {/* =========================================
          COMPOSER CONTENT
      ========================================= */}

      <div className="space-y-4 p-4">
        {/* =======================================
            AI EXTENSION GUIDE DRAFTING
        ======================================= */}

        {bulletinType === "reference_article" && !editingBulletin && (
          <section
            className="space-y-3 rounded-r-md border-l-[3px] border-[#626F50] p-3"
            style={{
              backgroundColor:
                "color-mix(in srgb, var(--office-surface) 91%, #626F50 9%)",
            }}
          >
            <div className="flex items-center gap-2">
              <BookOpen
                size={15}
                strokeWidth={1.8}
                className="shrink-0 text-[color:var(--office-success)]"
              />

              <h3 className="text-[12px] font-bold text-[color:var(--office-text)]">
                Draft Extension Guide
              </h3>
            </div>

            <input
              type="text"
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              placeholder="Topic (e.g., Fall Armyworm prevention sa mais, Rice Blast)"
              className={inputClass}
            />

            <input
              type="text"
              value={availableSupplies}
              onChange={(e) => setAvailableSupplies(e.target.value)}
              placeholder="Optional: OCVAS supplies/programs to mention"
              className={inputClass}
            />

            <button
              type="button"
              disabled={isDraftingAi}
              onClick={() => void handleGenerateTopicDraft()}
              className="flex min-h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#626F50] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#515E41] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FileText size={14} strokeWidth={1.8} className="shrink-0" />

              <span>
                {isDraftingAi
                  ? "Drafting Tagalog/Taglish Guide..."
                  : "Generate Extension Guide Draft"}
              </span>
            </button>
          </section>
        )}

        {/* =======================================
            ZONE CONFLICT / MULTI-HAZARD NOTICE
        ======================================= */}

        {zoneConflict.hasConflict && zoneConflict.conflictingBulletin && (
          <div
            className={`space-y-2.5 rounded-r-md border-l-[3px] p-3 text-xs ${
              zoneConflict.isHardBlock
                ? "border-[var(--office-danger)] bg-[var(--office-danger-bg)]"
                : "border-[var(--office-warning)] bg-[var(--office-warning-bg)]"
            }`}
          >
            <div
              className={`flex items-start gap-1.5 font-bold ${
                zoneConflict.isHardBlock
                  ? "text-[color:var(--office-danger)]"
                  : "text-[color:var(--office-warning)]"
              }`}
            >
              <AlertTriangle
                size={15}
                strokeWidth={1.8}
                className="mt-0.5 shrink-0"
              />

              <span className="leading-relaxed">
                {zoneConflict.isHardBlock
                  ? `Duplicate Outbreak Cluster Alert (${zoneConflict.conflictingBulletin.reference_code})`
                  : `Active Warning in Selected Barangays (${zoneConflict.coexistingWarnings
                      .map((w) => w.reference_code)
                      .join(", ")})`}
              </span>
            </div>

            {zoneConflict.isHardBlock ? (
              <p className="leading-relaxed text-[color:var(--office-text)]">
                An active Early Warning (
                <strong>{zoneConflict.conflictingBulletin.title}</strong>) was
                already issued for this exact outbreak cluster. Edit or archive
                the existing alert instead of creating a duplicate.
              </p>
            ) : (
              <div className="space-y-2.5 text-[color:var(--office-text)]">
                <p className="leading-relaxed">
                  <strong>{zoneConflict.conflictingBulletin.title}</strong> is
                  currently active in{" "}
                  <strong>
                    {zoneConflict.overlappingBarangays.join(", ")}
                  </strong>
                  . If this is an update to the same issue, edit the existing
                  alert instead.
                </p>

                <label className="flex cursor-pointer items-start gap-2 border-t border-[var(--office-border)] pt-2.5 font-medium">
                  <input
                    type="checkbox"
                    checked={confirmSeparateHazard}
                    onChange={(e) =>
                      setConfirmedScopeKey(
                        e.target.checked ? currentScopeKey : null,
                      )
                    }
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 cursor-pointer accent-[#986921]"
                  />

                  <span className="leading-relaxed">
                    I confirm this is a separate hazard from{" "}
                    {zoneConflict.coexistingWarnings
                      .map((w) => w.reference_code)
                      .join(", ")}{" "}
                    and should be published concurrently.
                  </span>
                </label>
              </div>
            )}

            {onEditExistingBulletin && (
              <div className="pt-0.5">
                <button
                  type="button"
                  onClick={() =>
                    onEditExistingBulletin(zoneConflict.conflictingBulletin!)
                  }
                  className={`cursor-pointer rounded-md px-3 py-1.5 text-[11px] font-semibold text-white transition-colors ${
                    zoneConflict.isHardBlock
                      ? "bg-[#A54B43] hover:bg-[#8F4039]"
                      : "bg-[#986921] hover:bg-[#80591B]"
                  }`}
                >
                  Edit {zoneConflict.conflictingBulletin.reference_code} Instead
                </button>
              </div>
            )}
          </div>
        )}

        {/* =======================================
            FORM VALIDATION MESSAGE
        ======================================= */}

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-r-md border-l-[3px] border-[var(--office-danger)] bg-[var(--office-danger-bg)] p-3 text-xs font-medium text-[color:var(--office-danger)]"
          >
            <AlertTriangle
              size={15}
              strokeWidth={1.8}
              className="mt-0.5 shrink-0"
            />

            <span className="leading-relaxed">{formError}</span>
          </div>
        )}

        {/* =======================================
            HEADLINE / TITLE
        ======================================= */}

        <div>
          <label htmlFor="bulletin-title" className={labelClass}>
            Headline / Title
          </label>

          <input
            id="bulletin-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              isEarlyWarning
                ? "Early Warning: Fall Armyworm Alert sa Maisan"
                : "Karagdagang Kaalaman: Tamang Pangangalaga ng Palay"
            }
            className={`${inputClass} font-medium`}
          />
        </div>

        {/* =======================================
            TARGET BARANGAYS
        ======================================= */}

        <section className={sectionClass}>
          <div ref={barangayDropdownRef} className="relative">
            <div className="mb-2">
              <label
                htmlFor="bulletin-barangays"
                className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px] font-semibold text-[color:var(--office-text)]"
              >
                <MapPin
                  size={14}
                  strokeWidth={1.8}
                  className="shrink-0 text-[color:var(--office-text-secondary)]"
                />

                <span>Target Barangays</span>

                <span className="text-[10px] font-normal text-[color:var(--office-text-secondary)] opacity-80">
                  {isEarlyWarning
                    ? "(Required for Early Warnings)"
                    : "(Leave empty for city-wide broadcast)"}
                </span>
              </label>
            </div>

            <div className="relative flex items-center">
              <Search
                size={14}
                strokeWidth={1.8}
                className="pointer-events-none absolute left-3 text-[color:var(--office-text-secondary)]"
              />

              <input
                id="bulletin-barangays"
                type="text"
                role="combobox"
                aria-expanded={isBarangayDropdownOpen}
                aria-autocomplete="list"
                value={barangayInput}
                onFocus={() => {
                  setIsBarangayDropdownOpen(true);
                  setHighlightedIndex(0);
                }}
                onChange={(e) => {
                  setBarangayInput(e.target.value);
                  setIsBarangayDropdownOpen(true);
                  setHighlightedIndex(0);
                }}
                onKeyDown={handleBarangayKeyDown}
                placeholder="Search Batangas City barangay..."
                className="w-full min-w-0 rounded-md border border-[var(--office-border-strong)] bg-[var(--office-surface)] py-2 pr-8 pl-8 text-xs text-[color:var(--office-text)] placeholder:text-[color:var(--office-text-secondary)] focus:border-[var(--office-primary)] focus:outline-none"
              />

              <button
                type="button"
                tabIndex={-1}
                aria-label="Toggle barangay list"
                onClick={() => setIsBarangayDropdownOpen((prev) => !prev)}
                className="absolute right-2.5 cursor-pointer text-[color:var(--office-text-secondary)] hover:text-[color:var(--office-text)]"
              >
                <ChevronDown
                  size={15}
                  strokeWidth={1.8}
                  className={`transition-transform duration-150 ${
                    isBarangayDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

            {/* FLOATING BARANGAY DROPDOWN */}

            {isBarangayDropdownOpen && (
              <div
                role="listbox"
                className="absolute z-30 mt-1.5 max-h-52 w-full overflow-y-auto rounded-md border border-[var(--office-border-strong)] bg-[var(--office-surface)] p-1.5 shadow-lg"
              >
                {visibleDropdownItems.length > 0 ? (
                  <>
                    {visibleDropdownItems.map((brgy, idx) => {
                      const isHighlighted = idx === highlightedIndex;

                      return (
                        <button
                          key={brgy}
                          type="button"
                          role="option"
                          aria-selected={isHighlighted}
                          onMouseEnter={() => setHighlightedIndex(idx)}
                          onClick={() => handleAddBarangay(brgy)}
                          className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-sm px-2.5 py-2 text-left text-xs transition-colors ${
                            isHighlighted
                              ? "bg-[var(--office-success-bg)] font-semibold text-[color:var(--office-success)]"
                              : "font-medium text-[color:var(--office-text)] hover:bg-[var(--office-surface-hover)]"
                          }`}
                        >
                          <span className="inline-flex min-w-0 items-center gap-1.5">
                            <MapPin
                              size={12}
                              strokeWidth={1.8}
                              className="shrink-0 text-[color:var(--office-text-secondary)]"
                            />

                            {formatBarangayLabel(brgy)}
                          </span>

                          <Plus
                            size={13}
                            strokeWidth={1.8}
                            className="shrink-0 text-[color:var(--office-text-secondary)]"
                          />
                        </button>
                      );
                    })}

                    {filteredBarangays.length > visibleDropdownItems.length && (
                      <div className="border-t border-[var(--office-border)] px-2.5 pt-2 pb-1 text-[10px] font-medium text-[color:var(--office-text-secondary)]">
                        +
                        {filteredBarangays.length - visibleDropdownItems.length}{" "}
                        more barangays — type to filter
                      </div>
                    )}
                  </>
                ) : !barangayInput.trim() ? (
                  <div className="px-2.5 py-3 text-center text-xs text-[color:var(--office-text-secondary)]">
                    All barangays selected
                  </div>
                ) : null}

                {/* CUSTOM BARANGAY ENTRY */}

                {barangayInput.trim() && !hasExactMatch && (
                  <button
                    type="button"
                    onClick={() => handleAddBarangay(barangayInput)}
                    className="mt-1 flex w-full cursor-pointer items-center gap-1.5 rounded-sm border-t border-[var(--office-border)] px-2.5 py-2 text-left text-xs font-semibold text-[color:var(--office-success)] transition-colors hover:bg-[var(--office-success-bg)]"
                  >
                    <Check size={13} className="shrink-0" />

                    <span>Add &ldquo;{barangayInput.trim()}&rdquo;</span>
                  </button>
                )}
              </div>
            )}

            {/* SELECTED BARANGAY PILLS */}

            {targetBarangays.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {targetBarangays.map((brgy) => (
                  <span
                    key={brgy}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-[#DCECE2] px-2.5 py-1 text-[11px] font-semibold text-[#285C47]"
                  >
                    <span className="break-words">
                      {formatBarangayLabel(brgy)}
                    </span>

                    <button
                      type="button"
                      aria-label={`Remove ${brgy}`}
                      onClick={() =>
                        setTargetBarangays((prev) =>
                          prev.filter((x) => x !== brgy),
                        )
                      }
                      className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full text-[#285C47] transition-colors hover:bg-[#C3DDCE] hover:text-[#973D37]"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* =======================================
            FARMER ADVISORY CONTENT
        ======================================= */}

        <section className={sectionClass}>
          <label
            htmlFor="bulletin-content"
            className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px] font-semibold text-[color:var(--office-text)]"
          >
            <FileText
              size={14}
              strokeWidth={1.8}
              className="shrink-0 text-[color:var(--office-text-secondary)]"
            />

            <span>Farmer Advisory Content</span>

            <span className="text-[10px] font-normal text-[color:var(--office-text-secondary)] opacity-80">
              (Tagalog / Taglish)
            </span>
          </label>

          <textarea
            id="bulletin-content"
            rows={5}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Abiso mula sa OCVAS Batangas City: ..."
            className="block min-h-[140px] w-full resize-y rounded-md border border-[var(--office-border-strong)] bg-[var(--office-surface)] p-3 text-[12px] leading-relaxed text-[color:var(--office-text)] placeholder:text-[color:var(--office-text-secondary)] focus:border-[var(--office-primary)] focus:outline-none"
          />
        </section>

        {/* =======================================
            EXPIRATION DATE AND TIME
        ======================================= */}

        <section className={sectionClass}>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="bulletin-expiration"
              className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px] font-semibold text-[color:var(--office-text)]"
            >
              <CalendarClock
                size={14}
                strokeWidth={1.8}
                className="shrink-0 text-[color:var(--office-text-secondary)]"
              />

              <span>Auto-Expiration</span>

              <span className="text-[10px] font-normal text-[color:var(--office-text-secondary)] opacity-80">
                (Optional)
              </span>
            </label>

            {expiresLocal && (
              <button
                type="button"
                onClick={() => setExpiresLocal("")}
                className="shrink-0 cursor-pointer whitespace-nowrap border-0 bg-transparent p-0 font-medium text-[color:var(--office-text-secondary)] underline underline-offset-2 transition-colors hover:text-[color:var(--office-danger)]"
                style={{ fontSize: "11px" }}
              >
                Clear (No expiry)
              </button>
            )}
          </div>

          {/* QUICK EXPIRATION PRESETS */}

          <div className="flex flex-wrap items-center gap-1.5">
            {[7, 14, 30].map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setExpiresLocal(daysFromNowLocal(days))}
                className="inline-flex cursor-pointer items-center justify-center rounded-[5px] border border-[var(--office-border-strong)] bg-[var(--office-surface)] px-2.5 py-1 font-semibold text-[color:var(--office-text)] transition-colors hover:border-[var(--office-primary)] hover:bg-[var(--office-success-bg)] hover:text-[color:var(--office-success)]"
                style={{
                  fontSize: "11px",
                  lineHeight: "16px",
                }}
              >
                +{days} days
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {/* EXPIRATION DATE */}

            <div className="min-w-0">
              <label
                htmlFor="bulletin-expiration"
                className="mb-1 block text-[11px] font-medium text-[color:var(--office-text-secondary)]"
              >
                Date
              </label>

              <input
                id="bulletin-expiration"
                type="date"
                value={expiresLocal.split("T")[0] || ""}
                onChange={(e) => {
                  const date = e.target.value;

                  if (!date) {
                    setExpiresLocal("");
                    return;
                  }

                  const time = expiresLocal.split("T")[1] || "23:59";

                  setExpiresLocal(`${date}T${time}`);
                }}
                className={inputClass}
                style={{ fontSize: "12px" }}
              />
            </div>

            {/* EXPIRATION TIME */}

            <div className="min-w-0">
              <label
                htmlFor="bulletin-expiration-time"
                className="mb-1 block text-[11px] font-medium text-[color:var(--office-text-secondary)]"
              >
                Time
              </label>

              <input
                id="bulletin-expiration-time"
                type="time"
                value={expiresLocal.split("T")[1] || ""}
                disabled={!expiresLocal}
                onChange={(e) => {
                  const time = e.target.value;
                  const date = expiresLocal.split("T")[0];

                  if (date && time) {
                    setExpiresLocal(`${date}T${time}`);
                  }
                }}
                className={`${inputClass} disabled:cursor-not-allowed disabled:opacity-50`}
                style={{ fontSize: "12px" }}
              />
            </div>
          </div>
        </section>

        {/* =======================================
            PUBLISH / SAVE BULLETIN
        ======================================= */}

        <div className="border-t border-[var(--office-border)] pt-4">
          <button
            type="submit"
            disabled={!canSubmit}
            className={`flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-md px-3 py-2.5 text-xs font-bold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              editingBulletin
                ? "bg-[#24343D] hover:bg-[#344650]"
                : isEarlyWarning
                  ? "bg-[#A54B43] hover:bg-[#8F4039]"
                  : "bg-[#30755D] hover:bg-[#28634F]"
            }`}
          >
            {editingBulletin ? (
              <Save size={15} strokeWidth={1.8} className="shrink-0" />
            ) : (
              <Megaphone size={15} strokeWidth={1.8} className="shrink-0" />
            )}

            <span>
              {submitting
                ? "Saving..."
                : editingBulletin
                  ? "Save Bulletin Changes"
                  : isEarlyWarning
                    ? "Publish Early Warning Alert"
                    : "Publish Reference Article"}
            </span>
          </button>
        </div>
      </div>
    </form>
  );
}
