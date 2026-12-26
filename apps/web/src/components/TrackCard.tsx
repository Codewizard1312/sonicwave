"use client";

import React, { useState } from "react";
import { Disc3, Heart, Pause, Play, Plus } from "lucide-react";
import type { Track } from "@/types/music";
import { formatTime, cn } from "@/lib/utils";
import { usePlayerStore } from "@/store/usePlayerStore";

interface TrackCardProps {
  track: Track;
  badge?: string;
  queue?: string[];
  contextLabel?: string;
  fullWidth?: boolean;
}

export function TrackCard({ track, badge, queue, contextLabel = "PLAYING FROM DISCOVER", fullWidth = false }: TrackCardProps) {
  const [imgErr, setImgErr] = useState(false);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const likedTrackIds = usePlayerStore((s) => s.likedTrackIds);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const addToQueue = usePlayerStore((s) => s.addToQueue);

  const isCurrent = currentTrackId === track.id;
  const isLiked = likedTrackIds.includes(track.id);

  return (
    <article
      className={cn(
        "glass-card group relative flex flex-col rounded-2xl p-3",
        fullWidth ? "w-full min-w-0" : "w-[184px] shrink-0 sm:w-[198px]",
        isCurrent && "border-[#22e58b]/40 bg-[#22e58b]/[0.07]"
      )}
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-gradient-to-br from-[#0f242c] via-[#131d33] to-[#2e1a4a]">
        {!imgErr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={track.cover_sm_url}
            alt={track.title}
            loading="lazy"
            onError={() => setImgErr(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#22e58b]/70">
            <Disc3 className="h-10 w-10" />
            <span className="px-2 text-center text-[10px] font-medium uppercase tracking-wider text-slate-300/80">{track.genre}</span>
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
        <button
          onClick={() => (isCurrent ? togglePlay() : playTrack(track.id, contextLabel, queue))}
          aria-label={isCurrent && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
          className={cn(
            "absolute bottom-2.5 right-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-[#22e58b] text-[#05110f] shadow-mintGlow transition duration-200",
            isCurrent && isPlaying
              ? "translate-y-0 opacity-100"
              : "translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100"
          )}
        >
          {isCurrent && isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
        </button>
      </div>

      <div className="mt-3 min-w-0 flex-1 space-y-1">
        <p className="truncate text-sm font-semibold text-white">{track.title}</p>
        <p className="truncate text-xs text-slate-300/80">{track.artist_name}</p>
        {badge && (
          <p className="mt-1 inline-block max-w-full truncate rounded-full border border-[#22e58b]/20 bg-[#22e58b]/10 px-2 py-0.5 text-[10px] font-medium text-[#4ade80]">
            {badge}
          </p>
        )}
      </div>

      <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
        <span className="truncate">{track.genre} · {formatTime(track.duration)}</span>
        <div className="flex shrink-0 items-center gap-1.5 opacity-80 transition group-hover:opacity-100">
          <button onClick={() => toggleLike(track.id)} aria-label="Like" className="hover:text-[#22e58b]">
            <Heart className={cn("h-3.5 w-3.5", isLiked && "fill-[#22e58b] text-[#22e58b]")} />
          </button>
          <button onClick={() => addToQueue(track.id)} aria-label="Add to queue" className="hover:text-[#2dd4bf]">
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}
