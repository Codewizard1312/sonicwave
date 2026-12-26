"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Check, Heart, ListMusic, ListPlus, Maximize2, MoreHorizontal,
  Pause, Play, Repeat, Repeat1, Share2, Shuffle, SkipBack, SkipForward,
  SlidersHorizontal, Volume2, VolumeX, Loader2, Disc3, ExternalLink,
  MonitorSpeaker,
} from "lucide-react";
import { EqualizerBars } from "@/components/SonicWaveLogo";
import { getTrackById } from "@/lib/catalog";
import { formatTime, cn } from "@/lib/utils";
import { usePlayerStore } from "@/store/usePlayerStore";

export function HeroPlayerCard() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [playlistSubOpen, setPlaylistSubOpen] = useState(false);

  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const contextLabel = usePlayerStore((s) => s.contextLabel);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const isBuffering = usePlayerStore((s) => s.isBuffering);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const repeat = usePlayerStore((s) => s.repeat);
  const audioError = usePlayerStore((s) => s.audioError);
  const likedTrackIds = usePlayerStore((s) => s.likedTrackIds);
  const playlists = usePlayerStore((s) => s.playlists);

  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const prevTrack = usePlayerStore((s) => s.prevTrack);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const requestSeek = usePlayerStore((s) => s.requestSeek);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const addTrackToPlaylist = usePlayerStore((s) => s.addTrackToPlaylist);
  const setEqOpen = usePlayerStore((s) => s.setEqOpen);
  const setQueueOpen = usePlayerStore((s) => s.setQueueOpen);
  const setFullScreenOpen = usePlayerStore((s) => s.setFullScreenOpen);
  const pushToast = usePlayerStore((s) => s.pushToast);

  const track = getTrackById(currentTrackId);
  if (!track) return null;

  const isLiked = likedTrackIds.includes(track.id);
  const safeDuration = Math.max(duration || track.duration || 1, 1);
  const progressPct = Math.min(100, Math.max(0, (currentTime / safeDuration) * 100));
  const volPct = (isMuted ? 0 : volume) * 100;

  return (
    <section
      aria-label="Now Playing Hero Player"
      className="relative mx-auto w-full max-w-[1040px]"
    >
      <div className="glass-hero relative grid w-full max-w-full grid-cols-1 overflow-hidden rounded-[24px] sm:rounded-[28px] md:grid-cols-[42%_58%]">
        {/* Left Album Artwork Panel */}
        <div
          onClick={() => setFullScreenOpen(true)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === "Enter" && setFullScreenOpen(true)}
          aria-label={`Open full-screen visualizer for ${track.title}`}
          className="group relative aspect-[4/3] w-full cursor-pointer overflow-hidden border-b border-white/10 md:aspect-auto md:min-h-[420px] md:border-b-0 md:border-r"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={track.cover_url}
            alt={`${track.title} artwork`}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-transparent" />
          <div className="pointer-events-none absolute bottom-5 left-5 right-5 flex items-end justify-between">
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold uppercase tracking-[0.26em] text-white/75">
                {track.genre} · {track.mood}
              </p>
              <p className="truncate text-sm font-medium tracking-[0.14em] text-white/95 uppercase">
                {track.album_title}
              </p>
            </div>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/45 text-white/90 opacity-0 backdrop-blur-md transition group-hover:opacity-100">
              <Maximize2 className="h-4 w-4" />
            </span>
          </div>
        </div>

        {/* Right Controls & Metadata Panel */}
        <div className="relative flex min-w-0 flex-col justify-between gap-5 p-5 sm:gap-6 sm:p-8 lg:p-10">
          {/* Status + Title + Actions */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-300/90">
              <EqualizerBars active={isPlaying && !isBuffering} />
              <span>{contextLabel}</span>
            </div>

            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <h1 className="line-clamp-2 text-3xl font-bold leading-[1.08] tracking-tight text-white sm:text-4xl lg:text-[44px]">
                  {track.title}
                </h1>
                <div className="mt-2.5 flex items-center gap-2">
                  <Link
                    href={`/artist/${track.artist_id}`}
                    className="truncate text-base font-normal text-slate-300/90 transition hover:text-white sm:text-[18px]"
                  >
                    {track.artist_name}
                  </Link>
                  <span
                    title={track.artist_verified ? "Verified Artist" : "Independent Artist"}
                    className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-[#22e58b] text-[#051110]"
                  >
                    <Check className="h-3 w-3 stroke-[3]" />
                  </span>
                </div>
              </div>

              {/* Like & More Circular Glass Buttons */}
              <div className="relative flex shrink-0 items-center gap-2.5 pt-1">
                <button
                  onClick={() => toggleLike(track.id)}
                  aria-label={isLiked ? "Remove from liked songs" : "Like song"}
                  className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-xl transition active:scale-95",
                    isLiked
                      ? "border-[#22e58b]/30 bg-[#22e58b]/15 text-[#4ade80] shadow-[0_0_20px_rgba(34,229,139,0.22)]"
                      : "border-white/15 bg-white/[0.06] text-white/85 hover:bg-white/[0.12]"
                  )}
                >
                  <Heart className={cn("h-5 w-5", isLiked && "fill-[#4ade80]")} />
                </button>

                <button
                  onClick={() => {
                    setMenuOpen((v) => !v);
                    setPlaylistSubOpen(false);
                  }}
                  aria-label="Track options"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white/85 backdrop-blur-xl transition hover:bg-white/[0.12]"
                >
                  <MoreHorizontal className="h-5 w-5" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 top-14 z-30 w-56 rounded-2xl border border-white/15 bg-[#0c151c]/95 p-1.5 text-sm shadow-2xl backdrop-blur-2xl">
                    <button
                      onClick={() => { addToQueue(track.id); setMenuOpen(false); }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-slate-200 hover:bg-white/10"
                    >
                      <ListMusic className="h-4 w-4 text-[#22e58b]" /> Add to Queue
                    </button>
                    <button
                      onClick={() => setPlaylistSubOpen((v) => !v)}
                      className="flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left text-slate-200 hover:bg-white/10"
                    >
                      <span className="flex items-center gap-2.5">
                        <ListPlus className="h-4 w-4 text-[#2dd4bf]" /> Add to Playlist
                      </span>
                      <span className="text-xs text-slate-400">▸</span>
                    </button>
                    {playlistSubOpen && (
                      <div className="mx-2 my-1 space-y-1 rounded-xl bg-white/[0.04] p-1.5">
                        {playlists.map((pl) => (
                          <button
                            key={pl.id}
                            onClick={() => { addTrackToPlaylist(pl.id, track.id); setMenuOpen(false); }}
                            className="block w-full truncate rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-300 hover:bg-white/10 hover:text-white"
                          >
                            {pl.title}
                          </button>
                        ))}
                      </div>
                    )}
                    <Link
                      href={`/album/${track.album_id}`}
                      onClick={() => setMenuOpen(false)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-slate-200 hover:bg-white/10"
                    >
                      <Disc3 className="h-4 w-4 text-slate-300" /> View Album
                    </Link>
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(`${window.location.origin}/album/${track.album_id}`).catch(() => {});
                        pushToast("Track link copied to clipboard", "success");
                        setMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-slate-200 hover:bg-white/10"
                    >
                      <Share2 className="h-4 w-4 text-slate-300" /> Share Track
                    </button>
                    <a
                      href={track.source_permalink}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => setMenuOpen(false)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-slate-300 hover:bg-white/10"
                    >
                      <ExternalLink className="h-4 w-4 text-slate-400" /> Source & License
                    </a>
                  </div>
                )}
              </div>
            </div>

            {audioError && (
              <p className="rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-200">
                {audioError}
              </p>
            )}
          </div>

          {/* Progress Seek Bar */}
          <div className="space-y-2">
            <input
              type="range"
              aria-label="Seek track progress"
              min={0}
              max={safeDuration}
              step={0.5}
              value={Math.min(currentTime, safeDuration)}
              onChange={(e) => requestSeek(Number(e.target.value))}
              className="sw-slider h-5 w-full"
              style={{
                background: `linear-gradient(to right, #22d3ee 0%, #22e58b ${progressPct}%, rgba(255,255,255,0.18) ${progressPct}%, rgba(255,255,255,0.18) 100%)`,
                backgroundSize: "100% 4px",
                backgroundRepeat: "no-repeat",
                backgroundPosition: "center",
              }}
            />
            <div className="flex items-center justify-between text-xs font-medium tabular-nums text-slate-300/85">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(safeDuration)}</span>
            </div>
          </div>

          {/* Main Centered Transport Controls */}
          <div className="flex items-center justify-center gap-5 sm:gap-10">
            <button
              onClick={toggleShuffle}
              aria-label="Toggle shuffle"
              className={cn(
                "relative flex h-10 w-10 items-center justify-center rounded-full transition hover:text-white",
                shuffle ? "text-[#22e58b]" : "text-slate-300/80"
              )}
            >
              <Shuffle className="h-5 w-5" />
              {shuffle && (
                <span className="absolute -bottom-0.5 h-1.5 w-1.5 rounded-full bg-[#22e58b] shadow-[0_0_8px_#22e58b]" />
              )}
            </button>

            <button
              onClick={prevTrack}
              aria-label="Previous track"
              className="flex h-11 w-11 items-center justify-center text-white/95 transition hover:scale-110 active:scale-95"
            >
              <SkipBack className="h-7 w-7 fill-white" />
            </button>

            <button
              onClick={togglePlay}
              aria-label={isPlaying ? "Pause playback" : "Start playback"}
              data-testid="hero-play-btn"
              className="flex h-[60px] w-[60px] items-center justify-center rounded-full sm:h-[68px] sm:w-[68px] bg-white text-[#071015] shadow-playGlow transition duration-200 hover:scale-105 active:scale-95 "
            >
              {isBuffering ? (
                <Loader2 className="h-7 w-7 animate-spin text-[#071015]" />
              ) : isPlaying ? (
                <Pause className="h-7 w-7 fill-[#071015]" />
              ) : (
                <Play className="ml-1 h-7 w-7 fill-[#071015]" />
              )}
            </button>

            <button
              onClick={() => nextTrack(false)}
              aria-label="Next track"
              className="flex h-11 w-11 items-center justify-center text-white/95 transition hover:scale-110 active:scale-95"
            >
              <SkipForward className="h-7 w-7 fill-white" />
            </button>

            <button
              onClick={cycleRepeat}
              aria-label={`Repeat mode: ${repeat}`}
              className={cn(
                "relative flex h-10 w-10 items-center justify-center rounded-full transition hover:text-white",
                repeat !== "off" ? "text-[#22e58b]" : "text-slate-300/80"
              )}
            >
              {repeat === "one" ? <Repeat1 className="h-5 w-5" /> : <Repeat className="h-5 w-5" />}
              {repeat !== "off" && (
                <span className="absolute -bottom-0.5 h-1.5 w-1.5 rounded-full bg-[#22e58b] shadow-[0_0_8px_#22e58b]" />
              )}
            </button>
          </div>

          {/* Bottom Floating Glass Volume & Utility Pill */}
          <div className="glass-pill-bar flex w-full min-w-0 items-center justify-between gap-2 rounded-full px-3 py-2.5 sm:gap-4 sm:px-5 sm:py-3">
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
              <button
                onClick={toggleMute}
                aria-label={isMuted ? "Unmute" : "Mute"}
                className="text-slate-200 transition hover:text-white"
              >
                {isMuted || volume === 0 ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
              </button>
              <input
                type="range"
                aria-label="Volume"
                min={0}
                max={1}
                step={0.01}
                value={isMuted ? 0 : volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="sw-slider h-5 min-w-0 flex-1 max-w-[180px]"
                style={{
                  background: `linear-gradient(to right, #38bdf8 0%, #22e58b ${volPct}%, rgba(255,255,255,0.2) ${volPct}%, rgba(255,255,255,0.2) 100%)`,
                  backgroundSize: "100% 4px",
                  backgroundRepeat: "no-repeat",
                  backgroundPosition: "center",
                }}
              />
            </div>

            <div className="flex shrink-0 items-center gap-0.5 sm:gap-2">
              <button
                onClick={() => setEqOpen(true)}
                title="Equalizer & Audio Presets"
                aria-label="Open Equalizer"
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-200 transition hover:bg-white/10 hover:text-[#22e58b]"
              >
                <SlidersHorizontal className="h-[18px] w-[18px]" />
              </button>
              <button
                onClick={() => setQueueOpen(true)}
                title="Queue & Listening Rooms"
                aria-label="Open Queue"
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-200 transition hover:bg-white/10 hover:text-[#22e58b]"
              >
                <MonitorSpeaker className="h-[18px] w-[18px]" />
              </button>
              <button
                onClick={() => setFullScreenOpen(true)}
                title="Full-Screen Player & Audio Visualizer"
                aria-label="Open Fullscreen Visualizer"
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-200 transition hover:bg-white/10 hover:text-[#22e58b]"
              >
                <Maximize2 className="h-[18px] w-[18px]" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
