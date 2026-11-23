import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CircleAlert, KeyRound, ShieldAlert, UserCheck } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { signOut, updatePassword } from "../../lib/services/auth";
import { getMyProfile, isStaffRole, type Profile } from "../../lib/services/profile";
import StaffAuthShell from "../../components/auth/StaffAuthShell";
import { PasswordInput, PasswordStrength } from "../../components/auth";
import { labelClass, submitClass, errorClass } from "../../components/auth/AuthStyles";

type InviteState =
  | { status: "verifying" }
  | { status: "invalid"; reason: string }
  | { status: "ready"; profile: Profile; email: string };

const ROLE_LABELS: Record<"expert" | "office", string> = {
  expert: "Agricultural Expert",
  office: "Municipal Office Personnel",
};

export default function StaffAcceptInvitePage() {
  const navigate = useNavigate();

  const [inviteState, setInviteState] = useState<InviteState>({ status: "verifying" });
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function verifyInviteSession() {
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const queryParams = new URLSearchParams(window.location.search);

      const urlError = hashParams.get("error") || queryParams.get("error");
      const errorCode = hashParams.get("error_code") || queryParams.get("error_code");
      const errorDesc =
        hashParams.get("error_description") || queryParams.get("error_description");

      if (urlError || errorCode) {
        const isExpired =
          errorCode === "otp_expired" ||
          (errorDesc ?? "").toLowerCase().includes("expired");

        if (active) {
          setInviteState({
            status: "invalid",
            reason: isExpired
              ? "This invitation link has expired or has already been used. Please request a new invitation from the developer or administrator."
              : errorDesc || "This invitation link is invalid. Please request a new invitation.",
          });
        }
        return;
      }

      // support pkce/token_hash invite links if configured in supabase email templates
      const tokenHash = queryParams.get("token_hash");
      const type = queryParams.get("type");
      if (tokenHash && type === "invite") {
        const { error: verifyError } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: "invite",
        });

        if (verifyError) {
          if (active) {
            setInviteState({
              status: "invalid",
              reason:
                "This invitation link is invalid, expired, or has already been used. Please request a new invitation.",
            });
          }
          return;
        }
      }

      // allow supabase client a brief moment to exchange hash tokens if present
      let {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session && window.location.hash.includes("access_token")) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        ({
          data: { session },
        } = await supabase.auth.getSession());
      }

      if (!session?.user) {
        if (active) {
          setInviteState({
            status: "invalid",
            reason:
              "No active invitation session was found. The link may have already been used or expired.",
          });
        }
        return;
      }

      const profile = await getMyProfile();
      if (!active) return;

      if (!profile || !isStaffRole(profile.role)) {
        await signOut();
        if (active) {
          setInviteState({
            status: "invalid",
            reason:
              "This account is not authorized as an Expert or Office staff member. Please contact the administrator.",
          });
        }
        return;
      }

      if (!profile.is_active) {
        await signOut();
        if (active) {
          setInviteState({
            status: "invalid",
            reason: "This staff account has been deactivated. Please contact the administrator.",
          });
        }
        return;
      }

      setInviteState({
        status: "ready",
        profile,
        email: session.user.email ?? "",
      });
    }

    void verifyInviteSession();

    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting || inviteState.status !== "ready") return;
    setFormError(null);

    if (password.length < 8) {
      setFormError("Password must be at least 8 characters long.");
      return;
    }

    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setFormError("Password must include at least one letter and one number.");
      return;
    }

    if (password !== confirmPassword) {
      setFormError("Passwords do not match. Please re-enter both fields.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await updatePassword(password);
      if (error) {
        setFormError(error);
        return;
      }

      // sign out the temporary invite session so the staff member logs in cleanly with their new credentials
      await signOut();
      navigate("/staff/login", { replace: true, state: { activated: true } });
    } catch {
      setFormError("Failed to activate your account. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (inviteState.status === "verifying") {
    return (
      <StaffAuthShell
        badge="Account Activation"
        title="Verifying Invitation"
        subtitle="Please wait while we validate your staff invitation link..."
      >
        <div className="flex items-center justify-center py-8">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-alisto-primary/20 border-t-alisto-primary" />
        </div>
      </StaffAuthShell>
    );
  }

  if (inviteState.status === "invalid") {
    return (
      <StaffAuthShell
        badge="Invitation Error"
        title="Invitation Link Unavailable"
        subtitle="We could not complete your staff account setup."
      >
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <ShieldAlert size={20} className="mt-0.5 shrink-0 text-red-600" />
          <p className="leading-relaxed">{inviteState.reason}</p>
        </div>
      </StaffAuthShell>
    );
  }

  const { profile, email } = inviteState;
  const roleLabel = ROLE_LABELS[profile.role as "expert" | "office"];

  return (
    <StaffAuthShell
      badge="Account Activation"
      title="Set Up Your Staff Password"
      subtitle="Complete your account setup to access the ALIS'TO staff portal."
      onSubmit={handleSubmit}
    >
      <div className="mb-5 rounded-xl border border-alisto-primary/12 bg-[#F6F7F4] p-4 space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-alisto-primary/65">Assigned Staff</span>
          <span className="font-semibold text-alisto-primary">{profile.full_name}</span>
        </div>
        {email && (
          <div className="flex items-center justify-between">
            <span className="text-alisto-primary/65">Email</span>
            <span className="font-medium text-alisto-primary">{email}</span>
          </div>
        )}
        <div className="flex items-center justify-between pt-1 border-t border-alisto-primary/10">
          <span className="text-alisto-primary/65">Assigned Role (Locked)</span>
          <span className="inline-flex items-center gap-1 rounded-md bg-alisto-primary px-2 py-0.5 font-semibold text-white">
            <UserCheck size={12} />
            {roleLabel}
          </span>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label htmlFor="new-staff-password" className={labelClass}>
            New Password
          </label>
          <PasswordInput
            id="new-staff-password"
            value={password}
            onChange={(val) => {
              setPassword(val);
              setFormError(null);
            }}
            placeholder="Create a strong password (min. 8 characters)"
            autoComplete="new-password"
          />
          <PasswordStrength password={password} />
        </div>

        <div>
          <label htmlFor="confirm-staff-password" className={labelClass}>
            Confirm Password
          </label>
          <PasswordInput
            id="confirm-staff-password"
            value={confirmPassword}
            onChange={(val) => {
              setConfirmPassword(val);
              setFormError(null);
            }}
            placeholder="Re-enter your new password"
            autoComplete="new-password"
          />
        </div>
      </div>

      {formError && (
        <p role="alert" className={`mt-4 ${errorClass}`}>
          <CircleAlert size={15} aria-hidden="true" />
          {formError}
        </p>
      )}

      <button type="submit" disabled={submitting} className={`mt-6 ${submitClass}`}>
        <KeyRound size={16} />
        {submitting ? "Activating Account..." : "Activate Account"}
        {!submitting && <ArrowRight size={17} />}
      </button>
    </StaffAuthShell>
  );
}