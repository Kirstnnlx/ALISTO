
export default function FarmerAdvisoryPreview() {
  return (
    <section
      aria-labelledby="advisory-preview-title"
      className="mt-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
    >
      <h2
        id="advisory-preview-title"
        className="text-lg font-semibold text-[#493D50]"
      >
        Mga Paalala at Abiso
      </h2>

      <p className="mt-3 text-sm text-gray-600">
        Wala pang available na abiso.
      </p>

      <p className="mt-2 text-xs leading-relaxed text-gray-500">
        Dito makikita ang mahahalagang paalala tungkol sa mga peste,
        sakit, at pangangalaga ng pananim kapag available na ang mga ito.
      </p>
    </section>
  );
}
