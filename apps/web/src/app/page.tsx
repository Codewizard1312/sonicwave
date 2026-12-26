"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Play, Sparkles, Wand2 } from "lucide-react";
import { HeroPlayerCard } from "@/components/HeroPlayerCard";
import { TrackCard } from "@/components/TrackCard";
import { ALL_ALBUMS, ALL_ARTISTS, ALL_TRACKS, getTrackById } from "@/lib/catalog";
import { computeHybridRecommendations } from "@/lib/recommendations";
import { MOODS, cn, formatCompactNumber } from "@/lib/utils";
import { usePlayerStore } from "@/store/usePlayerStore";

export default function HomePage() {
  const [activeMood, setActiveMood] = useState<string>("All");
  const user = usePlayerStore((s) => s.user);
  const likedTrackIds = usePlayerStore((s) => s.likedTrackIds);
  const recentTrackIds = usePlayerStore((s) => s.recentTrackIds);
  const skippedTrackIds = usePlayerStore((s) => s.skippedTrackIds);
  const playlists = usePlayerStore((s) => s.playlists);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const setSmartPlaylistOpen = usePlayerStore((s) => s.setSmartPlaylistOpen);

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  }, []);

  const recommendations = useMemo(
    () =>
      computeHybridRecommendations({
        likedTrackIds,
        playedTrackIds: recentTrackIds,
        skippedTrackIds,
        favoriteGenres: user.favorite_genres,
        preferredMoods: activeMood === "All" ? user.preferred_moods : [activeMood],
        limit: 10,
      }),
    [likedTrackIds, recentTrackIds, skippedTrackIds, user.favorite_genres, user.preferred_moods, activeMood]
  );

  const recentTracks = useMemo(
    () => recentTrackIds.map((id) => getTrackById(id)).filter((t): t is NonNullable<typeof t> => Boolean(t)).slice(0, 10),
    [recentTrackIds]
  );

  const trendingTracks = useMemo(() => {
    const base = activeMood === "All" ? ALL_TRACKS : ALL_TRACKS.filter((t) => t.mood === activeMood);
    return base.slice(0, 12);
  }, [activeMood]);

  const newReleases = useMemo(
    () => [...ALL_ALBUMS].sort((a, b) => b.release_date.localeCompare(a.release_date)).slice(0, 8),
    []
  );

  return (
    <div className="space-y-14">
      {/* Above-the-Fold Iconic Glassmorphic Hero Player */}
      <div className="flex min-h-[calc(100vh-120px)] flex-col items-center justify-center py-2 md:py-4">
        <HeroPlayerCard />
      </div>

      {/* Personalized Discovery Section */}
      <section className="mx-auto max-w-[1220px] space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#22e58b]">
              {greeting}, {user.name}
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Your Music. Your Mood. Your World.
            </h2>
          </div>
          <button
            onClick={() => setSmartPlaylistOpen(true)}
            className="glass-pill flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-white transition hover:border-[#22e58b]/40 hover:text-[#4ade80]"
          >
            <Wand2 className="h-3.5 w-3.5 text-[#22e58b]" /> Generate Smart Playlist
          </button>
        </div>

        {/* Mood Discovery Quick Pills */}
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setActiveMood("All")}
            className={cn(
              "shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition",
              activeMood === "All"
                ? "border-[#22e58b]/50 bg-[#22e58b]/20 text-[#4ade80]"
                : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.09]"
            )}
          >
            All Moods
          </button>
          {MOODS.map((m) => (
            <button
              key={m.id}
              onClick={() => setActiveMood(m.id)}
              className={cn(
                "shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition",
                activeMood === m.id
                  ? "border-[#22e58b]/50 bg-[#22e58b]/20 text-[#4ade80]"
                  : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.09]"
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </section>

      {/* Hybrid ML Recommendations */}
      <section className="mx-auto max-w-[1220px] space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#22e58b]" />
            <h2 className="text-xl font-bold text-white">Made For You</h2>
            <span className="hidden rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] text-slate-400 sm:inline">
              Hybrid ML · MMR Diversity
            </span>
          </div>
          <Link href="/discover" className="flex items-center gap-1 text-xs font-semibold text-[#22e58b] hover:underline">
            Explore Engine <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
          {recommendations.map((rec) => (
            <TrackCard
              key={rec.track.id}
              track={rec.track}
              badge={rec.explanation}
              contextLabel="DISCOVER WEEKLY"
              queue={recommendations.map((r) => r.track.id)}
            />
          ))}
        </div>
      </section>

      {/* Recently Played */}
      <section className="mx-auto max-w-[1220px] space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">Recently Played</h2>
          <Link href="/library" className="text-xs font-semibold text-slate-300 hover:text-white">See Library →</Link>
        </div>
        <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
          {recentTracks.map((t) => (
            <TrackCard
              key={t.id}
              track={t}
              contextLabel="RECENTLY PLAYED"
              queue={recentTracks.map((x) => x.id)}
            />
          ))}
        </div>
      </section>

      {/* Curated Collections & Playlists */}
      <section className="mx-auto max-w-[1220px] space-y-4">
        <h2 className="text-xl font-bold text-white">Curated Mixes & Your Playlists</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {playlists.slice(0, 6).map((pl) => (
            <Link key={pl.id} href={`/playlist/${pl.id}`} className="glass-card group flex items-center gap-4 rounded-2xl p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pl.cover_url || ALL_TRACKS[0].cover_sm_url}
                alt={pl.title}
                className="h-20 w-20 shrink-0 rounded-xl object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-white">{pl.title}</p>
                <p className="mt-0.5 line-clamp-2 text-xs text-slate-400">{pl.description || `${pl.track_ids.length} tracks`}</p>
                <p className="mt-1.5 text-[11px] font-medium text-[#22e58b]">{pl.track_ids.length} tracks · {pl.visibility}</p>
              </div>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  if (pl.track_ids[0]) playTrack(pl.track_ids[0], `PLAYLIST · ${pl.title.toUpperCase()}`, pl.track_ids);
                }}
                aria-label={`Play ${pl.title}`}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#22e58b] text-[#05110f] opacity-0 transition group-hover:opacity-100"
              >
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              </button>
            </Link>
          ))}
        </div>
      </section>

      {/* Trending Tracks */}
      <section className="mx-auto max-w-[1220px] space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">
            {activeMood === "All" ? "Trending Now" : `${activeMood} Essentials`}
          </h2>
          <span className="text-xs text-slate-400">{ALL_TRACKS.length} verified playable tracks</span>
        </div>
        <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
          {trendingTracks.map((t) => (
            <TrackCard
              key={t.id}
              track={t}
              badge={`${formatCompactNumber(t.play_count)} plays`}
              contextLabel="TRENDING NOW"
              queue={trendingTracks.map((x) => x.id)}
            />
          ))}
        </div>
      </section>

      {/* Recommended Artists */}
      <section className="mx-auto max-w-[1220px] space-y-4">
        <h2 className="text-xl font-bold text-white">Recommended Artists</h2>
        <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
          {ALL_ARTISTS.slice(0, 10).map((artist) => (
            <Link key={artist.id} href={`/artist/${artist.id}`} className="glass-card flex w-[148px] shrink-0 flex-col items-center rounded-2xl p-4 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={artist.avatar_url} alt={artist.name} className="h-24 w-24 rounded-full border border-white/15 object-cover" />
              <div className="mt-3 flex max-w-full items-center gap-1">
                <p className="truncate text-sm font-semibold text-white">{artist.name}</p>
                {artist.is_verified && (
                  <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-[#22e58b] text-[#05110f]">
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[11px] text-slate-400">{artist.primary_genre}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* New Releases */}
      <section className="mx-auto max-w-[1220px] space-y-4">
        <h2 className="text-xl font-bold text-white">New Releases</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {newReleases.map((alb) => (
            <Link key={alb.id} href={`/album/${alb.id}`} className="glass-card rounded-2xl p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={alb.cover_sm_url} alt={alb.title} className="aspect-square w-full rounded-xl object-cover" />
              <p className="mt-2.5 truncate text-sm font-semibold text-white">{alb.title}</p>
              <p className="truncate text-xs text-slate-400">{alb.artist_name} · {alb.release_date.slice(0, 4)}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
