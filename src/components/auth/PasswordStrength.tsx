// four-segment strength bar. purely a hint; the real rule is "at least 8 characters".
function score(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}

const LABELS = ["Mahina", "Mahina", "Katamtaman", "Malakas", "Napakalakas"];

export default function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;
  const s = score(password);
  return (
    <div className="mt-3">
      <div className="flex gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((n) => (
          <span key={n} className={`h-1.5 flex-1 rounded-full ${n <= s ? "bg-alisto-primary" : "bg-alisto-border"}`} />
        ))}
      </div>
      <p className="mt-1.5 text-xs text-alisto-muted" aria-live="polite">
        Lakas ng password: <span className="font-semibold text-alisto-primary">{LABELS[s]}</span>
      </p>
    </div>
  );
}