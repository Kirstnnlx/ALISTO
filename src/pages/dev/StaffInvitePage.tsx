import { useState, useRef, useEffect, type FormEvent } from "react";
import { CheckCircle2, CircleAlert, Send, Search, ChevronDown, X } from "lucide-react";
import StaffAuthShell from "../../components/auth/StaffAuthShell";
import { inputClass, labelClass, submitClass, errorClass } from "../../components/auth/AuthStyles";
import { EXPERT_SPECIALIZATIONS } from "../../data/specializations";

type StaffRole = "expert" | "office";

export default function StaffInvitePage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<StaffRole>("office");

  const [specialization, setSpecialization] = useState("");
  const [specSearch, setSpecSearch] = useState("");
  const [specOpen, setSpecOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setSpecOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filter using the imported EXPERT_SPECIALIZATIONS array
  const filteredSpecializations = EXPERT_SPECIALIZATIONS.filter((item) => {
    const q = specSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      item.label.toLowerCase().includes(q) ||
      item.domain.toLowerCase().includes(q) ||
      item.categories.some((cat) => cat.toLowerCase().includes(q))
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
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        setError(payload.error || "Failed to send staff invitation.");
        return;
      }

      setSuccessMessage(
        role === "expert"
          ? `Invitation sent to ${cleanEmail} as EXPERT (${cleanSpec}). They will receive an email to set their password.`
          : `Invitation sent to ${cleanEmail} with role "OFFICE". They will receive an email to set their password.`
      );
      setFullName("");
      setEmail("");
      setSpecialization("");
      setSpecSearch("");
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