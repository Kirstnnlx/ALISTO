interface PasswordStrengthProps {
  password: string;
  variant?: "farmer" | "staff";
}

/* =========================================
   PASSWORD STRENGTH SCORE
========================================= */

function score(pw: string) {
  let s = 0;

  if (pw.length >= 8) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;

  return s;
}

/* =========================================
   PORTAL-SPECIFIC LABELS
========================================= */

const FARMER_LABELS = [
  "Mahina",
  "Mahina",
  "Katamtaman",
  "Malakas",
  "Napakalakas",
];

const STAFF_LABELS = ["Weak", "Weak", "Moderate", "Strong", "Very Strong"];

/* =========================================
   STAFF STRENGTH COLORS
========================================= */

const STAFF_BAR_COLORS = [
  "bg-[#A54B43]",
  "bg-[#A54B43]",
  "bg-[#B58A3C]",
  "bg-[#30755D]",
  "bg-[#30755D]",
];

const STAFF_TEXT_COLORS = [
  "text-[#A54B43]",
  "text-[#A54B43]",
  "text-[#986921]",
  "text-[#30755D]",
  "text-[#30755D]",
];

/* =========================================
   PASSWORD STRENGTH INDICATOR
========================================= */

export default function PasswordStrength({
  password,
  variant = "farmer",
}: PasswordStrengthProps) {
  if (!password) return null;

  const s = score(password);
  const isStaff = variant === "staff";

  const labels = isStaff ? STAFF_LABELS : FARMER_LABELS;

  const activeBarClass = isStaff ? STAFF_BAR_COLORS[s] : "bg-alisto-primary";

  const inactiveBarClass = isStaff ? "bg-[#E2E7EA]" : "bg-alisto-border";

  const strengthTextClass = isStaff
    ? STAFF_TEXT_COLORS[s]
    : "text-alisto-primary";

  return (
    <div className="mt-3">
      {/* FOUR-SEGMENT STRENGTH BAR */}

      <div className="flex gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((n) => (
          <span
            key={n}
            className={`h-1.5 flex-1 rounded-full ${
              n <= s ? activeBarClass : inactiveBarClass
            }`}
          />
        ))}
      </div>

      {/* PASSWORD STRENGTH LABEL */}

      <p
        className={`mt-1.5 text-xs ${
          isStaff ? "text-[#65757D]" : "text-alisto-muted"
        }`}
        aria-live="polite"
      >
        {isStaff ? "Password strength: " : "Lakas ng password: "}

        <span className={`font-semibold ${strengthTextClass}`}>
          {labels[s]}
        </span>
      </p>
    </div>
  );
}
