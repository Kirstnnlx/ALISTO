
type FarmerWelcomeSectionProps = {
  name: string | null;
  barangay: string | null;
};

export default function FarmerWelcomeSection({
  name,
}: FarmerWelcomeSectionProps) {
  const displayName = name?.trim() || "Magsasaka";
  const firstName = displayName.split(/\s+/)[0];

  return (
    <section
      aria-labelledby="farmer-welcome-title"
      className="relative isolate -mt-[72px] overflow-hidden bg-[#FFF8EC] pt-[72px]"
    >
      {/* Original palayan background */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 bg-cover bg-center"
        style={{
          backgroundImage:
            "url('/images/backgrounds/palayan.jpg')",
        }}
      />

      {/* Warm sunset overlay */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{
          background:
            "linear-gradient(90deg, rgba(255,235,194,0.92) 0%, rgba(255,240,211,0.73) 46%, rgba(255,248,236,0.24) 100%)",
        }}
      />

      {/* Main welcome container */}
      <div className="relative mx-auto max-w-[1450px] px-5 pb-8 pt-3 sm:px-10 sm:pb-16 sm:pt-10 lg:px-16">
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] items-center gap-2 sm:grid-cols-2 sm:gap-8">

          {/* Left: Welcome message */}
          <div className="relative z-10 min-w-0">
            <p className="mb-3 text-[9px] font-bold uppercase tracking-[0.08em] text-[#795D44] sm:text-sm">
              Maligayang pagdating sa ALIS'TO
            </p>

            <h1
              id="farmer-welcome-title"
              className="font-[family-name:var(--font-display)] text-[clamp(25px,7vw,36px)] font-extrabold leading-[1.08] tracking-tight text-[#493D50] sm:text-[64px] lg:text-[82px]"
            >
              Kumusta,
              <br />
              <span className="break-words text-[#617D30]">
                {firstName}!
              </span>
            </h1>

            <p className="mt-4 text-[11px] font-medium leading-[1.6] text-[#493D50] sm:mt-6 sm:max-w-[430px] sm:text-base">
              Mag-ulat at subaybayan ang iyong mga pananim
              upang manatiling handa sa mga banta.
            </p>
          </div>

          {/* Right: Original Maya mascot */}
          <div className="relative z-10 flex min-w-0 flex-col items-center justify-end pt-6 sm:pt-16">

            {/* Maya's speech bubble */}
            <div className="relative z-20 mb-[-6px] w-full max-w-[175px] rounded-[16px] border border-[#E7DCC8] bg-[#FFFDF7]/95 px-2.5 py-2.5 text-center shadow-[0_6px_18px_rgba(73,61,80,0.10)] sm:max-w-[250px] sm:rounded-[22px] sm:px-5 sm:py-4">
              <p className="text-[9px] font-medium leading-[1.45] text-[#493D50] sm:text-sm">
                Ako si Maya, ang kasama mo sa{" "}
                <strong className="font-extrabold text-[#617D30]">
                  pangangalaga ng iyong sakahan!
                </strong>
              </p>

              {/* Speech bubble tail */}
              <span
                aria-hidden="true"
                className="absolute -bottom-[7px] right-8 h-3.5 w-3.5 rotate-45 border-b border-r border-[#E7DCC8] bg-[#FFFDF7]"
              />
            </div>

            {/* Original Maya image */}
            <img
              src="/images/mascot/maya-welcome.png"
              alt="Si Maya, ang mascot ng ALIS'TO"
              className="relative z-10 w-full max-w-[175px] object-contain object-bottom drop-shadow-[0_10px_18px_rgba(65,50,30,0.15)] sm:max-w-[300px] lg:max-w-[380px]"
            />
          </div>
        </div>
      </div>

      {/* Soft cream transition at the bottom */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-14 w-full"
        style={{
          background:
            "linear-gradient(to bottom, transparent, #FFF8EC)",
        }}
      />
    </section>
  );
}
