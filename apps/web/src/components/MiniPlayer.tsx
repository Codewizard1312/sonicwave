"use client";

import React from "react";
import {
  Heart, ListMusic, Maximize2, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX,
} from "lucide-react";
import { getTrackById } from "@/lib/catalog";
import { formatTime, cn } from "@/lib/utils";
import { usePlayerStore } from "@/store/usePlayerStore";

export function MiniPlayer({ visible }: { visible: boolean }) {
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const likedTrackIds = usePlayerStore((s) => s.likedTrackIds);

  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const prevTrack = usePlayerStore((s) => s.prevTrack);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const requestSeek = usePlayerStore((s) => s.requestSeek);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const setQueueOpen = usePlayerStore((s) => s.setQueueOpen);
  const setFullScreenOpen = usePlayerStore((s) => s.setFullScreenOpen);

  const track = getTrackById(currentTrackId);
  if (!track || !visible) return null;

  const isLiked = likedTrackIds.includes(track.id);
  const safeDur = Math.max(duration || track.duration || 1, 1);
  const pct = Math.min(100, (currentTime / safeDur) * 100);

  return (
    <div className="fixed bottom-[64px] left-0 right-0 z-40 px-3 pb-2 md:bottom-0 md:left-[92px] md:px-5 md:pb-3">
      <div className="glass-hero mx-auto flex max-w-[1280px] items-center justify-between gap-4 rounded-2xl px-3.5 py-2.5">
        {/* Track Info */}
        <div className="flex min-w-0 flex-1 items-center gap-3 md:max-w-[300px]">
          <button
            onClick={() => setFullScreenOpen(true)}
            className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-white/15"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={track.cover_sm_url} alt={track.title} className="h-full w-full object-cover" />
          </button>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{track.title}</p>
            <p className="truncate text-xs text-slate-300/80">{track.artist_name}</p>
          </div>
          <button
            onClick={() => toggleLike(track.id)}
            aria-label="Toggle like"
            className="ml-1 hidden shrink-0 text-slate-300 transition hover:text-[#22e58b] sm:inline-flex"
          >
            <Heart className={cn("h-4 w-4", isLiked && "fill-[#22e58b] text-[#22e58b]")} />
          </button>
        </div>

        {/* Center Controls + Progress */}
        <div className="flex flex-col items-center gap-1 md:flex-1">
          <div className="flex items-center gap-3">
            <button onClick={prevTrack} aria-label="Previous" className="hidden text-slate-200 hover:text-white sm:inline-flex">
              <SkipBack className="h-4 w-4 fill-current" />
            </button>
            <button
              onClick={togglePlay}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#071015] shadow-md transition hover:scale-105"
            >
              {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
            </button>
            <button onClick={() => nextTrack(false)} aria-label="Next" className="text-slate-200 hover:text-white">
              <SkipForward className="h-4 w-4 fill-current" />
            </button>
          </div>
          <div className="hidden w-full max-w-[380px] items-center gap-2 text-[10px] tabular-nums text-slate-400 md:flex">
            <span>{formatTime(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={safeDur}
              value={Math.min(currentTime, safeDur)}
              onChange={(e) => requestSeek(Number(e.target.value))}
              className="sw-slider h-3 flex-1"
              style={{
                background: `linear-gradient(to right, #22d3ee 0%, #22e58b ${pct}%, rgba(255,255,255,0.2) ${pct}%, rgba(255,255,255,0.2) 100%)`,
                backgroundSize: "100% 3px",
                backgroundRepeat: "no-repeat",
                backgroundPosition: "center",
              }}
            />
            <span>{formatTime(safeDur)}</span>
          </div>
        </div>

        {/* Right Controls */}
        <div className="hidden items-center gap-2.5 md:flex">
          <button onClick={() => setQueueOpen(true)} aria-label="Queue" className="text-slate-300 hover:text-[#22e58b]">
            <ListMusic className="h-4 w-4" />
          </button>
          <button onClick={toggleMute} aria-label="Mute" className="text-slate-300 hover:text-white">
            {isMuted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={isMuted ? 0 : volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="sw-slider h-3 w-20"
            style={{
              background: `linear-gradient(to right, #38bdf8 0%, #22e58b ${(isMuted ? 0 : volume) * 100}%, rgba(255,255,255,0.2) ${(isMuted ? 0 : volume) * 100}%, rgba(255,255,255,0.2) 100%)`,
              backgroundSize: "100% 3px",
              backgroundRepeat: "no-repeat",
              backgroundPosition: "center",
            }}
          />
          <button onClick={() => setFullScreenOpen(true)} aria-label="Fullscreen" className="text-slate-300 hover:text-[#22e58b]">
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
