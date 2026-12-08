import { ChevronDown } from "lucide-react";
import { BARANGAYS } from "../../data/barangays";

export default function BarangaySelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="relative">
      <select
        id="barangay"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none rounded-xl border border-alisto-stepper-line bg-white px-4 py-3 pr-10 text-sm text-[#302D29] outline-none transition focus:border-alisto-terracotta focus:ring-2 focus:ring-[#A66F66]/15"
      >
        <option value="" disabled>
          Pumili ng barangay
        </option>
        {BARANGAYS.map((b) => (
          <option key={b.value} value={b.value}>
            {b.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={17}
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-alisto-earth"
      />
    </div>
  );
}