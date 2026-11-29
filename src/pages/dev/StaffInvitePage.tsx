// must be IT Administrator in real workflows
// only for this project

import { useState, useRef, useEffect, type FormEvent } from "react";
import { CheckCircle2, CircleAlert, Send, Search, ChevronDown, X, MapPin } from "lucide-react";
import StaffAuthShell from "../../components/auth/StaffAuthShell";
import { inputClass, labelClass, submitClass, errorClass } from "../../components/auth/AuthStyles";
import { EXPERT_SPECIALIZATIONS } from "../../data/specializations";
import { BARANGAYS } from "../../data/barangays";

type StaffRole = "expert" | "office";

export default function StaffInvitePage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<StaffRole>("office");

  const [specialization, setSpecialization] = useState("");
  const [specSearch, setSpecSearch] = useState("");
  const [specOpen, setSpecOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Barangay coverage territory state
  const [assignedBarangays, setAssignedBarangays] = useState<string[]>([]);
  const [brgySearch, setBrgySearch] = useState("");
  const [brgyOpen, setBrgyOpen] = useState(false);
  const brgyDropdownRef = useRef<HTMLDivElement>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        setSpecOpen(false);
      }
      if (brgyDropdownRef.current && !brgyDropdownRef.current.contains(target)) {
        setBrgyOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredSpecializations = EXPERT_SPECIALIZATIONS.filter((item) => {
    const q = specSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      item.label.toLowerCase().includes(q) ||
      item.domain.toLowerCase().includes(q) ||
      item.categories.some((cat) => cat.toLowerCase().includes(q))
    );
  });

  const filteredBarangays = BARANGAYS.filter((item) => {
    const q = brgySearch.trim().toLowerCase();
    if (!q) return true;
    return (
      item.label.toLowerCase().includes(q) ||
      item.value.toLowerCase().includes(q)
    );
  });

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

  function toggleBarangay(value: string) {
    setAssignedBarangays((prev) =>
      prev.includes(value) ? prev.filter((b) => b !== value) : [...prev, value]
    );
    setError(null);
  }

  function removeBarangay(value: string) {
    setAssignedBarangays((prev) => prev.filter((b) => b !== value));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setSuccessMessage(null);

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanSpec = (specialization || specSearch).trim();

    if (cleanName.length < 2) {
      setError("Please enter the staff member's full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (role === "expert" && cleanSpec.length < 2) {
      setError("Please select or enter the expert's agricultural specialization.");
      return;
    }

    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    const devSecret = import.meta.env.VITE_DEV_INVITE_SECRET;

    if (!supabaseUrl || !anonKey || !devSecret) {
      setError(
        "Missing environment variables. Ensure VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, and VITE_DEV_INVITE_SECRET are set in your local .env file."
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
          ? ` covering ${assignedBarangays.length} barangay${assignedBarangays.length > 1 ? "s" : ""}`
          : "";

      setSuccessMessage(
        role === "expert"
          ? `Invitation sent to ${cleanEmail} as EXPERT (${cleanSpec}${brgyNote}). They will receive an email to set their password.`
          : `Invitation sent to ${cleanEmail} with role "OFFICE". They will receive an email to set their password.`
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

  return (
    <StaffAuthShell
      badge="Developer Only (DEV)"
      title="Invite Staff Member"
      subtitle="Create an Expert or Office staff account and dispatch an activation email via Supabase Auth."
      onSubmit={handleSubmit}
    >
      {successMessage && (
        <div
          role="status"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-alisto-leaf/30 bg-alisto-leaf/10 p-3.5 text-xs font-medium text-alisto-primary"
        >
          <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-alisto-leaf" />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="space-y-4">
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

        <div>
          <label className={labelClass}>Assigned Role</label>
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                {
                  value: "office",
                  title: "Office",
                  desc: "OCVAS incident triage & resource dispatch",
                },
                {
                  value: "expert",
                  title: "Expert",
                  desc: "Field verification & resource endorsement",
                },
              ] as const
            ).map((option) => {
              const selected = role === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setRole(option.value);
                    setError(null);
                  }}
                  className={`rounded-xl border p-3 text-left transition ${
                    selected
                      ? "border-alisto-primary bg-alisto-primary/5 ring-1 ring-alisto-primary"
                      : "border-alisto-primary/15 bg-white hover:border-alisto-primary/35"
                  }`}
                >
                  <div className="font-display text-sm font-semibold text-alisto-primary">
                    {option.title}
                  </div>
                  <div className="mt-0.5 text-[11px] leading-snug text-alisto-primary/65">
                    {option.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {role === "expert" && (
          <>
            {/* Specialization Picker */}
            <div ref={dropdownRef} className="relative">
              <label htmlFor="expert-specialization" className={labelClass}>
                Expert Specialization
              </label>
              <div className="relative">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-alisto-primary/45"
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
                  placeholder="Search specialization (e.g. Crop Protection, Irrigation, Livestock)..."
                  className={`${inputClass} pl-9 pr-14`}
                />
                <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1">
                  {specSearch && (
                    <button
                      type="button"
                      onClick={handleClearSpecialization}
                      aria-label="Clear specialization"
                      className="rounded-md p-1 text-alisto-primary/45 hover:bg-alisto-primary/10 hover:text-alisto-primary"
                    >
                      <X size={14} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSpecOpen((prev) => !prev)}
                    aria-label="Toggle specialization options"
                    className="rounded-md p-1 text-alisto-primary/50 hover:bg-alisto-primary/10 hover:text-alisto-primary"
                  >
                    <ChevronDown
                      size={15}
                      className={`transition-transform ${specOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                </div>
              </div>

              {specOpen && (
                <div
                  role="listbox"
                  aria-label="Agricultural Specializations"
                  className="absolute z-20 mt-1.5 max-h-56 w-full overflow-y-auto rounded-xl border border-alisto-primary/15 bg-white p-1.5 shadow-lg"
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
                          className={`flex w-full flex-col rounded-lg px-3 py-2 text-left transition ${
                            isSelected
                              ? "bg-alisto-primary/10 text-alisto-primary"
                              : "hover:bg-alisto-primary/5"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-display text-xs font-semibold text-alisto-primary">
                              {item.label}
                            </span>
                            {isSelected && (
                              <CheckCircle2 size={14} className="shrink-0 text-alisto-leaf" />
                            )}
                          </div>
                          <span className="mt-0.5 text-[11px] text-alisto-primary/60">
                            {item.domain}
                          </span>
                        </button>
                      );
                    })
                  ) : (
                    <div className="px-3 py-2.5 text-xs text-alisto-primary/65">
                      No preset match. Click{" "}
                      <button
                        type="button"
                        onClick={() => handleSelectSpecialization(specSearch.trim())}
                        className="font-semibold text-alisto-leaf underline"
                      >
                        Use "{specSearch.trim()}"
                      </button>{" "}
                      as custom specialization.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Assigned Barangays Multi-Select Picker */}
            <div ref={brgyDropdownRef} className="relative">
              <div className="flex items-center justify-between">
                <label htmlFor="expert-barangays" className={labelClass}>
                  Assigned Barangays{" "}
                  <span className="font-normal text-alisto-primary/50">(Optional)</span>
                </label>
                {assignedBarangays.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setAssignedBarangays([])}
                    className="text-[11px] font-medium text-alisto-primary/60 hover:text-alisto-primary"
                  >
                    Clear all ({assignedBarangays.length})
                  </button>
                )}
              </div>

              {/* Selected Barangay Chips */}
              {assignedBarangays.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {assignedBarangays.map((brgyValue) => {
                    const match = BARANGAYS.find((b) => b.value === brgyValue);
                    return (
                      <span
                        key={brgyValue}
                        className="inline-flex items-center gap-1 rounded-lg border border-alisto-leaf/30 bg-alisto-leaf/10 px-2 py-0.5 text-[11px] font-medium text-alisto-primary"
                      >
                        <MapPin size={11} className="text-alisto-leaf" />
                        {match ? match.label : brgyValue}
                        <button
                          type="button"
                          onClick={() => removeBarangay(brgyValue)}
                          aria-label={`Remove ${brgyValue}`}
                          className="ml-0.5 rounded p-0.5 text-alisto-primary/50 hover:bg-alisto-primary/10 hover:text-alisto-primary"
                        >
                          <X size={11} />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}

              <div className="relative">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-alisto-primary/45"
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
                  placeholder="Search Batangas City barangays (e.g. San Jose Sico, Barangay 1)..."
                  className={`${inputClass} pl-9 pr-14`}
                />
                <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1">
                  {brgySearch && (
                    <button
                      type="button"
                      onClick={() => setBrgySearch("")}
                      aria-label="Clear barangay search"
                      className="rounded-md p-1 text-alisto-primary/45 hover:bg-alisto-primary/10 hover:text-alisto-primary"
                    >
                      <X size={14} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setBrgyOpen((prev) => !prev)}
                    aria-label="Toggle barangay list"
                    className="rounded-md p-1 text-alisto-primary/50 hover:bg-alisto-primary/10 hover:text-alisto-primary"
                  >
                    <ChevronDown
                      size={15}
                      className={`transition-transform ${brgyOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                </div>
              </div>

              {brgyOpen && (
                <div
                  role="listbox"
                  aria-multiselectable="true"
                  aria-label="Batangas City Barangays"
                  className="absolute z-20 mt-1.5 max-h-56 w-full overflow-y-auto rounded-xl border border-alisto-primary/15 bg-white p-1.5 shadow-lg"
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
                          className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition ${
                            isSelected
                              ? "bg-alisto-primary/10 font-semibold text-alisto-primary"
                              : "text-alisto-primary/85 hover:bg-alisto-primary/5"
                          }`}
                        >
                          <span>{item.label}</span>
                          {isSelected && (
                            <CheckCircle2 size={14} className="shrink-0 text-alisto-leaf" />
                          )}
                        </button>
                      );
                    })
                  ) : (
                    <div className="px-3 py-2.5 text-xs text-alisto-primary/65">
                      No matching barangay in Batangas City.
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {error && (
        <p role="alert" className={`mt-4 ${errorClass}`}>
          <CircleAlert size={15} aria-hidden="true" />
          {error}
        </p>
      )}

      <button type="submit" disabled={loading} className={`mt-6 ${submitClass}`}>
        <Send size={16} />
        {loading ? "Sending Invitation..." : "Send Staff Invitation"}
      </button>
    </StaffAuthShell>
  );
}