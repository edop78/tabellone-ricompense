import type { ChildColorKey } from "../../shared/types.ts";
import { CHILD_COLORS } from "../../shared/constants.ts";

interface StarTokenProps {
  earned: boolean;
  colorKey: ChildColorKey;
  size?: number;
  interactive?: boolean;
}

export function StarToken({
  earned,
  colorKey,
  size = 34,
  interactive = false,
}: StarTokenProps) {
  const palette = CHILD_COLORS[colorKey] ?? CHILD_COLORS.amber;

  if (!earned) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className={`transition-transform duration-150 ${
          interactive ? "group-hover:scale-110 opacity-45 group-hover:opacity-80" : "opacity-35"
        }`}
      >
        <path
          d="M18 3.5L22.25 12.11L31.75 13.49L24.88 20.19L26.5 29.65L18 25.18L9.5 29.65L11.12 20.19L4.25 13.49L13.75 12.11L18 3.5Z"
          stroke="#94a3b8"
          strokeWidth="2"
          strokeDasharray="3 3"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="animate-pop-star drop-shadow-sm transition-transform duration-150 group-hover:scale-110"
    >
      <path
        d="M18 3.2L22.42 12.15L32.3 13.59L25.15 20.56L26.84 30.4L18 25.75L9.16 30.4L10.85 20.56L3.7 13.59L13.58 12.15L18 3.2Z"
        fill={palette.starFill}
        stroke={palette.starStroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M18 7.5L20.3 12.2L25.5 12.95"
        stroke="white"
        strokeOpacity="0.65"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
