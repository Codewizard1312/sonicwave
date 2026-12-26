"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Check, Clock, Heart, Mic, Play, Plus, Search as SearchIcon, Sparkles, X } from "lucide-react";
import { getTopGenres, searchCatalog } from "@/lib/catalog";
import { MOODS, cn, formatTime } from "@/lib/utils";
import { usePlayerStore } from "@/store/usePlayerStore";

const NATURAL_PROMPTS = [
  "calm music for studying",
  "energetic songs for gym",
  "instrumental music for focus",
  "relaxing music for sleeping",
  "upbeat songs for a road trip",
];

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("All");
  const [mood, setMood] = useState("All");
  const [listening, setListening] = useState(false);

  const recentSearches = usePlayerStore((s) => s.recentSearches);
  const addRecentSearch = usePlayerStore((s) => s.addRecentSearch);
  const clearRecentSearches = usePlayerStore((s) => s.clearRecentSearches);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const likedTrackIds = usePlayerStore((s) => s.likedTrackIds);
  const pushToast = usePlayerStore((s) => s.pushToast);

  const results = useMemo(() => searchCatalog(query, { genre, mood }), [query, genre, mood]);

  const startVoiceSearch = () => {
    const win = window as unknown as { SpeechRecognition?: new () => { lang: string; onresult: (e: { results: Array<Array<{ transcript: string }>> }) => void; onend: () => void; start: () => void }; webkitSpeechRecognition?: new () => { lang: string; onresult: (e: { results: Array<Array<{ transcript: string }>> }) => void; onend: () => void; start: () => void } };
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) {
      pushToast("Voice search not supported in this browser.", "info");
      return;
    }
    const rec = new SR();
    rec.lang = "en-US";
    setListening(true);
    rec.onresult = (ev) => {
      const text = ev.results?.[0]?.[0]?.transcript || "";
      setQuery(text);
      addRecentSearch(text);
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  return (
    <div className="mx-auto max-w-[1160px] space-y-8 pt-2">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#22e58b]">Semantic & Intent Search</p>
        <h1 className="mt-1 text-3xl font-bold text-white">Find Your Sound</h1>
      </div>

      {/* Search Input Bar */}
      <form
        onSubmit={(e) => { e.preventDefault(); addRecentSearch(query); }}
        className="glass-hero flex items-center gap-3 rounded-full px-5 py-3.5"
      >
        <SearchIcon className="h-5 w-5 shrink-0 text-[#22e58b]" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder='Try "calm music for studying" or search artist, genre, mood...'
          className="flex-1 bg-transparent text-sm text-white placeholder-slate-400 focus:outline-none sm:text-base"
        />
        {query && (
          <button type="button" onClick={() => setQuery("")} className="text-slate-400 hover:text-white" aria-label="Clear search">
            <X className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={startVoiceSearch}
          aria-label="Voice search"
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition",
            listening ? "border-[#22e58b] bg-[#22e58b]/25 text-[#22e58b]" : "border-white/15 bg-white/[0.06] text-slate-200 hover:text-white"
          )}
        >
          <Mic className="h-4 w-4" />
        </button>
      </form>

      {/* Natural Language Quick Prompts */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          <Sparkles className="h-3 w-3 text-[#22e58b]" /> Try:
        </span>
        {NATURAL_PROMPTS.map((p) => (
          <button key={p} onClick={() => { setQuery(p); addRecentSearch(p); }} className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-300 hover:border-[#22e58b]/40 hover:text-white">
            {p}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select value={genre} onChange={(e) => setGenre(e.target.value)} className="glass-pill rounded-full px-4 py-2 text-xs font-medium text-white focus:outline-none">
          <option value="All" className="bg-[#0b141a]">All Genres</option>
          {getTopGenres(15).map((g) => <option key={g.name} value={g.name} className="bg-[#0b141a]">{g.name} ({g.count})</option>)}
        </select>
        <select value={mood} onChange={(e) => setMood(e.target.value)} className="glass-pill rounded-full px-4 py-2 text-xs font-medium text-white focus:outline-none">
          <option value="All" className="bg-[#0b141a]">All Moods</option>
          {MOODS.map((m) => <option key={m.id} value={m.id} className="bg-[#0b141a]">{m.label}</option>)}
        </select>
        {(results.intent.intentMood || results.intent.intentGenre) && query && (
          <span className="flex items-center gap-1.5 rounded-full border border-[#22e58b]/30 bg-[#22e58b]/10 px-3 py-1.5 text-xs text-[#4ade80]">
            Detected intent: {results.intent.intentMood || ""} {results.intent.intentGenre || ""}
          </span>
        )}
      </div>

      {/* Recent Searches */}
      {!query && recentSearches.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-200"><Clock className="h-4 w-4 text-slate-400" /> Recent Searches</h2>
            <button onClick={clearRecentSearches} className="text-xs text-slate-400 hover:text-white">Clear</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {recentSearches.map((rs) => (
              <button key={rs} onClick={() => setQuery(rs)} className="glass-card rounded-full px-3.5 py-1.5 text-xs text-slate-200">{rs}</button>
            ))}
          </div>
        </div>
      )}

      {/* Matching Artists */}
      {results.artists.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-white">Artists</h2>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
            {results.artists.slice(0, 8).map((a) => (
              <Link key={a.id} href={`/artist/${a.id}`} className="glass-card flex shrink-0 items-center gap-3 rounded-2xl px-3.5 py-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={a.avatar_url} alt={a.name} className="h-11 w-11 rounded-full object-cover" />
                <div>
                  <p className="flex items-center gap-1 text-sm font-semibold text-white">
                    {a.name}
                    {a.is_verified && <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#22e58b] text-[#05110f]"><Check className="h-2.5 w-2.5 stroke-[3]" /></span>}
                  </p>
                  <p className="text-[11px] text-slate-400">{a.primary_genre}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Track Results */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Tracks ({results.tracks.length})</h2>
        </div>
        {results.tracks.length === 0 ? (
          <div className="glass-card rounded-2xl p-10 text-center text-sm text-slate-400">
            No tracks matched &ldquo;{query}&rdquo;. Try clearing filters or using a mood keyword.
          </div>
        ) : (
          <div className="glass-card divide-y divide-white/5 overflow-hidden rounded-2xl">
            {results.tracks.map((t) => {
              const liked = likedTrackIds.includes(t.id);
              return (
                <div key={t.id} className="flex items-center gap-3.5 px-4 py-3 transition hover:bg-white/[0.04]">
                  <button
                    onClick={() => playTrack(t.id, "SEARCH RESULTS", results.tracks.map((x) => x.id))}
                    className="group relative h-11 w-11 shrink-0 overflow-hidden rounded-xl"
                    aria-label={`Play ${t.title}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={t.cover_sm_url} alt={t.title} className="h-full w-full object-cover" />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition group-hover:opacity-100">
                      <Play className="ml-0.5 h-4 w-4 fill-white text-white" />
                    </span>
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">{t.title}</p>
                    <p className="truncate text-xs text-slate-400">{t.artist_name} · {t.genre}</p>
                  </div>
                  <span className="hidden rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] text-slate-300 sm:inline">{t.mood}</span>
                  <span className="hidden text-xs tabular-nums text-slate-400 sm:inline">{formatTime(t.duration)}</span>
                  <button onClick={() => toggleLike(t.id)} aria-label="Like" className="text-slate-400 hover:text-[#22e58b]">
                    <Heart className={cn("h-4 w-4", liked && "fill-[#22e58b] text-[#22e58b]")} />
                  </button>
                  <button onClick={() => addToQueue(t.id)} aria-label="Queue" className="text-slate-400 hover:text-[#2dd4bf]">
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
