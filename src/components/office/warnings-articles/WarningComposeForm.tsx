import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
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
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function isoToLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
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
        : "early_warning"
  );
  const [title, setTitle] = useState(
    () => editingBulletin?.title ?? incomingDraft?.title ?? ""
  );
  const [targetBarangays, setTargetBarangays] = useState<string[]>(
    () =>
      editingBulletin?.target_barangays ??
      incomingDraft?.targetBarangays ??
      []
  );
  const [barangayInput, setBarangayInput] = useState("");
  const [isBarangayDropdownOpen, setIsBarangayDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const barangayDropdownRef = useRef<HTMLDivElement>(null);

  const [content, setContent] = useState(
    () => editingBulletin?.content ?? incomingDraft?.content ?? ""
  );
  const [clusterKey, setClusterKey] = useState<string | null>(
    () => editingBulletin?.cluster_key ?? incomingDraft?.clusterKey ?? null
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
  const [confirmedScopeKey, setConfirmedScopeKey] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const currentScopeKey = useMemo(
    () =>
      `${bulletinType}:${clusterKey ?? ""}:${[...targetBarangays]
        .map((b) => b.trim().toLowerCase())
        .sort()
        .join(",")}`,
    [bulletinType, clusterKey, targetBarangays]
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
      targetBarangays.map((b) => b.trim().toLowerCase())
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
    ]
  );

  const handleAddBarangay = (name: string) => {
    const cleaned = name.trim();
    if (!cleaned) return;

    const canonical =
      availableBarangays.find(
        (b) => b.toLowerCase() === cleaned.toLowerCase()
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
        totalItems > 0 ? (prev + 1) % totalItems : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIsBarangayDropdownOpen(true);
      setHighlightedIndex((prev) =>
        totalItems > 0 ? (prev - 1 + totalItems) % totalItems : 0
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
        "Enter a crop, livestock, or pest topic before generating a guide draft."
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
        err instanceof Error ? err.message : "Failed to generate guide draft."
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
      bulletinType === "early_warning" ? daysFromNowLocal(7) : ""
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
        `Active warning ${zoneConflict.conflictingBulletin?.reference_code} was already issued for this outbreak cluster. Edit or archive that alert first.`
      );
      return;
    }

    if (requiresSeparateHazardConfirmation && !confirmSeparateHazard) {
      setFormError(
        "Confirm that this is a separate hazard from the existing active warning in these barangays before publishing."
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
        err instanceof Error ? err.message : "Unable to save bulletin."
      );
    }
  };

  const visibleDropdownItems = filteredBarangays.slice(0, 12);

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="space-y-4 rounded-2xl border border-alisto-surface-border bg-white p-5 shadow-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="font-mono text-[11px] font-bold uppercase text-alisto-terracotta-dark">
            {editingBulletin
              ? `Editing ${editingBulletin.reference_code}`
              : clusterKey
                ? "Outbreak Cluster Draft"
                : "OCVAS Bulletin Composer"}
          </span>
          <h2 className="font-display text-lg font-bold text-alisto-primary">
            {editingBulletin
              ? "Update Advisory"
              : "Publish Warning or Article"}
          </h2>
        </div>

        {(editingBulletin || incomingDraft) && (
          <button
            type="button"
            onClick={resetForm}
            className="inline-flex items-center gap-1 rounded-lg border border-alisto-surface-border px-2.5 py-1 text-xs font-semibold text-alisto-muted hover:text-alisto-primary"
          >
            <X size={13} />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Bulletin Type Switcher */}
      <div className="grid grid-cols-2 gap-2 rounded-xl border border-alisto-surface-border bg-alisto-bubble-bg p-1">
        <button
          type="button"
          onClick={() => {
            setBulletinType("early_warning");
            if (!expiresLocal) setExpiresLocal(daysFromNowLocal(7));
          }}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
            bulletinType === "early_warning"
              ? "bg-red-700 text-white shadow-xs"
              : "text-alisto-muted hover:text-alisto-primary"
          }`}
        >
          <AlertTriangle size={13} />
          <span>Early Warning</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setBulletinType("reference_article");
            setClusterKey(null);
            setExpiresLocal("");
          }}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
            bulletinType === "reference_article"
              ? "bg-alisto-primary text-white shadow-xs"
              : "text-alisto-muted hover:text-alisto-primary"
          }`}
        >
          <FileText size={13} />
          <span>Reference Article</span>
        </button>
      </div>

      {/* Extension Guide Drafting Helper for Reference Articles */}
      {bulletinType === "reference_article" && !editingBulletin && (
        <div className="space-y-2.5 rounded-xl border border-alisto-surface-border bg-[#F8F5F0] p-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-alisto-primary">
            <BookOpen size={13} className="text-alisto-terracotta-dark" />
            <span>Draft Extension Guide</span>
          </div>

          <input
            type="text"
            value={aiTopic}
            onChange={(e) => setAiTopic(e.target.value)}
            placeholder="Topic (e.g., Fall Armyworm prevention sa mais, Rice Blast)"
            className="w-full rounded-lg border border-alisto-surface-border bg-white px-2.5 py-1.5 text-xs text-alisto-primary placeholder:text-alisto-muted focus:border-alisto-primary focus:outline-none"
          />

          <input
            type="text"
            value={availableSupplies}
            onChange={(e) => setAvailableSupplies(e.target.value)}
            placeholder="Optional: OCVAS supplies/programs to mention"
            className="w-full rounded-lg border border-alisto-surface-border bg-white px-2.5 py-1.5 text-xs text-alisto-primary placeholder:text-alisto-muted focus:border-alisto-primary focus:outline-none"
          />

          <button
            type="button"
            disabled={isDraftingAi}
            onClick={() => void handleGenerateTopicDraft()}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-alisto-primary py-2 text-xs font-bold text-white transition hover:opacity-95 disabled:opacity-50"
          >
            <FileText size={13} />
            <span>
              {isDraftingAi
                ? "Drafting Tagalog/Taglish Guide..."
                : "Generate Extension Guide Draft"}
            </span>
          </button>
        </div>
      )}

      {/* Zone Conflict / Multi-Hazard Awareness Banner */}
      {zoneConflict.hasConflict && zoneConflict.conflictingBulletin && (
        <div
          className={`space-y-2.5 rounded-xl border p-3.5 text-xs ${
            zoneConflict.isHardBlock
              ? "border-red-300 bg-red-50/90 text-red-950"
              : "border-amber-300/80 bg-amber-50/85 text-amber-950"
          }`}
        >
          <div className="flex items-center gap-1.5 font-bold">
            <AlertTriangle
              size={14}
              className={
                zoneConflict.isHardBlock
                  ? "shrink-0 text-red-700"
                  : "shrink-0 text-amber-700"
              }
            />
            <span>
              {zoneConflict.isHardBlock
                ? `Duplicate Outbreak Cluster Alert (${zoneConflict.conflictingBulletin.reference_code})`
                : `Active Warning in Selected Barangays (${zoneConflict.coexistingWarnings
                    .map((w) => w.reference_code)
                    .join(", ")})`}
            </span>
          </div>

          {zoneConflict.isHardBlock ? (
            <p className="leading-relaxed text-red-900">
              An active Early Warning (
              <strong>{zoneConflict.conflictingBulletin.title}</strong>) was
              already issued for this exact outbreak cluster. Edit or archive
              the existing alert instead of creating a duplicate.
            </p>
          ) : (
            <div className="space-y-2 text-amber-900">
              <p className="leading-relaxed">
                <strong>{zoneConflict.conflictingBulletin.title}</strong> is
                currently active in{" "}
                <strong>{zoneConflict.overlappingBarangays.join(", ")}</strong>.
                If this is an update to the same issue, edit the existing alert
                instead.
              </p>

              <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-amber-300/70 bg-white/80 p-2 font-medium text-amber-950">
                <input
                  type="checkbox"
                  checked={confirmSeparateHazard}
                  onChange={(e) =>
                    setConfirmedScopeKey(
                      e.target.checked ? currentScopeKey : null
                    )
                  }
                  className="mt-0.5 h-3.5 w-3.5 rounded border-amber-400 text-amber-900 focus:ring-amber-600"
                />
                <span>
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
                className="rounded-lg bg-amber-900 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-amber-950"
              >
                Edit {zoneConflict.conflictingBulletin.reference_code} Instead
              </button>
            </div>
          )}
        </div>
      )}

      {formError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
          {formError}
        </div>
      )}

      {/* Title */}
      <div>
        <label className="mb-1 block text-xs font-bold text-alisto-primary">
          Headline / Title
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={
            bulletinType === "early_warning"
              ? "Early Warning: Fall Armyworm Alert sa Maisan"
              : "Karagdagang Kaalaman: Tamang Pangangalaga ng Palay"
          }
          className="w-full rounded-xl border border-alisto-surface-border bg-alisto-bubble-bg px-3 py-2 text-xs font-medium text-alisto-primary focus:border-alisto-primary focus:bg-white focus:outline-none"
        />
      </div>

      {/* Custom Searchable Target Barangays Dropdown */}
      <div ref={barangayDropdownRef} className="relative">
        <label className="mb-1 block text-xs font-bold text-alisto-primary">
          Target Barangays{" "}
          <span className="font-normal text-alisto-muted">
            {bulletinType === "early_warning"
              ? "(Required for Early Warnings)"
              : "(Leave empty for city-wide broadcast)"}
          </span>
        </label>

        <div className="relative flex items-center">
          <Search
            size={13}
            className="pointer-events-none absolute left-3 text-alisto-muted"
          />
          <input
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
            className="w-full rounded-xl border border-alisto-surface-border bg-alisto-bubble-bg py-2 pr-8 pl-8 text-xs text-alisto-primary placeholder:text-alisto-muted focus:border-alisto-primary focus:bg-white focus:outline-none"
          />
          <button
            type="button"
            tabIndex={-1}
            aria-label="Toggle barangay list"
            onClick={() => setIsBarangayDropdownOpen((prev) => !prev)}
            className="absolute right-2.5 text-alisto-muted hover:text-alisto-primary"
          >
            <ChevronDown
              size={14}
              className={`transition-transform duration-150 ${
                isBarangayDropdownOpen ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>

        {/* Floating Dropdown Menu */}
        {isBarangayDropdownOpen && (
          <div
            role="listbox"
            className="absolute z-30 mt-1.5 max-h-52 w-full overflow-y-auto rounded-xl border border-alisto-surface-border bg-white p-1.5 shadow-lg"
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
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                        isHighlighted
                          ? "bg-alisto-bubble-bg font-bold text-alisto-primary"
                          : "font-medium text-alisto-text hover:bg-alisto-bubble-bg/70"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin
                          size={11}
                          className="text-alisto-terracotta-dark"
                        />
                        {formatBarangayLabel(brgy)}
                      </span>
                      <Plus size={12} className="text-alisto-muted" />
                    </button>
                  );
                })}

                {filteredBarangays.length > visibleDropdownItems.length && (
                  <div className="px-2.5 pt-1.5 pb-0.5 text-[10px] font-medium text-alisto-muted">
                    +{filteredBarangays.length - visibleDropdownItems.length}{" "}
                    more barangays — type to filter
                  </div>
                )}
              </>
            ) : !barangayInput.trim() ? (
              <div className="px-2.5 py-2 text-center text-xs text-alisto-muted">
                All barangays selected
              </div>
            ) : null}

            {/* Custom barangay entry option when input doesn't match preset list */}
            {barangayInput.trim() && !hasExactMatch && (
              <button
                type="button"
                onClick={() => handleAddBarangay(barangayInput)}
                className="mt-1 flex w-full items-center gap-1.5 rounded-lg border-t border-alisto-surface-border/70 px-2.5 py-1.5 text-left text-xs font-bold text-alisto-primary hover:bg-alisto-bubble-bg"
              >
                <Check size={12} className="text-alisto-terracotta-dark" />
                <span>Add &ldquo;{barangayInput.trim()}&rdquo;</span>
              </button>
            )}
          </div>
        )}

        {/* Selected Barangay Pills */}
        {targetBarangays.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {targetBarangays.map((brgy) => (
              <span
                key={brgy}
                className="inline-flex items-center gap-1 rounded-lg border border-alisto-surface-border bg-alisto-bubble-bg px-2.5 py-0.5 text-[11px] font-semibold text-alisto-primary"
              >
                <span>{formatBarangayLabel(brgy)}</span>
                <button
                  type="button"
                  aria-label={`Remove ${brgy}`}
                  onClick={() =>
                    setTargetBarangays((prev) => prev.filter((x) => x !== brgy))
                  }
                  className="text-alisto-muted hover:text-red-700"
                >
                  <X size={11} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Content */}
      <div>
        <label className="mb-1 block text-xs font-bold text-alisto-primary">
          Farmer Advisory Content (Tagalog / Taglish)
        </label>
        <textarea
          rows={5}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Abiso mula sa OCVAS Batangas City: ..."
          className="w-full rounded-xl border border-alisto-surface-border bg-alisto-bubble-bg p-3 text-xs leading-relaxed text-alisto-text focus:border-alisto-primary focus:bg-white focus:outline-none"
        />
      </div>

      {/* Expiration Schedule */}
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label className="block text-xs font-bold text-alisto-primary">
            Auto-Expiration Date & Time{" "}
            <span className="font-normal text-alisto-muted">(Optional)</span>
          </label>
          {expiresLocal && (
            <button
              type="button"
              onClick={() => setExpiresLocal("")}
              className="text-[11px] font-semibold text-alisto-muted hover:text-red-700"
            >
              Clear (No expiry)
            </button>
          )}
        </div>

        {/* Quick Duration Presets */}
        <div className="mb-2 flex flex-wrap gap-1.5">
          {[7, 14, 30].map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => setExpiresLocal(daysFromNowLocal(days))}
              className="rounded-lg border border-alisto-surface-border bg-alisto-bubble-bg px-2.5 py-1 text-[11px] font-semibold text-alisto-primary transition hover:border-alisto-primary hover:bg-white"
            >
              +{days} days
            </button>
          ))}
        </div>

        <input
          type="datetime-local"
          value={expiresLocal}
          onChange={(e) => setExpiresLocal(e.target.value)}
          className="w-full rounded-xl border border-alisto-surface-border bg-alisto-bubble-bg px-3 py-1.5 text-xs text-alisto-primary focus:border-alisto-primary focus:bg-white focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={!canSubmit}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-alisto-primary py-2.5 text-xs font-bold text-white shadow-xs transition hover:opacity-95 disabled:opacity-50"
      >
        {editingBulletin ? <Save size={14} /> : <Megaphone size={14} />}
        <span>
          {submitting
            ? "Saving..."
            : editingBulletin
              ? "Save Bulletin Changes"
              : bulletinType === "early_warning"
                ? "Publish Early Warning Alert"
                : "Publish Reference Article"}
        </span>
      </button>
    </form>
  );
}