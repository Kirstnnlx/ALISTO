import type { CSSProperties } from "react";

type AlistoLogoProps = {
  width?: number | string;
  className?: string;
  style?: CSSProperties;
};

export default function AlistoLogo({
  width = 160,
  className = "",
  style,
}: AlistoLogoProps) {
  return (
    <img
      src="/images/branding/ALISTO%20logo.png"
      alt="ALIS'TO"
      width={typeof width === "number" ? width : undefined}
      className={`block h-auto max-w-full object-contain ${className}`}
      style={{
        width,
        ...style,
      }}
    />
  );
}
