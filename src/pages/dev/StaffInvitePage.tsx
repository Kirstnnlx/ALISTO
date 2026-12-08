// Must be IT Administrator in real workflows.
// Developer-only invitation page for this project.

import { useState, useRef, useEffect, type FormEvent } from "react";

import {
  CheckCircle2,
  CircleAlert,
  Send,
  Search,
  ChevronDown,
  X,
  MapPin,
  Building2,
  ClipboardCheck,
  Loader2,
} from "lucide-react";

import StaffAuthShell from "../../components/auth/StaffAuthShell";

import {
  inputClass,
  labelClass,
  submitClass,
  successNoticeClass,
  errorNoticeClass,
} from "../../components/auth/StaffAuthStyles";

import { EXPERT_SPECIALIZATIONS } from "../../data/specializations";
import { BARANGAYS } from "../../data/barangays";

type StaffRole = "expert" | "office";

/* =========================================
   SHARED DROPDOWN STYLING
========================================= */

const dropdownClass =
  "mt-1.5 max-h-56 w-full overflow-y-auto rounded-[8px] border border-[#BCC6CB] bg-white p-1.5 shadow-sm";

const dropdownButtonClass =
  "flex cursor-pointer items-center justify-center rounded-md border-0 bg-transparent p-1 text-[#65757D] transition-colors hover:bg-[#EAF0F2] hover:text-[#24343D]";

const dropdownOptionClass =
  "w-full cursor-pointer rounded-md border-0 px-3 py-2 text-left transition-colors";

const selectedOptionClass = "bg-[#EAF4EE] text-[#285C47]";

const defaultOptionClass = "bg-transparent text-[#24343D] hover:bg-[#F1F4F5]";

/* =========================================
   STAFF ROLE OPTIONS
========================================= */

const ROLE_OPTIONS = [
  {
    value: "office",
    title: "Office",
    desc: "OCVAS incident triage & resource dispatch",
    icon: Building2,
  },
  {
    value: "expert",
    title: "Expert",
    desc: "Field verification & resource endorsement",
    icon: ClipboardCheck,
  },
] as const;

/* =========================================
   STAFF INVITATION PAGE
========================================= */

