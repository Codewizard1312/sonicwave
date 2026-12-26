"use client";

import React from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { EQ_FREQUENCIES, EQ_PRESETS, cn } from "@/lib/utils";
import { usePlayerStore } from "@/store/usePlayerStore";
import type { EqPreset } from "@/types/music";

export function EqualizerModal() {
  const open = usePlayerStore((s) => s.eqOpen);
  const eqPreset = usePlayerStore((s) => s.eqPreset);
  const eqBands = usePlayerStore((s) => s.eqBands);
  const playbackRate = usePlayerStore((s) => s.playbackRate);
  const setOpen = usePlayerStore((s) => s.setEqOpen);
  const setEqPreset = usePlayerStore((s) => s.setEqPreset);
  const setEqBand = usePlayerStore((s) => s.setEqBand);
  const setPlaybackRate = usePlayerStore((s) => s.setPlaybackRate);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="glass-hero w-full max-w-lg rounded-3xl p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="h-5 w-5 text-[#22e58b]" />
            <h3 className="text-lg font-bold text-white">Audio Equalizer</h3>
          </div>
          <button onClick={() => setOpen(false)} className="rounded-full p-1.5 text-slate-300 hover:bg-white/10 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-1 text-xs text-slate-400">
          Real-time 7-band Web Audio API BiquadFilterNode processing (requires CORS-enabled stream).
        </p>

        {/* Presets */}
        <div className="mt-4 flex flex-wrap gap-2">
          {Object.keys(EQ_PRESETS).map((preset) => (
            <button
              key={preset}
              onClick={() => setEqPreset(preset as EqPreset)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition",
                eqPreset === preset
                  ? "border-[#22e58b]/40 bg-[#22e58b]/20 text-[#4ade80]"
                  : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
              )}
            >
              {preset}
            </button>
          ))}
        </div>

        {/* Sliders */}
        <div className="mt-6 grid grid-cols-7 gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          {EQ_FREQUENCIES.map((freq, idx) => (
            <div key={freq} className="flex flex-col items-center gap-2">
              <span className="text-[10px] font-semibold tabular-nums text-[#22e58b]">
                {eqBands[idx] > 0 ? `+${eqBands[idx]}` : eqBands[idx]}
              </span>
              <input
                type="range"
                min={-10}
                max={10}
                step={1}
                value={eqBands[idx]}
                onChange={(e) => setEqBand(idx, Number(e.target.value))}
                className="h-24 w-2 cursor-pointer appearance-none rounded-full bg-white/15 accent-[#22e58b] [writing-mode:vertical-lr] [direction:rtl]"
              />
              <span className="text-[10px] text-slate-400">{freq >= 1000 ? `${freq / 1000}k` : freq}</span>
            </div>
          ))}
        </div>

        {/* Playback speed */}
        <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
          <span className="text-xs font-medium text-slate-300">Playback Speed</span>
          <div className="flex gap-1.5">
            {[0.75, 1, 1.25, 1.5, 2].map((r) => (
              <button
                key={r}
                onClick={() => setPlaybackRate(r)}
                className={cn(
                  "rounded-lg border px-2.5 py-1 text-xs tabular-nums transition",
                  playbackRate === r
                    ? "border-[#22e58b]/40 bg-[#22e58b]/20 text-[#4ade80]"
                    : "border-white/10 bg-white/[0.04] text-slate-300"
                )}
              >
                {r}×
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
