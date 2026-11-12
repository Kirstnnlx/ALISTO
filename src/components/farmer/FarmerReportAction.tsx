
export default function FarmerReportAction() {
  return (
    <section
      aria-labelledby="report-action-title"
      className="mt-6 rounded-xl border border-green-200 bg-white p-5 shadow-sm"
    >
      <h2
        id="report-action-title"
        className="text-lg font-semibold text-[#493D50]"
      >
        May problema ba sa iyong pananim?
      </h2>

      <p className="mt-2 text-sm leading-relaxed text-gray-600">
        Dito ka makakapag-ulat ng mga peste, sakit, o iba pang
        problemang napansin sa iyong pananim.
      </p>

      <button
        type="button"
        disabled
        className="mt-5 flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg bg-[#28794D] px-5 py-3 text-sm font-semibold text-white opacity-75 sm:w-auto"
      >
        <span aria-hidden="true">+</span>
        Mag-ulat ng Problema
      </button>

      <p className="mt-3 text-xs text-gray-500">
        Malapit nang maging available ang pag-uulat.
      </p>
    </section>
  );
}
