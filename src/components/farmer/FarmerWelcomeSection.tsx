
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
      className="relative isolate -mt-[112px] overflow-hidden bg-[#E9D7AC] pt-[112px]"
    >
      {/* Palayan background */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 bg-cover bg-center"
        style={{
          backgroundImage:
            "url('/images/backgrounds/palayan.jpg')",
        }}
      />

      {/* Soft overlay */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{
          background:
            "linear-gradient(90deg, rgba(255,248,229,0.86) 0%, rgba(255,248,229,0.67) 35%, rgba(255,248,229,0.12) 70%, rgba(255,248,229,0.02) 100%)",
        }}
      />

      <div className="relative mx-auto flex min-h-[530px] max-w-[1450px] items-center px-6 pb-28 pt-12 sm:min-h-[590px] sm:px-10 lg:min-h-[640px] lg:px-16">
        {/* Welcome text */}
        <div className="relative z-10 max-w-[650px]">
          <div className="mb-5 flex items-center gap-3">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#493D50] sm:text-sm">
              Maligayang pagdating sa ALIS'TO
            </p>

            <span className="hidden h-[2px] w-12 bg-[#A66F66] sm:block" />
          </div>

          <h1
            id="farmer-welcome-title"
            className="font-[family-name:var(--font-display)] text-[52px] font-extrabold leading-[1.03] tracking-tight text-[#493D50] sm:text-[72px] lg:text-[88px]"
          >
            Kumusta,
            <br />
            <span className="text-[#617D30]">
              {firstName}!
            </span>
          </h1>

          {/* Shortened welcome message */}
          <p className="mt-6 max-w-[450px] text-sm font-medium leading-7 text-[#493D50] sm:text-base">
            Mag-ulat, subaybayan ang iyong mga pananim,
            at manatiling handa sa mga banta.
          </p>
        </div>

        {/* Maya illustration */}
        <div className="pointer-events-none absolute bottom-12 right-0 z-10 sm:right-[2%] lg:bottom-9 lg:right-[5%]">
          {/* Speech bubble positioned separately from Maya */}
          <div className="absolute bottom-[105%] right-[35%] z-20 w-[190px] rounded-[22px] border border-[#E7DCC8] bg-[#FFFDF7] px-4 py-3 text-center shadow-[0_8px_25px_rgba(73,61,80,0.12)] sm:bottom-[96%] sm:right-[48%] sm:w-[245px] sm:px-5 sm:py-4 lg:bottom-[90%] lg:right-[52%] lg:w-[285px]">
            <p className="text-[11px] font-medium leading-[1.5] text-[#493D50] sm:text-sm">
              Ako si Maya, ang kasama mo sa{" "}
              <strong className="font-extrabold text-[#617D30]">
                pangangalaga ng iyong sakahan!
              </strong>
            </p>

            {/* Speech bubble tail */}
            <span
              aria-hidden="true"
              className="absolute -bottom-[9px] right-8 h-[18px] w-[18px] rotate-45 border-b border-r border-[#E7DCC8] bg-[#FFFDF7]"
            />
          </div>

          <img
            src="/images/mascot/maya-welcome.png"
            alt="Si Maya, ang mascot ng ALIS'TO"
            className="relative z-10 w-[185px] object-contain object-bottom drop-shadow-[0_12px_18px_rgba(65,50,30,0.15)] sm:w-[290px] lg:w-[385px]"
          />
        </div>
      </div>

      {/* Olive wave */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 z-20 h-[85px] w-full text-[#A2A77B] sm:h-[105px]"
        viewBox="0 0 1440 130"
        preserveAspectRatio="none"
        fill="currentColor"
      >
        <path d="M0 45C170 135 300 12 490 52C710 100 790 125 1010 65C1190 15 1280 85 1440 25V130H0Z" />
      </svg>

      {/* Cream wave */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 z-20 h-[74px] w-full text-[#FFF8EC] sm:h-[94px]"
        viewBox="0 0 1440 130"
        preserveAspectRatio="none"
        fill="currentColor"
      >
        <path d="M0 42C180 130 320 8 500 48C710 100 810 118 1010 65C1200 14 1310 82 1440 25V130H0Z" />
      </svg>
    </section>
  );
}
