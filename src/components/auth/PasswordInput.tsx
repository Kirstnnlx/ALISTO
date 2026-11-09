import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { inputClass } from "./AuthStyles";

type Props = {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
};

export default function PasswordInput({ id, value, onChange, placeholder, autoComplete }: Props) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={show ? "text" : "password"}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${inputClass} pr-12`}
      />
      <button
        type="button"
        onClick={() => setShow(!show)}
        aria-label={show ? "Itago ang password" : "Ipakita ang password"}
        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#665B49]"
      >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}