export default function StaffInvitePage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");

  const [role, setRole] = useState<StaffRole>("office");

  const [specialization, setSpecialization] = useState("");

  const [specSearch, setSpecSearch] = useState("");

  const [specOpen, setSpecOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);

  /* BARANGAY COVERAGE STATE */

  const [assignedBarangays, setAssignedBarangays] = useState<string[]>([]);

  const [brgySearch, setBrgySearch] = useState("");

  const [brgyOpen, setBrgyOpen] = useState(false);

  const brgyDropdownRef = useRef<HTMLDivElement>(null);

  /* FORM STATES */

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  /* =========================================
     CLOSE DROPDOWNS ON OUTSIDE CLICK
  ========================================= */

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;

      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        setSpecOpen(false);
      }

      if (
        brgyDropdownRef.current &&
        !brgyDropdownRef.current.contains(target)
      ) {
        setBrgyOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  /* =========================================
     SPECIALIZATION SEARCH
  ========================================= */

  const filteredSpecializations = EXPERT_SPECIALIZATIONS.filter((item) => {
    const q = specSearch.trim().toLowerCase();

    if (!q) return true;

    return (
      item.label.toLowerCase().includes(q) ||
      item.domain.toLowerCase().includes(q) ||
      item.categories.some((cat) => cat.toLowerCase().includes(q))
    );
  });

  /* =========================================
     BARANGAY SEARCH
  ========================================= */

  const filteredBarangays = BARANGAYS.filter((item) => {
    const q = brgySearch.trim().toLowerCase();

    if (!q) return true;

    return (
      item.label.toLowerCase().includes(q) ||
      item.value.toLowerCase().includes(q)
    );
  });

  /* =========================================
     SPECIALIZATION HANDLERS
  ========================================= */

  function handleSelectSpecialization(value: string) {
    setSpecialization(value);
    setSpecSearch(value);
    setSpecOpen(false);
    setError(null);
  }

  function handleClearSpecialization() {
    setSpecialization("");
    setSpecSearch("");
    setSpecOpen(true);
    setError(null);
  }

  /* =========================================
     BARANGAY SELECTION HANDLERS
  ========================================= */

  function toggleBarangay(value: string) {
    setAssignedBarangays((prev) =>
      prev.includes(value) ? prev.filter((b) => b !== value) : [...prev, value],
    );

    setError(null);
  }

  function removeBarangay(value: string) {
    setAssignedBarangays((prev) => prev.filter((b) => b !== value));
  }

  /* =========================================
     EXISTING STAFF INVITATION LOGIC
  ========================================= */

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    if (loading) return;

    setError(null);
    setSuccessMessage(null);

    const cleanName = fullName.trim();

    const cleanEmail = email.trim().toLowerCase();

    const cleanSpec = (specialization || specSearch).trim();

    /* FORM VALIDATION */

    if (cleanName.length < 2) {
      setError("Please enter the staff member's full name.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (role === "expert" && cleanSpec.length < 2) {
      setError(
        "Please select or enter the expert's agricultural specialization.",
      );
      return;
    }

    /* EXISTING DEVELOPMENT CONFIGURATION */

    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

    const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

    const devSecret = import.meta.env.VITE_DEV_INVITE_SECRET;

    if (!supabaseUrl || !anonKey || !devSecret) {
      setError(
        "Missing environment variables. Ensure VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, and VITE_DEV_INVITE_SECRET are set in your local .env file.",
      );

      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${supabaseUrl}/functions/v1/invite-staff`, {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
          "x-developer-secret": devSecret.trim(),
        },

        body: JSON.stringify({
          fullName: cleanName,
          email: cleanEmail,
          role,

          specialization: role === "expert" ? cleanSpec : null,

          assignedBarangays: role === "expert" ? assignedBarangays : [],
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        setError(payload.error || "Failed to send staff invitation.");

        return;
      }

      const brgyNote =
        role === "expert" && assignedBarangays.length > 0
          ? ` covering ${assignedBarangays.length} barangay${
              assignedBarangays.length > 1 ? "s" : ""
            }`
          : "";

      setSuccessMessage(
        role === "expert"
          ? `Invitation sent to ${cleanEmail} as EXPERT (${cleanSpec}${brgyNote}). They will receive an email to set their password.`
          : `Invitation sent to ${cleanEmail} with role "OFFICE". They will receive an email to set their password.`,
      );

      setFullName("");
      setEmail("");
      setSpecialization("");
      setSpecSearch("");
      setAssignedBarangays([]);
      setBrgySearch("");
    } catch {
      setError("Network error while calling the invite-staff Edge Function.");
    } finally {
      setLoading(false);
    }
  }

  /* =========================================
     STAFF INVITATION INTERFACE
  ========================================= */

  return (
    <StaffAuthShell
      badge="Developer Only (DEV)"
      title="Invite Staff Member"
      subtitle="Create an Expert or Office staff account and dispatch an activation email via Supabase Auth."
      onSubmit={handleSubmit}
    >
      {/* =====================================
          SUCCESS NOTICE
      ===================================== */}

      {successMessage && (
        <div role="status" className={`mb-5 ${successNoticeClass}`}>
          <CheckCircle2
            size={17}
            strokeWidth={1.8}
            className="mt-0.5 shrink-0 text-[#30755D]"
            aria-hidden="true"
          />

          <span className="min-w-0 break-words">{successMessage}</span>
        </div>
      )}

      <div className="space-y-4">
        {/* ===================================
            FULL NAME
        =================================== */}

        <div>
          <label htmlFor="staff-full-name" className={labelClass}>
            Full Name
          </label>

          <input
            id="staff-full-name"
            type="text"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              setError(null);
            }}
            placeholder="e.g. Engr. Juan Dela Cruz"
            className={inputClass}
          />
        </div>

        {/* ===================================
            EMAIL ADDRESS
        =================================== */}

        <div>
          <label htmlFor="staff-invite-email" className={labelClass}>
            Email Address
          </label>

          <input
            id="staff-invite-email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(null);
            }}
            placeholder="staff@batangascity.gov.ph"
            className={inputClass}
          />
        </div>

        {/* ===================================
            ASSIGNED STAFF ROLE
        =================================== */}

        <div>
          <p className={labelClass}>Assigned Role</p>

          <div
            role="group"
            aria-label="Assigned Role"
            className="grid grid-cols-2 gap-3"
          >
            {ROLE_OPTIONS.map((option) => {
              const selected = role === option.value;

              const Icon = option.icon;

              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setRole(option.value);
                    setError(null);
                  }}
                  className={`min-w-0 cursor-pointer rounded-[8px] border p-3 text-left transition-colors ${
                    selected
                      ? "border-[#30755D] bg-[#EAF4EE] ring-1 ring-[#30755D]"
                      : "border-[#BCC6CB] bg-white hover:border-[#30755D] hover:bg-[#F6F8F7]"
                  }`}
                >
                  {/* ROLE ICON */}

                  <div className="mb-2 flex items-center justify-between">
                    <Icon
                      size={19}
                      strokeWidth={1.8}
                      className={selected ? "text-[#30755D]" : "text-[#65757D]"}
                      aria-hidden="true"
                    />

                    {selected && (
                      <CheckCircle2
                        size={15}
                        strokeWidth={2}
                        className="shrink-0 text-[#30755D]"
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  {/* ROLE TITLE */}

                  <div className="font-display text-[14px] font-bold text-[#24343D]">
                    {option.title}
                  </div>

                  {/* ROLE DESCRIPTION */}

                  <div className="mt-1 text-[11px] font-normal leading-relaxed text-[#65757D]">
                    {option.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ===================================
            EXPERT-SPECIFIC INFORMATION
        =================================== */}

        {role === "expert" && (
          <>
            {/* ===============================
                EXPERT SPECIALIZATION
            =============================== */}

            <div ref={dropdownRef} className="relative">
              <label htmlFor="expert-specialization" className={labelClass}>
                Expert Specialization
              </label>

              <div className="relative">
                <Search
                  size={15}
                  strokeWidth={1.8}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#65757D]"
                />

                <input
                  id="expert-specialization"
                  type="text"
                  autoComplete="off"
                  value={specSearch}
                  onFocus={() => setSpecOpen(true)}
                  onChange={(e) => {
                    setSpecSearch(e.target.value);
                    setSpecialization(e.target.value);
                    setSpecOpen(true);
                    setError(null);
                  }}
                  placeholder="Search specialization..."
                  className={`${inputClass} pl-10 pr-16`}
                  style={{
                    paddingLeft: "38px",
                    paddingRight: "64px",
                  }}
                />

                {/* SEARCH CONTROLS */}

                <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1">
                  {specSearch && (
                    <button
                      type="button"
                      onClick={handleClearSpecialization}
                      aria-label="Clear specialization"
                      className={dropdownButtonClass}
                    >
                      <X size={14} />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSpecOpen((prev) => !prev)}
                    aria-label="Toggle specialization options"
                    aria-expanded={specOpen}
                    className={dropdownButtonClass}
                  >
                    <ChevronDown
                      size={15}
                      className={`transition-transform ${
                        specOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* SPECIALIZATION OPTIONS */}

              {specOpen && (
                <div
                  role="listbox"
                  aria-label="Agricultural Specializations"
                  className={dropdownClass}
                >
                  {filteredSpecializations.length > 0 ? (
                    filteredSpecializations.map((item) => {
                      const isSelected = specialization === item.value;

                      return (
                        <button
                          key={item.value}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => handleSelectSpecialization(item.value)}
                          className={`flex flex-col ${dropdownOptionClass} ${
                            isSelected
                              ? selectedOptionClass
                              : defaultOptionClass
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <span className="text-[12px] font-semibold">
                              {item.label}
                            </span>

                            {isSelected && (
                              <CheckCircle2
                                size={14}
                                className="shrink-0 text-[#30755D]"
                              />
                            )}
                          </div>

                          <span className="mt-0.5 text-[11px] font-normal text-[#65757D]">
                            {item.domain}
                          </span>
                        </button>
                      );
                    })
                  ) : (
                    /* CUSTOM SPECIALIZATION */

                    <div className="px-3 py-2.5 text-xs leading-relaxed text-[#65757D]">
                      No preset match. Click{" "}
                      <button
                        type="button"
                        onClick={() =>
                          handleSelectSpecialization(specSearch.trim())
                        }
                        className="cursor-pointer border-0 bg-transparent p-0 font-semibold text-[#30755D] underline"
                      >
                        Use "{specSearch.trim()}"
                      </button>{" "}
                      as custom specialization.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* ===============================
                ASSIGNED BARANGAYS
            =============================== */}

            <div ref={brgyDropdownRef} className="relative">
              {/* BARANGAY LABEL */}

              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="expert-barangays"
                  className="text-[12px] font-semibold text-[#24343D]"
                >
                  Assigned Barangays{" "}
                  <span className="font-normal text-[#65757D]">(Optional)</span>
                </label>

                {assignedBarangays.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setAssignedBarangays([])}
                    className="cursor-pointer border-0 bg-transparent p-0 font-medium text-[#65757D] underline underline-offset-2 hover:text-[#A54B43]"
                    style={{
                      fontSize: "11px",
                    }}
                  >
                    Clear all ({assignedBarangays.length})
                  </button>
                )}
              </div>

              {/* SELECTED BARANGAY CHIPS */}

              {assignedBarangays.length > 0 && (
                <div className="mb-2.5 flex flex-wrap gap-1.5">
                  {assignedBarangays.map((brgyValue) => {
                    const match = BARANGAYS.find((b) => b.value === brgyValue);

                    return (
                      <span
                        key={brgyValue}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#DCECE2] px-2 py-1 text-[11px] font-medium text-[#285C47]"
                      >
                        <MapPin
                          size={12}
                          strokeWidth={1.8}
                          className="shrink-0"
                        />

                        {match ? match.label : brgyValue}

                        <button
                          type="button"
                          onClick={() => removeBarangay(brgyValue)}
                          aria-label={`Remove ${brgyValue}`}
                          className="flex cursor-pointer items-center justify-center rounded border-0 bg-transparent p-0.5 text-[#285C47] hover:bg-[#C5DFCE]"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}

              {/* BARANGAY SEARCH INPUT */}

              <div className="relative">
                <Search
                  size={15}
                  strokeWidth={1.8}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#65757D]"
                />

                <input
                  id="expert-barangays"
                  type="text"
                  autoComplete="off"
                  value={brgySearch}
                  onFocus={() => setBrgyOpen(true)}
                  onChange={(e) => {
                    setBrgySearch(e.target.value);
                    setBrgyOpen(true);
                  }}
                  placeholder="Search Batangas City barangays..."
                  className={`${inputClass} pl-10 pr-16`}
                  style={{
                    paddingLeft: "38px",
                    paddingRight: "64px",
                  }}
                />

                {/* SEARCH CONTROLS */}

                <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1">
                  {brgySearch && (
                    <button
                      type="button"
                      onClick={() => setBrgySearch("")}
                      aria-label="Clear barangay search"
                      className={dropdownButtonClass}
                    >
                      <X size={14} />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setBrgyOpen((prev) => !prev)}
                    aria-label="Toggle barangay list"
                    aria-expanded={brgyOpen}
                    className={dropdownButtonClass}
                  >
                    <ChevronDown
                      size={15}
                      className={`transition-transform ${
                        brgyOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* BARANGAY OPTIONS */}

              {brgyOpen && (
                <div
                  role="listbox"
                  aria-multiselectable="true"
                  aria-label="Batangas City Barangays"
                  className={dropdownClass}
                >
                  {filteredBarangays.length > 0 ? (
                    filteredBarangays.map((item) => {
                      const isSelected = assignedBarangays.includes(item.value);

                      return (
                        <button
                          key={item.value}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => toggleBarangay(item.value)}
                          className={`flex items-center justify-between gap-2 text-[12px] ${dropdownOptionClass} ${
                            isSelected
                              ? `${selectedOptionClass} font-semibold`
                              : defaultOptionClass
                          }`}
                        >
                          <span>{item.label}</span>

                          {isSelected && (
                            <CheckCircle2
                              size={14}
                              className="shrink-0 text-[#30755D]"
                            />
                          )}
                        </button>
                      );
                    })
                  ) : (
                    <div className="px-3 py-2.5 text-xs text-[#65757D]">
                      No matching barangay in Batangas City.
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* =====================================
          INVITATION ERROR NOTICE
      ===================================== */}

      {error && (
        <div role="alert" className={`mt-4 ${errorNoticeClass}`}>
          <CircleAlert
            size={17}
            strokeWidth={1.8}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />

          <span className="min-w-0 break-words">{error}</span>
        </div>
      )}

      {/* =====================================
          SEND STAFF INVITATION
      ===================================== */}

      <button
        type="submit"
        disabled={loading}
        className={`mt-6 ${submitClass}`}
        style={{
          fontSize: "13px",
          lineHeight: "20px",
        }}
      >
        {loading ? (
          <>
            <Loader2 size={16} className="animate-spin" aria-hidden="true" />

            <span>Sending Invitation...</span>
          </>
        ) : (
          <>
            <Send size={16} strokeWidth={1.8} aria-hidden="true" />

            <span>Send Staff Invitation</span>
          </>
        )}
      </button>
    </StaffAuthShell>
  );
}
