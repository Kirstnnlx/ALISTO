import { useEffect, useState, type FormEvent } from "react";

import { useNavigate } from "react-router-dom";

import {
  ArrowRight,
  CircleAlert,
  KeyRound,
  ShieldAlert,
  UserCheck,
  Loader2,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

import { signOut, updatePassword } from "../../lib/services/auth";

import {
  getMyProfile,
  isStaffRole,
  type Profile,
} from "../../lib/services/profile";

import StaffAuthShell from "../../components/auth/StaffAuthShell";

import { PasswordInput, PasswordStrength } from "../../components/auth";

import {
  labelClass,
  submitClass,
  errorNoticeClass,
  informationCardClass,
  roleBadgeClass,
} from "../../components/auth/StaffAuthStyles";

/* =========================================
   INVITATION TYPES
========================================= */

type InviteState =
  | { status: "verifying" }
  | { status: "invalid"; reason: string }
  | {
      status: "ready";
      profile: Profile;
      email: string;
    };

const ROLE_LABELS: Record<"expert" | "office", string> = {
  expert: "Agricultural Expert",
  office: "Municipal Office Personnel",
};

/* =========================================
   STAFF ACCOUNT ACTIVATION
========================================= */

export default function StaffAcceptInvitePage() {
  const navigate = useNavigate();

  const [inviteState, setInviteState] = useState<InviteState>({
    status: "verifying",
  });

  const [password, setPassword] = useState("");

  const [confirmPassword, setConfirmPassword] = useState("");

  const [submitting, setSubmitting] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);

  /* =========================================
     INVITATION SESSION VERIFICATION
  ========================================= */

  useEffect(() => {
    let active = true;

    async function verifyInviteSession() {
      const hashParams = new URLSearchParams(
        window.location.hash.replace(/^#/, ""),
      );

      const queryParams = new URLSearchParams(window.location.search);

      const urlError = hashParams.get("error") || queryParams.get("error");

      const errorCode =
        hashParams.get("error_code") || queryParams.get("error_code");

      const errorDesc =
        hashParams.get("error_description") ||
        queryParams.get("error_description");

      if (urlError || errorCode) {
        const isExpired =
          errorCode === "otp_expired" ||
          (errorDesc ?? "").toLowerCase().includes("expired");

        if (active) {
          setInviteState({
            status: "invalid",
            reason: isExpired
              ? "This invitation link has expired or has already been used. Please request a new invitation from the developer or administrator."
              : errorDesc ||
                "This invitation link is invalid. Please request a new invitation.",
          });
        }

        return;
      }

      /* TOKEN-HASH INVITATION SUPPORT */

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

      /* CHECK INVITATION SESSION */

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

      /* VALIDATE STAFF PROFILE */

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
            reason:
              "This staff account has been deactivated. Please contact the administrator.",
          });
        }

        return;
      }

      /* INVITATION READY */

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

  /* =========================================
     ACCOUNT ACTIVATION
  ========================================= */

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    if (submitting || inviteState.status !== "ready") {
      return;
    }

    setFormError(null);

    /* PASSWORD VALIDATION */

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

      /* END TEMPORARY INVITATION SESSION */

      await signOut();

      navigate("/staff/login", {
        replace: true,
        state: { activated: true },
      });
    } catch {
      setFormError("Failed to activate your account. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  /* =========================================
     VERIFYING INVITATION STATE
  ========================================= */

  if (inviteState.status === "verifying") {
    return (
      <StaffAuthShell
        badge="Account Activation"
        title="Verifying Invitation"
        subtitle="Please wait while we validate your staff invitation link..."
      >
        <div role="status" className="flex items-center justify-center py-8">
          <Loader2
            size={30}
            strokeWidth={2}
            className="animate-spin text-[#30755D]"
            aria-hidden="true"
          />

          <span className="sr-only">Verifying staff invitation</span>
        </div>
      </StaffAuthShell>
    );
  }

  /* =========================================
     INVALID INVITATION STATE
  ========================================= */

  if (inviteState.status === "invalid") {
    return (
      <StaffAuthShell
        badge="Invitation Error"
        title="Invitation Link Unavailable"
        subtitle="We could not complete your staff account setup."
      >
        <div role="alert" className={errorNoticeClass}>
          <ShieldAlert
            size={20}
            strokeWidth={1.8}
            className="mt-0.5 shrink-0 text-[#A54B43]"
            aria-hidden="true"
          />

          <p className="leading-relaxed">{inviteState.reason}</p>
        </div>
      </StaffAuthShell>
    );
  }

  /* =========================================
     VERIFIED STAFF INFORMATION
  ========================================= */

  const { profile, email } = inviteState;

  const roleLabel = ROLE_LABELS[profile.role as "expert" | "office"];

  return (
    <StaffAuthShell
      badge="Account Activation"
      title="Set Up Your Staff Password"
      subtitle="Complete your account setup to access the ALIS'TO staff portal."
      onSubmit={handleSubmit}
    >
      {/* =====================================
          ASSIGNED STAFF INFORMATION
      ===================================== */}

      <div className={`mb-5 space-y-3 ${informationCardClass}`}>
        {/* STAFF NAME */}

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span className="text-[#65757D]">Assigned Staff</span>

          <span className="min-w-0 break-words text-right font-semibold text-[#24343D]">
            {profile.full_name}
          </span>
        </div>

        {/* STAFF EMAIL */}

        {email && (
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className="text-[#65757D]">Email</span>

            <span className="min-w-0 break-all text-right font-medium text-[#24343D]">
              {email}
            </span>
          </div>
        )}

        {/* LOCKED STAFF ROLE */}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D1D9DD] pt-3">
          <span className="text-[#65757D]">Assigned Role (Locked)</span>

          <span className={roleBadgeClass}>
            <UserCheck
              size={12}
              strokeWidth={1.8}
              className="shrink-0"
              aria-hidden="true"
            />

            {roleLabel}
          </span>
        </div>
      </div>

      {/* =====================================
          PASSWORD SETUP FORM
      ===================================== */}

      <div className="space-y-4">
        {/* NEW PASSWORD */}

        <div>
          <label htmlFor="new-staff-password" className={labelClass}>
            New Password
          </label>

          <PasswordInput
            variant="staff"
            id="new-staff-password"
            value={password}
            onChange={(val) => {
              setPassword(val);
              setFormError(null);
            }}
            placeholder="Create a strong password"
            autoComplete="new-password"
          />

          <PasswordStrength password={password} variant="staff" />
        </div>

        {/* CONFIRM PASSWORD */}

        <div>
          <label htmlFor="confirm-staff-password" className={labelClass}>
            Confirm Password
          </label>

          <PasswordInput
            variant="staff"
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

      {/* =====================================
          ACTIVATION ERROR NOTICE
      ===================================== */}

      {formError && (
        <div role="alert" className={`mt-4 ${errorNoticeClass}`}>
          <CircleAlert
            size={17}
            strokeWidth={1.8}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />

          <span>{formError}</span>
        </div>
      )}

      {/* =====================================
          ACTIVATE ACCOUNT BUTTON
      ===================================== */}

      <button
        type="submit"
        disabled={submitting}
        className={`mt-6 ${submitClass}`}
        style={{
          fontSize: "13px",
          lineHeight: "20px",
        }}
      >
        {submitting ? (
          <>
            <Loader2 size={16} className="animate-spin" aria-hidden="true" />

            <span>Activating Account...</span>
          </>
        ) : (
          <>
            <KeyRound size={16} strokeWidth={1.8} aria-hidden="true" />

            <span>Activate Account</span>

            <ArrowRight size={16} strokeWidth={1.8} aria-hidden="true" />
          </>
        )}
      </button>
    </StaffAuthShell>
  );
}
