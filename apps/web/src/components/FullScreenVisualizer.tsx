"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Heart, Minimize2, Pause, Play, Repeat, Repeat1, Shuffle,
  SkipBack, SkipForward, SlidersHorizontal, Sparkles, Type,
} from "lucide-react";
import { audioEngine } from "@/lib/audioEngine";
import { getTrackById } from "@/lib/catalog";
import { formatTime, cn } from "@/lib/utils";
import { usePlayerStore } from "@/store/usePlayerStore";
import type { VisualizerMode } from "@/types/music";

export function FullScreenVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [panelTab, setPanelTab] = useState<"visualizer" | "lyrics">("visualizer");

  const open = usePlayerStore((s) => s.fullScreenOpen);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const repeat = usePlayerStore((s) => s.repeat);
  const likedTrackIds = usePlayerStore((s) => s.likedTrackIds);
  const mode = usePlayerStore((s) => s.visualizerMode);
  const sensitivity = usePlayerStore((s) => s.visualizerSensitivity);

  const setOpen = usePlayerStore((s) => s.setFullScreenOpen);
  const setMode = usePlayerStore((s) => s.setVisualizerMode);
  const setSensitivity = usePlayerStore((s) => s.setVisualizerSensitivity);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const prevTrack = usePlayerStore((s) => s.prevTrack);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const requestSeek = usePlayerStore((s) => s.requestSeek);
  const setEqOpen = usePlayerStore((s) => s.setEqOpen);

  const track = getTrackById(currentTrackId);

  useEffect(() => {
    if (!open || panelTab !== "visualizer") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const freqBuf = new Uint8Array(new ArrayBuffer(audioEngine.fftBinCount));
    const waveBuf = new Uint8Array(new ArrayBuffer(audioEngine.fftBinCount));
    const particles = Array.from({ length: 48 }, (_, i) => ({
      angle: (i / 48) * Math.PI * 2,
      radius: 0.18 + (i % 7) * 0.04,
      speed: 0.002 + (i % 5) * 0.0008,
    }));

    const draw = () => {
      if (document.hidden) return;
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const hasFreq = isPlaying && audioEngine.getFrequencyData(freqBuf);
      const hasWave = isPlaying && audioEngine.getTimeDomainData(waveBuf);

      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, "#22d3ee");
      grad.addColorStop(0.5, "#22e58b");
      grad.addColorStop(1, "#a78bfa");

      if (mode === "bars") {
        const bars = 48;
        const barW = Math.max(4, (w - (bars - 1) * 6) / bars);
        for (let i = 0; i < bars; i++) {
          const raw = hasFreq ? freqBuf[i % freqBuf.length] : 6;
          const norm = Math.min(1, (raw / 255) * sensitivity);
          const barH = Math.max(6, norm * (h * 0.85));
          const x = i * (barW + 6);
          const y = h - barH;
          ctx.fillStyle = grad;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.roundRect(x, y, barW, barH, 6);
          ctx.fill();
        }
      } else if (mode === "waveform") {
        ctx.strokeStyle = grad;
        ctx.lineWidth = 3;
        ctx.beginPath();
        const len = waveBuf.length;
        for (let i = 0; i < len; i++) {
          const v = hasWave ? (waveBuf[i] - 128) / 128 : 0;
          const x = (i / (len - 1)) * w;
          const y = h / 2 + v * (h * 0.42) * sensitivity;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      } else if (mode === "circle") {
        const cx = w / 2;
        const cy = h / 2;
        const baseR = Math.min(w, h) * 0.24;
        const count = 64;
        for (let i = 0; i < count; i++) {
          const raw = hasFreq ? freqBuf[i % freqBuf.length] : 10;
          const len = Math.max(6, (raw / 255) * baseR * 0.9 * sensitivity);
          const ang = (i / count) * Math.PI * 2;
          ctx.strokeStyle = i % 2 === 0 ? "#22e58b" : "#38bdf8";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * baseR, cy + Math.sin(ang) * baseR);
          ctx.lineTo(cx + Math.cos(ang) * (baseR + len), cy + Math.sin(ang) * (baseR + len));
          ctx.stroke();
        }
      } else {
        const cx = w / 2;
        const cy = h / 2;
        const energy = hasFreq ? freqBuf.slice(0, 16).reduce((a, b) => a + b, 0) / (16 * 255) : 0.05;
        particles.forEach((p, idx) => {
          p.angle += p.speed * (1 + energy * 4 * sensitivity);
          const dist = p.radius * Math.min(w, h) * (1 + energy * 0.65 * sensitivity);
          const px = cx + Math.cos(p.angle) * dist;
          const py = cy + Math.sin(p.angle) * dist;
          ctx.fillStyle = idx % 3 === 0 ? "#a78bfa" : idx % 2 === 0 ? "#22e58b" : "#22d3ee";
          ctx.globalAlpha = 0.45 + energy * 0.5;
          ctx.beginPath();
          ctx.arc(px, py, 2.5 + energy * 5, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      ctx.restore();

      if (isPlaying) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => cancelAnimationFrame(rafId);
  }, [open, isPlaying, mode, sensitivity, panelTab]);

  if (!open || !track) return null;

  const isLiked = likedTrackIds.includes(track.id);
  const safeDur = Math.max(duration || track.duration || 1, 1);
  const pct = Math.min(100, (currentTime / safeDur) * 100);
  const modes: VisualizerMode[] = ["bars", "waveform", "circle", "particles"];

  return (
    <div className="fixed inset-0 z-[70] flex flex-col overflow-hidden bg-[#060c10]">
      {/* Blurred Cover Backdrop */}
      <div
        className="pointer-events-none absolute inset-0 scale-125 bg-cover bg-center opacity-40 blur-[90px]"
        style={{ backgroundImage: `url(${track.cover_url})` }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060c10]/60 via-[#071117]/75 to-[#060c10]/95" />

      {/* Top Controls */}
      <div className="relative z-10 flex items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] p-1 backdrop-blur-xl">
          <button
            onClick={() => setPanelTab("visualizer")}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
              panelTab === "visualizer" ? "bg-[#22e58b] text-[#05110f]" : "text-slate-300 hover:text-white"
            )}
          >
            <Sparkles className="h-3.5 w-3.5" /> Visualizer
          </button>
          <button
            onClick={() => setPanelTab("lyrics")}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
              panelTab === "lyrics" ? "bg-[#22e58b] text-[#05110f]" : "text-slate-300 hover:text-white"
            )}
          >
            <Type className="h-3.5 w-3.5" /> Lyrics
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setEqOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white backdrop-blur-xl hover:bg-white/15"
            aria-label="Equalizer"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
          <button
            onClick={() => setOpen(false)}
            className="flex h-10 items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 text-xs font-semibold text-white backdrop-blur-xl hover:bg-white/15"
          >
            <Minimize2 className="h-4 w-4" /> Close
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-6 px-6">
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={track.cover_url}
            alt={track.title}
            className="h-28 w-28 rounded-2xl border border-white/20 object-cover shadow-2xl sm:h-36 sm:w-36"
          />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#22e58b]">
              {track.genre} · {track.mood} · {track.features.tempo} BPM
            </p>
            <h2 className="mt-1 max-w-xl text-2xl font-bold text-white sm:text-4xl">{track.title}</h2>
            <p className="mt-1 text-base text-slate-300">{track.artist_name}</p>
            <p className="mt-1 text-[11px] text-slate-400">{track.attribution}</p>
          </div>
        </div>

        {panelTab === "visualizer" ? (
          <div className="glass-hero w-full max-w-4xl rounded-3xl p-5">
            <canvas ref={canvasRef} className="h-[220px] w-full sm:h-[260px]" />
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
              <div className="flex flex-wrap gap-2">
                {modes.map((m) => (
                  <button
                    key={m}
                    onClick={() => setMode(m)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium capitalize transition",
                      mode === m
                        ? "border-[#22e58b]/40 bg-[#22e58b]/20 text-[#4ade80]"
                        : "border-white/10 bg-white/[0.04] text-slate-300 hover:text-white"
                    )}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <span>Sensitivity</span>
                <input
                  type="range"
                  min={0.5}
                  max={2.2}
                  step={0.1}
                  value={sensitivity}
                  onChange={(e) => setSensitivity(Number(e.target.value))}
                  className="sw-slider w-24"
                  style={{
                    background: "rgba(34,229,139,0.5)",
                    backgroundSize: "100% 3px",
                    backgroundRepeat: "no-repeat",
                    backgroundPosition: "center",
                  }}
                />
              </label>
            </div>
            <p className="mt-2 text-center text-[11px] text-slate-400">
              {isPlaying
                ? "Real-time Web Audio API FFT spectrum active (stops automatically when paused or tab hidden)."
                : "Press Play to drive live FFT audio-reactive visualization."}
            </p>
          </div>
        ) : (
          <div className="glass-hero flex h-[280px] w-full max-w-3xl flex-col items-center justify-center rounded-3xl p-8 text-center">
            <Type className="mb-3 h-8 w-8 text-[#22e58b]/80" />
            <h3 className="text-lg font-semibold text-white">Authorized Lyrics Unavailable</h3>
            <p className="mt-2 max-w-md text-sm text-slate-300/85">
              SonicWave only displays synchronized LRC lyrics from licensed sources or artist-submitted metadata.
              No licensed lyric track is attached to &ldquo;{track.title}&rdquo;.
            </p>
            <p className="mt-4 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] text-slate-400">
              License: {track.license}
            </p>
          </div>
        )}
      </div>

      {/* Bottom Transport */}
      <div className="relative z-10 mx-auto w-full max-w-3xl px-6 pb-8">
        <div className="mb-3 flex items-center gap-3 text-xs tabular-nums text-slate-300">
          <span>{formatTime(currentTime)}</span>
          <input
            type="range"
            min={0}
            max={safeDur}
            value={Math.min(currentTime, safeDur)}
            onChange={(e) => requestSeek(Number(e.target.value))}
            className="sw-slider h-4 flex-1"
            style={{
              background: `linear-gradient(to right, #22d3ee 0%, #22e58b ${pct}%, rgba(255,255,255,0.2) ${pct}%, rgba(255,255,255,0.2) 100%)`,
              backgroundSize: "100% 4px",
              backgroundRepeat: "no-repeat",
              backgroundPosition: "center",
            }}
          />
          <span>{formatTime(safeDur)}</span>
        </div>
        <div className="flex items-center justify-center gap-6">
          <button onClick={() => toggleLike(track.id)} className={cn("text-slate-300", isLiked && "text-[#22e58b]")}>
            <Heart className={cn("h-5 w-5", isLiked && "fill-[#22e58b]")} />
          </button>
          <button onClick={toggleShuffle} className={cn("text-slate-300", shuffle && "text-[#22e58b]")}>
            <Shuffle className="h-5 w-5" />
          </button>
          <button onClick={prevTrack} className="text-white">
            <SkipBack className="h-6 w-6 fill-current" />
          </button>
          <button
            onClick={togglePlay}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#071015] shadow-playGlow"
          >
            {isPlaying ? <Pause className="h-6 w-6 fill-current" /> : <Play className="ml-0.5 h-6 w-6 fill-current" />}
          </button>
          <button onClick={() => nextTrack(false)} className="text-white">
            <SkipForward className="h-6 w-6 fill-current" />
          </button>
          <button onClick={cycleRepeat} className={cn("text-slate-300", repeat !== "off" && "text-[#22e58b]")}>
            {repeat === "one" ? <Repeat1 className="h-5 w-5" /> : <Repeat className="h-5 w-5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
