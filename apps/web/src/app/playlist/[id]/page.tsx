"use client";

import React from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowDown, ArrowUp, Play, Share2, Trash2 } from "lucide-react";
import { ALL_TRACKS, getTrackById } from "@/lib/catalog";
import { formatDurationLong, formatTime } from "@/lib/utils";
import { usePlayerStore } from "@/store/usePlayerStore";

export default function PlaylistDetailPage() {
  const params = useParams<{ id: string }>();
  const playlists = usePlayerStore((s) => s.playlists);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const removeTrack = usePlayerStore((s) => s.removeTrackFromPlaylist);
  const reorder = usePlayerStore((s) => s.reorderPlaylistTracks);
  const pushToast = usePlayerStore((s) => s.pushToast);

  const pl = playlists.find((p) => p.id === params.id);
  if (!pl) {
    return <div className="py-20 text-center text-slate-400">Playlist not found. <Link href="/library" className="text-[#22e58b] underline">Back to Library</Link></div>;
  }

  const tracks = pl.track_ids.map((id) => getTrackById(id)).filter((t): t is NonNullable<typeof t> => Boolean(t));
  const totalSec = tracks.reduce((s, t) => s + t.duration, 0);

  return (
    <div className="mx-auto max-w-[1060px] space-y-8 pt-2">
      <div className="glass-hero flex flex-col items-start gap-6 rounded-[28px] p-6 sm:flex-row sm:items-end sm:p-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pl.cover_url || ALL_TRACKS[0].cover_sm_url} alt={pl.title} className="h-40 w-40 shrink-0 rounded-2xl object-cover shadow-2xl" />
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#22e58b]">{pl.visibility} Playlist · Code {pl.share_code}</p>
          <h1 className="text-3xl font-bold text-white sm:text-4xl">{pl.title}</h1>
          <p className="max-w-xl text-sm text-slate-300">{pl.description}</p>
          <p className="text-xs text-slate-400">{pl.owner_name} · {tracks.length} tracks · {formatDurationLong(totalSec)}</p>
          <div className="flex gap-3 pt-2">
            <button onClick={() => tracks[0] && playTrack(tracks[0].id, `PLAYLIST · ${pl.title.toUpperCase()}`, pl.track_ids)} className="flex items-center gap-2 rounded-full bg-[#22e58b] px-6 py-2.5 text-xs font-bold text-[#05110f]">
              <Play className="h-4 w-4 fill-current" /> Play Playlist
            </button>
            <button onClick={() => { navigator.clipboard?.writeText(window.location.href).catch(() => {}); pushToast("Playlist share link copied", "success"); }} className="glass-pill flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs text-white">
              <Share2 className="h-4 w-4" /> Share
            </button>
          </div>
        </div>
      </div>

      <div className="glass-card divide-y divide-white/5 overflow-hidden rounded-2xl">
        {tracks.map((t, idx) => (
          <div key={t.id} className="flex items-center gap-3 px-4 py-3 hover:bg-white/[0.04]">
            <span className="w-6 text-center text-xs text-slate-400">{idx + 1}</span>
            <button onClick={() => playTrack(t.id, `PLAYLIST · ${pl.title.toUpperCase()}`, pl.track_ids)} className="h-10 w-10 overflow-hidden rounded-lg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={t.cover_sm_url} alt={t.title} className="h-full w-full object-cover" />
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{t.title}</p>
              <p className="truncate text-xs text-slate-400">{t.artist_name}</p>
            </div>
            <span className="hidden text-xs tabular-nums text-slate-400 sm:inline">{formatTime(t.duration)}</span>
            <button disabled={idx === 0} onClick={() => reorder(pl.id, idx, idx - 1)} className="p-1 text-slate-400 hover:text-white disabled:opacity-25"><ArrowUp className="h-3.5 w-3.5" /></button>
            <button disabled={idx === tracks.length - 1} onClick={() => reorder(pl.id, idx, idx + 1)} className="p-1 text-slate-400 hover:text-white disabled:opacity-25"><ArrowDown className="h-3.5 w-3.5" /></button>
            <button onClick={() => removeTrack(pl.id, t.id)} className="p-1 text-slate-400 hover:text-rose-400"><Trash2 className="h-3.5 w-3.5" /></button>
          </div>
        ))}
      </div>
    </div>
  );
}
