
type AuthLoadingScreenProps = {
  message?: string;
};

const LOGO_PATH = "/images/branding/ALISTO%20logo.png";

export default function AuthLoadingScreen({
  message = "Sandali lang, inihahanda na ang lahat...",
}: AuthLoadingScreenProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[#FFFDF8] px-6 text-[#493D50]"
    >
      {/* Warm ALIS'TO background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background: `
            radial-gradient(
              ellipse 85% 650px at 0% 0%,
              rgba(255, 209, 139, 0.78) 0%,
              rgba(255, 226, 173, 0.55) 28%,
              rgba(255, 240, 212, 0.28) 58%,
              transparent 100%
            ),
            radial-gradient(
              ellipse 95% 80% at 100% 100%,
              rgba(255, 209, 139, 0.68) 0%,
              rgba(255, 228, 183, 0.46) 28%,
              rgba(255, 241, 216, 0.24) 55%,
              transparent 100%
            ),
            #FFFDF8
          `,
        }}
      />

      {/* Loading content */}
      <div className="relative z-10 flex w-full max-w-[340px] flex-col items-center text-center">
        {/* Official ALIS'TO logo - smaller size */}
        <img
          src={LOGO_PATH}
          alt="ALIS'TO"
          className="h-16 w-auto max-w-full object-contain sm:h-20"
        />

        {/* Three bouncing loading dots */}
        <div
          aria-hidden="true"
          className="mt-7 flex items-center justify-center gap-2"
        >
          <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-[#607F14] [animation-delay:-0.3s]" />

          <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-[#8BA54A] [animation-delay:-0.15s]" />

          <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-[#C4A16C]" />
        </div>

        {/* Loading message */}
        <p className="mt-5 text-[13px] font-semibold leading-relaxed text-[#795D44] sm:text-sm">
          {message}
        </p>

        {/* Tagline */}
        <p className="mt-2 text-[11px] text-[#92774F]">
          Kaagapay ng mga magsasakang Pilipino
        </p>
      </div>
    </div>
  );
}
