"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Copy, Play, Plus, Trash2, Wand2 } from "lucide-react";
import { ALL_ALBUMS, ALL_ARTISTS, ALL_TRACKS } from "@/lib/catalog";
import { usePlayerStore } from "@/store/usePlayerStore";

export default function LibraryPage() {
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [visibility, setVisibility] = useState<"public" | "private" | "collaborative">("private");

  const playlists = usePlayerStore((s) => s.playlists);
  const savedAlbumIds = usePlayerStore((s) => s.savedAlbumIds);
  const followedArtistIds = usePlayerStore((s) => s.followedArtistIds);
  const createPlaylist = usePlayerStore((s) => s.createPlaylist);
  const deletePlaylist = usePlayerStore((s) => s.deletePlaylist);
  const duplicatePlaylist = usePlayerStore((s) => s.duplicatePlaylist);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const setSmartPlaylistOpen = usePlayerStore((s) => s.setSmartPlaylistOpen);

  const savedAlbums = ALL_ALBUMS.filter((a) => savedAlbumIds.includes(a.id));
  const followedArtists = ALL_ARTISTS.filter((a) => followedArtistIds.includes(a.id));

  const onCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    createPlaylist({ title, description: desc, visibility });
    setTitle(""); setDesc(""); setCreating(false);
  };

  return (
    <div className="mx-auto max-w-[1160px] space-y-10 pt-2">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#22e58b]">Your Collection</p>
          <h1 className="mt-1 text-3xl font-bold text-white">Your Library</h1>
        </div>
        <div className="flex gap-2.5">
          <button onClick={() => setSmartPlaylistOpen(true)} className="glass-pill flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-white hover:border-[#22e58b]/40">
            <Wand2 className="h-3.5 w-3.5 text-[#22e58b]" /> Smart Mix
          </button>
          <button onClick={() => setCreating((v) => !v)} className="flex items-center gap-2 rounded-full bg-[#22e58b] px-4 py-2 text-xs font-bold text-[#05110f] hover:brightness-110">
            <Plus className="h-4 w-4" /> New Playlist
          </button>
        </div>
      </div>

      {creating && (
        <form onSubmit={onCreate} className="glass-hero space-y-3 rounded-2xl p-5">
          <h2 className="text-sm font-bold text-white">Create Playlist</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Playlist title" className="rounded-xl border border-white/15 bg-black/30 px-3.5 py-2 text-sm text-white focus:border-[#22e58b] focus:outline-none" />
            <select value={visibility} onChange={(e) => setVisibility(e.target.value as "public" | "private" | "collaborative")} className="rounded-xl border border-white/15 bg-[#0b141a] px-3.5 py-2 text-sm text-white">
              <option value="private">Private</option>
              <option value="public">Public</option>
              <option value="collaborative">Collaborative</option>
            </select>
          </div>
          <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Description (optional)" className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2 text-sm text-white focus:border-[#22e58b] focus:outline-none" />
          <div className="flex gap-2">
            <button type="submit" className="rounded-full bg-[#22e58b] px-5 py-2 text-xs font-bold text-[#05110f]">Create</button>
            <button type="button" onClick={() => setCreating(false)} className="rounded-full border border-white/15 px-4 py-2 text-xs text-slate-300">Cancel</button>
          </div>
        </form>
      )}

      {/* Playlists */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">Playlists ({playlists.length})</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {playlists.map((pl) => (
            <div key={pl.id} className="glass-card flex flex-col justify-between rounded-2xl p-4">
              <Link href={`/playlist/${pl.id}`} className="flex items-start gap-3.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={pl.cover_url || ALL_TRACKS[0].cover_sm_url} alt={pl.title} className="h-20 w-20 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-white">{pl.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-400">{pl.description || "Custom playlist"}</p>
                  <p className="mt-2 text-[11px] font-medium capitalize text-[#22e58b]">{pl.track_ids.length} tracks · {pl.visibility}</p>
                </div>
              </Link>
              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                <button
                  onClick={() => pl.track_ids[0] && playTrack(pl.track_ids[0], `PLAYLIST · ${pl.title.toUpperCase()}`, pl.track_ids)}
                  className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white hover:bg-[#22e58b] hover:text-[#05110f]"
                >
                  <Play className="h-3 w-3 fill-current" /> Play
                </button>
                <div className="flex gap-1.5">
                  <button onClick={() => duplicatePlaylist(pl.id)} aria-label="Duplicate" className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"><Copy className="h-3.5 w-3.5" /></button>
                  <button onClick={() => deletePlaylist(pl.id)} aria-label="Delete" className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-rose-400"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Followed Artists */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">Followed Artists ({followedArtists.length})</h2>
        <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
          {followedArtists.map((a) => (
            <Link key={a.id} href={`/artist/${a.id}`} className="glass-card flex w-36 shrink-0 flex-col items-center rounded-2xl p-3 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={a.avatar_url} alt={a.name} className="h-20 w-20 rounded-full object-cover" />
              <p className="mt-2 w-full truncate text-xs font-semibold text-white">{a.name}</p>
              <p className="text-[10px] text-slate-400">{a.primary_genre}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Saved Albums */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">Saved Albums ({savedAlbums.length})</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {savedAlbums.map((al) => (
            <Link key={al.id} href={`/album/${al.id}`} className="glass-card rounded-2xl p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={al.cover_sm_url} alt={al.title} className="aspect-square w-full rounded-xl object-cover" />
              <p className="mt-2 truncate text-sm font-semibold text-white">{al.title}</p>
              <p className="truncate text-xs text-slate-400">{al.artist_name}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
