import { useState, type FormEvent } from "react";
import { CheckCircle2, CircleAlert, Send } from "lucide-react";
import StaffAuthShell from "../../components/auth/StaffAuthShell";
import { inputClass, labelClass, submitClass, errorClass } from "../../components/auth/AuthStyles";

type StaffRole = "expert" | "office";

export default function StaffInvitePage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<StaffRole>("office");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setSuccessMessage(null);

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      setError("Please enter the staff member's full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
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
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        setError(payload.error || "Failed to send staff invitation.");
        return;
      }

      setSuccessMessage(
        `Invitation sent to ${cleanEmail} with role "${role.toUpperCase()}". They will receive an email to set their password.`
      );
      setFullName("");
      setEmail("");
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
                  desc: "Municipal incident triage & verification",
                },
                {
                  value: "expert",
                  title: "Expert",
                  desc: "Agronomist diagnosis & advisories",
                },
              ] as const
            ).map((option) => {
              const selected = role === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setRole(option.value)}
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