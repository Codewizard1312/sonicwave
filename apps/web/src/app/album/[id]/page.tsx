"use client";

import React from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ExternalLink, Heart, Play, Share2 } from "lucide-react";
import { getAlbumById, getTracksByAlbum } from "@/lib/catalog";
import { cn, formatDurationLong, formatTime } from "@/lib/utils";
import { usePlayerStore } from "@/store/usePlayerStore";

export default function AlbumPage() {
  const params = useParams<{ id: string }>();
  const album = getAlbumById(params.id);
  const tracks = album ? getTracksByAlbum(album.id) : [];

  const savedAlbumIds = usePlayerStore((s) => s.savedAlbumIds);
  const toggleSaveAlbum = usePlayerStore((s) => s.toggleSaveAlbum);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const pushToast = usePlayerStore((s) => s.pushToast);

  if (!album) {
    return <div className="py-20 text-center text-slate-400">Album not found. <Link href="/" className="text-[#22e58b] underline">Go Home</Link></div>;
  }

  const saved = savedAlbumIds.includes(album.id);

  return (
    <div className="mx-auto max-w-[1060px] space-y-8 pt-2">
      <div className="glass-hero flex flex-col items-start gap-6 rounded-[28px] p-6 sm:flex-row sm:items-end sm:p-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={album.cover_url} alt={album.title} className="h-44 w-44 shrink-0 rounded-2xl border border-white/15 object-cover shadow-2xl" />
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#22e58b]">Release · {album.genre}</p>
          <h1 className="text-3xl font-bold text-white sm:text-4xl">{album.title}</h1>
          <Link href={`/artist/${album.artist_id}`} className="inline-block text-base text-slate-200 hover:underline">{album.artist_name}</Link>
          <p className="text-xs text-slate-400">{album.release_date} · {tracks.length} track(s) · {formatDurationLong(album.total_duration)}</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button onClick={() => tracks[0] && playTrack(tracks[0].id, `ALBUM · ${album.title.toUpperCase()}`, tracks.map((t) => t.id))} className="flex items-center gap-2 rounded-full bg-[#22e58b] px-6 py-2.5 text-xs font-bold text-[#05110f]">
              <Play className="h-4 w-4 fill-current" /> Play Release
            </button>
            <button onClick={() => toggleSaveAlbum(album.id)} className={cn("glass-pill flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold", saved ? "text-[#4ade80]" : "text-white")}>
              <Heart className={cn("h-4 w-4", saved && "fill-current")} /> {saved ? "Saved" : "Save"}
            </button>
            <button onClick={() => { navigator.clipboard?.writeText(window.location.href).catch(() => {}); pushToast("Album link copied", "success"); }} className="glass-pill flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs text-white">
              <Share2 className="h-4 w-4" /> Share
            </button>
          </div>
        </div>
      </div>

      <div className="glass-card divide-y divide-white/5 overflow-hidden rounded-2xl">
        {tracks.map((t, idx) => (
          <div key={t.id} className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-white/[0.04]">
            <button onClick={() => playTrack(t.id, `ALBUM · ${album.title.toUpperCase()}`)} className="flex min-w-0 flex-1 items-center gap-4 text-left">
              <span className="w-5 text-xs text-slate-400">{idx + 1}</span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{t.title}</p>
                <p className="truncate text-[11px] text-slate-400">{t.attribution}</p>
              </div>
            </button>
            <span className="text-xs tabular-nums text-slate-400">{formatTime(t.duration)}</span>
            <a href={t.source_permalink} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-[#22e58b]" aria-label="View license source"><ExternalLink className="h-4 w-4" /></a>
          </div>
        ))}
      </div>
    </div>
  );
}
