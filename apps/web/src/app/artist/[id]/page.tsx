"use client";

import React from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Check, Heart, Play, Plus, Radio } from "lucide-react";
import { ALL_ARTISTS, getArtistById, getTracksByArtist } from "@/lib/catalog";
import { cn, formatCompactNumber, formatTime } from "@/lib/utils";
import { usePlayerStore } from "@/store/usePlayerStore";

export default function ArtistPage() {
  const params = useParams<{ id: string }>();
  const artist = getArtistById(params.id);
  const tracks = artist ? getTracksByArtist(artist.id) : [];
  const related = artist ? ALL_ARTISTS.filter((a) => a.id !== artist.id && a.primary_genre === artist.primary_genre).slice(0, 5) : [];

  const followedArtistIds = usePlayerStore((s) => s.followedArtistIds);
  const likedTrackIds = usePlayerStore((s) => s.likedTrackIds);
  const toggleFollowArtist = usePlayerStore((s) => s.toggleFollowArtist);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const addToQueue = usePlayerStore((s) => s.addToQueue);

  if (!artist) {
    return <div className="py-20 text-center text-slate-400">Artist not found. <Link href="/" className="text-[#22e58b] underline">Go Home</Link></div>;
  }

  const isFollowing = followedArtistIds.includes(artist.id);

  return (
    <div className="mx-auto max-w-[1100px] space-y-8 pt-2">
      <div className="glass-hero flex flex-col items-start gap-6 rounded-[28px] p-6 sm:flex-row sm:items-end sm:p-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={artist.avatar_url} alt={artist.name} className="h-36 w-36 shrink-0 rounded-full border-2 border-white/20 object-cover shadow-2xl" />
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#22e58b]">
            {artist.is_verified && <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#22e58b] text-[#05110f]"><Check className="h-3 w-3 stroke-[3]" /></span>}
            <span>{artist.is_verified ? "Verified Artist" : "Independent Artist"} · {artist.primary_genre}</span>
          </div>
          <h1 className="text-4xl font-bold text-white sm:text-5xl">{artist.name}</h1>
          <p className="text-xs text-slate-300">{formatCompactNumber(artist.follower_count)} followers · {tracks.length} playable tracks on SonicWave</p>
          {artist.bio && <p className="max-w-xl text-sm text-slate-300/85">{artist.bio}</p>}
          <div className="flex flex-wrap gap-3 pt-2">
            <button onClick={() => tracks[0] && playTrack(tracks[0].id, `ARTIST · ${artist.name.toUpperCase()}`, tracks.map((t) => t.id))} className="flex items-center gap-2 rounded-full bg-[#22e58b] px-6 py-2.5 text-xs font-bold text-[#05110f]">
              <Play className="h-4 w-4 fill-current" /> Play All
            </button>
            <button onClick={() => toggleFollowArtist(artist.id)} className={cn("rounded-full border px-5 py-2.5 text-xs font-semibold transition", isFollowing ? "border-[#22e58b]/40 bg-[#22e58b]/15 text-[#4ade80]" : "glass-pill text-white")}>
              {isFollowing ? "Following" : "Follow"}
            </button>
            <button onClick={() => tracks[0] && playTrack(tracks[0].id, `RADIO · ${artist.name.toUpperCase()}`)} className="glass-pill flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold text-white">
              <Radio className="h-3.5 w-3.5 text-[#2dd4bf]" /> Artist Radio
            </button>
          </div>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-white">Popular Tracks</h2>
        <div className="glass-card divide-y divide-white/5 overflow-hidden rounded-2xl">
          {tracks.map((t, i) => (
            <div key={t.id} className="flex items-center gap-3.5 px-4 py-3 hover:bg-white/[0.04]">
              <span className="w-6 text-center text-xs text-slate-400">{i + 1}</span>
              <button onClick={() => playTrack(t.id, `ARTIST · ${artist.name.toUpperCase()}`, tracks.map((x) => x.id))} className="h-11 w-11 overflow-hidden rounded-xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.cover_sm_url} alt={t.title} className="h-full w-full object-cover" />
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">{t.title}</p>
                <p className="text-xs text-slate-400">{t.mood} · {formatCompactNumber(t.play_count)} plays</p>
              </div>
              <span className="text-xs tabular-nums text-slate-400">{formatTime(t.duration)}</span>
              <button onClick={() => toggleLike(t.id)} className="text-slate-400 hover:text-[#22e58b]"><Heart className={cn("h-4 w-4", likedTrackIds.includes(t.id) && "fill-[#22e58b] text-[#22e58b]")} /></button>
              <button onClick={() => addToQueue(t.id)} className="text-slate-400 hover:text-[#2dd4bf]"><Plus className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      </section>

      {related.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-white">Related Artists</h2>
          <div className="flex flex-wrap gap-4">
            {related.map((a) => (
              <Link key={a.id} href={`/artist/${a.id}`} className="glass-card flex w-36 flex-col items-center rounded-2xl p-3 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={a.avatar_url} alt={a.name} className="h-20 w-20 rounded-full object-cover" />
                <p className="mt-2 w-full truncate text-xs font-semibold text-white">{a.name}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
