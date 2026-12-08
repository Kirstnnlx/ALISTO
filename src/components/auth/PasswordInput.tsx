import { forwardRef, useState, type InputHTMLAttributes } from "react";

import { Eye, EyeOff } from "lucide-react";

import { inputClass } from "./AuthStyles";
import { inputClass as staffInputClass } from "./StaffAuthStyles";

interface PasswordInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "onChange"
> {
  value: string;
  onChange: (value: string) => void;
  variant?: "farmer" | "staff";
}

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput(
    { value, onChange, className = "", variant = "farmer", ...rest },
    ref,
  ) {
    const [visible, setVisible] = useState(false);

    const isStaff = variant === "staff";

    return (
      <div className="relative">
        {/* PASSWORD FIELD */}

        <input
          {...rest}
          ref={ref}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${
            isStaff ? `${staffInputClass} pr-12` : `${inputClass} pr-24`
          } ${className}`}
        />

        {/* PASSWORD VISIBILITY TOGGLE */}

        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-pressed={visible}
          aria-controls={rest.id}
          aria-label={
            isStaff
              ? visible
                ? "Hide password"
                : "Show password"
              : visible
                ? "Itago ang password"
                : "Ipakita ang password"
          }
          className={
            isStaff
              ? "absolute inset-y-0 right-0 flex w-12 cursor-pointer items-center justify-center rounded-r-[8px] border-0 bg-transparent text-[#65757D] transition-colors hover:text-[#24343D] focus-visible:outline-2 focus-visible:outline-[#30755D]"
              : "absolute inset-y-0 right-0 rounded-r-xl px-4 text-xs font-semibold text-alisto-primary hover:underline"
          }
        >
          {visible ? (
            <EyeOff size={18} strokeWidth={1.8} />
          ) : (
            <Eye size={18} strokeWidth={1.8} />
          )}
        </button>
      </div>
    );
  },
);

export default PasswordInput;
