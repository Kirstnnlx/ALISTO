// temporaryyy
// fix the design soon

import { Sprout } from "lucide-react";

type AuthLoadingScreenProps = {
  message?: string;
};

export default function AuthLoadingScreen({
  message = "Sandali lang, inihahanda na ang lahat...",
}: AuthLoadingScreenProps) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-alisto-bg text-[#302D29]">
      {/* background gradients */}
      <div
        aria-hidden="true"
        className="fixed inset-0"
        style={{
          background: `
            radial-gradient(ellipse at 10% 10%, rgba(73, 61, 80, 0.28) 0%, transparent 55%),
            radial-gradient(ellipse at 90% 15%, rgba(166, 111, 102, 0.25) 0%, transparent 52%),
            radial-gradient(ellipse at 85% 90%, rgba(162, 167, 123, 0.28) 0%, transparent 55%),
            radial-gradient(ellipse at 10% 95%, rgba(102, 91, 73, 0.25) 0%, transparent 55%),
            linear-gradient(135deg, #D8D0D9 0%, #E3D8D0 45%, #E6D8D1 75%, #DCE0D1 100%)
          `,
        }}
      />

      {/* Loading content */}
      <div className="relative z-10 flex flex-col items-center gap-4 text-center">
        <div className="flex h-16 w-16 animate-pulse items-center justify-center rounded-2xl bg-alisto-primary text-[#F4F2EA] shadow-xl">
          <Sprout size={36} strokeWidth={2} />
        </div>

        <div>
          <p className="font-display text-xl font-bold tracking-tight text-alisto-primary">
            ALIS&apos;TO
          </p>

          <p className="mt-1 text-xs font-semibold text-alisto-earth">
            {message}
          </p>
        </div>
      </div>
    </div>
  );
}
