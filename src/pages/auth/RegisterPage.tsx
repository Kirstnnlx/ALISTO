
import {
  Sprout,
  ArrowRight,
  MapPin,
  LocateFixed,
  ChevronDown,
  ShieldCheck,
  MapPinned,
} from "lucide-react";

export default function RegisterPage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#E3DAD8] text-[#302D29]">

      {/* Soft Full-Page Palette Gradient */}
      <div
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

      {/* Soft Decorative Overlays */}
      <div className="fixed -top-40 left-1/3 h-[500px] w-[500px] rounded-full bg-[#D79C68]/10 blur-[150px]" />

      <div className="fixed -bottom-48 right-1/4 h-[500px] w-[500px] rounded-full bg-[#A2A77B]/10 blur-[150px]" />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-6 py-6 md:px-12 lg:px-16">

        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#493D50] text-[#F4F2EA] shadow-md">
            <Sprout size={25} />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-[0.12em] text-[#493D50]">
              ALIS'TO
            </h1>

            <p className="text-[11px] tracking-wide text-[#665B49]">
              Kaagapay ng mga magsasakang Pilipino
            </p>
          </div>
        </div>

        {/* Login Link */}
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-[#493D50] sm:block">
            May account ka na?
          </span>

          <button
            type="button"
            className="rounded-full border border-[#665B49]/60 px-5 py-2.5 text-sm font-semibold text-[#493D50] transition hover:bg-[#493D50] hover:text-white"
          >
            Mag-log In
          </button>
        </div>
      </header>

      {/* Main Registration Area */}
      <main className="relative z-10 flex min-h-[calc(100vh-100px)] items-center justify-center px-4 py-6 sm:px-6">

        <section className="w-full max-w-[760px] rounded-[28px] border border-white/80 bg-[#FAF9F5] px-6 py-7 shadow-[0_24px_80px_rgba(73,61,80,0.14)] sm:px-10 sm:py-7">

          {/* Form Heading */}
          <div className="mb-4 text-center">

            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAE2DE] text-[#493D50]">
              <Sprout size={26} strokeWidth={1.7} />
            </div>

            <h2 className="text-2xl font-bold tracking-tight text-[#493D50] sm:text-[28px]">
              Gumawa ng Account
            </h2>

            <p className="mt-1.5 text-sm text-[#665B49]">
              Maging bahagi ng ALIS'TO para sa mas maayos na
              pangangalaga sa iyong sakahan.
            </p>
          </div>

          {/* Google Sign Up */}
          <button
            type="button"
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-[#D5C9B8] bg-white px-5 py-3 text-sm font-semibold text-[#493D50] transition hover:bg-[#F4F2EA]"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full text-base font-bold">
              G
            </span>

            Magpatuloy gamit ang Google
          </button>

          {/* Divider */}
          <div className="my-4 flex items-center gap-4">
            <div className="h-px flex-1 bg-[#D5C9B8]" />

            <span className="text-[10px] font-semibold tracking-[0.12em] text-[#8A8176]">
              O ILAGAY ANG IYONG IMPORMASYON
            </span>

            <div className="h-px flex-1 bg-[#D5C9B8]" />
          </div>

          {/* Personal Information */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

            {/* Full Name */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-[#493D50]">
                Buong Pangalan *
              </label>

              <input
                type="text"
                placeholder="Ilagay ang iyong buong pangalan"
                className="w-full rounded-xl border border-[#D5C9B8] bg-white px-4 py-3 text-sm text-[#302D29] outline-none transition placeholder:text-[#A49A8D] focus:border-[#A66F66] focus:ring-2 focus:ring-[#A66F66]/15"
              />
            </div>

            {/* Phone Number */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-[#493D50]">
                Numero ng Cellphone *
              </label>

              <input
                type="tel"
                placeholder="09XX XXX XXXX"
                className="w-full rounded-xl border border-[#D5C9B8] bg-white px-4 py-3 text-sm text-[#302D29] outline-none transition placeholder:text-[#A49A8D] focus:border-[#A66F66] focus:ring-2 focus:ring-[#A66F66]/15"
              />
            </div>

          </div>

          {/* Farm Location */}
          <div className="mt-5">

            <div className="mb-2 flex items-center gap-2">
              <MapPin size={19} className="text-[#A66F66]" />

              <h3 className="text-sm font-bold text-[#493D50]">
                Lokasyon ng Iyong Sakahan *
              </h3>
            </div>

            <p className="mb-3 text-xs leading-5 text-[#665B49]">
              Ilagay ang lokasyon upang makatanggap ka ng mga babala
              at impormasyong angkop sa inyong lugar.
            </p>

            {/* GPS Location Option */}
            <div className="rounded-xl border border-[#D5C9B8] bg-[#F0EEE7] p-3">

              <div className="flex items-center gap-3">

                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#493D50]/10 text-[#493D50]">
                  <LocateFixed size={21} />
                </div>

                <div className="flex-1">
                  <p className="text-sm font-semibold text-[#493D50]">
                    Gamitin ang Kasalukuyang Lokasyon
                  </p>

                  <p className="mt-0.5 text-xs text-[#665B49]">
                    Opsyonal. Maaari mong gamitin ang GPS ng iyong device.
                  </p>
                </div>

                <span className="rounded-full bg-[#A2A77B]/25 px-3 py-1 text-[10px] font-semibold text-[#665B49]">
                  Opsyonal
                </span>

              </div>

              <button
                type="button"
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-[#665B49] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#493D50]"
              >
                <MapPinned size={17} />
                Gamitin ang GPS Location
              </button>

            </div>

            {/* Manual Location Divider */}
            <div className="my-3 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#D5C9B8]" />

              <span className="text-[10px] font-semibold tracking-wider text-[#8A8176]">
                O MANU-MANONG ILAGAY
              </span>

              <div className="h-px flex-1 bg-[#D5C9B8]" />
            </div>

            {/* Municipality and Barangay */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

              {/* Municipality */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-[#493D50]">
                  Munisipalidad / Lungsod *
                </label>

                <div className="relative">
                  <select
                    defaultValue=""
                    className="w-full appearance-none rounded-xl border border-[#D5C9B8] bg-white px-4 py-3 pr-10 text-sm text-[#665B49] outline-none transition focus:border-[#A66F66] focus:ring-2 focus:ring-[#A66F66]/15"
                  >
                    <option value="" disabled>
                      Pumili ng munisipalidad
                    </option>

                    <option value="sample">
                      Halimbawa: Lipa City
                    </option>
                  </select>

                  <ChevronDown
                    size={17}
                    className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#665B49]"
                  />
                </div>
              </div>

              {/* Barangay */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-[#493D50]">
                  Barangay *
                </label>

                <div className="relative">
                  <select
                    defaultValue=""
                    className="w-full appearance-none rounded-xl border border-[#D5C9B8] bg-white px-4 py-3 pr-10 text-sm text-[#665B49] outline-none transition focus:border-[#A66F66] focus:ring-2 focus:ring-[#A66F66]/15"
                  >
                    <option value="" disabled>
                      Pumili ng barangay
                    </option>

                    <option value="sample">
                      Halimbawa: Barangay 1
                    </option>
                  </select>

                  <ChevronDown
                    size={17}
                    className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#665B49]"
                  />
                </div>
              </div>

            </div>

            <p className="mt-2 text-[11px] leading-5 text-[#82796D]">
              Hindi kailangang ibahagi ang iyong GPS location.
              Maaari mong ilagay ang lokasyon nang mano-mano.
            </p>

          </div>

          {/* Create Account Button */}
          <button
            type="button"
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#493D50] to-[#665B49] px-5 py-3.5 text-sm font-bold tracking-wide text-white shadow-lg shadow-[#493D50]/15 transition hover:brightness-110"
          >
            Gumawa ng Account
            <ArrowRight size={17} />
          </button>

          {/* Privacy Footer */}
          <div className="mt-3 flex items-center justify-center gap-2 text-center text-[11px] text-[#82796D]">
            <ShieldCheck size={15} className="shrink-0 text-[#A2A77B]" />

            <span>Ligtas at pribado ang iyong impormasyon.</span>
          </div>

        </section>
      </main>
    </div>
  );
}
