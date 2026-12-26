import React, { useId } from "react";

export function SonicWaveLogo({ size = 38 }: { size?: number }) {
  const gradId = useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-label="SonicWave Logo"
      className="shrink-0 drop-shadow-[0_0_16px_rgba(34,229,139,0.45)]"
    >
      <defs>
        <linearGradient id={`swGrad_${gradId}`} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop stopColor="#22e58b" />
          <stop offset="1" stopColor="#1bc47d" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="28" fill={`url(#swGrad_${gradId})`} />
      <path d="M16.5 25.5C26.5 20 39 20.5 48.5 26.8" stroke="#061214" strokeWidth="4.6" strokeLinecap="round" />
      <path d="M19.5 34.5C27.5 30 37.5 30.4 45 35.4" stroke="#061214" strokeWidth="4" strokeLinecap="round" />
      <path d="M23 42.5C29 39.2 36 39.4 41.5 42.8" stroke="#061214" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}

export function EqualizerBars({ active }: { active: boolean }) {
  return (
    <span className="inline-flex h-4 items-end gap-[2.5px]" aria-hidden="true">
      <span className={`w-[2.5px] rounded-full bg-[#22e58b] ${active ? "eq-bar-1" : "eq-paused"}`} />
      <span className={`w-[2.5px] rounded-full bg-[#22e58b] ${active ? "eq-bar-2" : "eq-paused"}`} />
      <span className={`w-[2.5px] rounded-full bg-[#2dd4bf] ${active ? "eq-bar-3" : "eq-paused"}`} />
      <span className={`w-[2.5px] rounded-full bg-[#22e58b] ${active ? "eq-bar-4" : "eq-paused"}`} />
    </span>
  );
}
