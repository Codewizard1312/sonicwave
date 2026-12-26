"use client";

import React from "react";
import Link from "next/link";
import { Heart, Play, Plus, Shuffle } from "lucide-react";
import { getTrackById } from "@/lib/catalog";
import { formatDurationLong, formatTime } from "@/lib/utils";
import { usePlayerStore } from "@/store/usePlayerStore";

export default function LikedSongsPage() {
  const likedTrackIds = usePlayerStore((s) => s.likedTrackIds);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);

  const tracks = likedTrackIds.map((id) => getTrackById(id)).filter((t): t is NonNullable<typeof t> => Boolean(t));
  const totalDuration = tracks.reduce((sum, t) => sum + t.duration, 0);

  return (
    <div className="mx-auto max-w-[1100px] space-y-8 pt-2">
      <div className="glass-hero flex flex-col items-start gap-6 rounded-[28px] p-6 sm:flex-row sm:items-end sm:p-8">
        <div className="flex h-36 w-36 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#22d3ee] via-[#22e58b] to-[#6d28d9] shadow-2xl">
          <Heart className="h-16 w-16 fill-white text-white" />
        </div>
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#22e58b]">Playlist</p>
          <h1 className="text-4xl font-bold text-white sm:text-5xl">Liked Songs</h1>
          <p className="text-sm text-slate-300">{tracks.length} songs · {formatDurationLong(totalDuration)}</p>
          <div className="flex gap-3 pt-2">
            <button
              disabled={!tracks.length}
              onClick={() => tracks[0] && playTrack(tracks[0].id, "LIKED SONGS", tracks.map((t) => t.id))}
              className="flex items-center gap-2 rounded-full bg-[#22e58b] px-6 py-2.5 text-xs font-bold text-[#05110f] disabled:opacity-40"
            >
              <Play className="h-4 w-4 fill-current" /> Play All
            </button>
            <button
              disabled={!tracks.length}
              onClick={() => { toggleShuffle(); if (tracks[0]) playTrack(tracks[Math.floor(Math.random() * tracks.length)].id, "LIKED SONGS", tracks.map((t) => t.id)); }}
              className="glass-pill flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-40"
            >
              <Shuffle className="h-4 w-4" /> Shuffle
            </button>
          </div>
        </div>
      </div>

      {tracks.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center text-sm text-slate-400">
          No liked songs yet. Tap the heart on any track to save it here.
        </div>
      ) : (
        <div className="glass-card divide-y divide-white/5 overflow-hidden rounded-2xl">
          {tracks.map((t, idx) => (
            <div key={t.id} className="flex items-center gap-3.5 px-4 py-3 transition hover:bg-white/[0.04]">
              <span className="w-6 text-center text-xs tabular-nums text-slate-400">{idx + 1}</span>
              <button onClick={() => playTrack(t.id, "LIKED SONGS", tracks.map((x) => x.id))} className="h-11 w-11 shrink-0 overflow-hidden rounded-xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.cover_sm_url} alt={t.title} className="h-full w-full object-cover" />
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">{t.title}</p>
                <Link href={`/artist/${t.artist_id}`} className="truncate text-xs text-slate-400 hover:text-white">{t.artist_name}</Link>
              </div>
              <span className="hidden text-xs text-slate-400 sm:inline">{t.genre}</span>
              <span className="text-xs tabular-nums text-slate-400">{formatTime(t.duration)}</span>
              <button onClick={() => toggleLike(t.id)} aria-label="Unlike" className="text-[#22e58b] hover:opacity-75"><Heart className="h-4 w-4 fill-current" /></button>
              <button onClick={() => addToQueue(t.id)} aria-label="Queue" className="text-slate-400 hover:text-[#2dd4bf]"><Plus className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
