"use client";

import React, { useEffect, useState } from "react";
import { Copy, LogOut, Play, Plus, Radio, Send, Users } from "lucide-react";
import { getTrackById } from "@/lib/catalog";
import { usePlayerStore } from "@/store/usePlayerStore";

export default function RoomsPage() {
  const [newRoomName, setNewRoomName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [message, setMessage] = useState("");

  const rooms = usePlayerStore((s) => s.rooms);
  const activeRoomId = usePlayerStore((s) => s.activeRoomId);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const createRoom = usePlayerStore((s) => s.createRoom);
  const joinRoomByCode = usePlayerStore((s) => s.joinRoomByCode);
  const leaveRoom = usePlayerStore((s) => s.leaveRoom);
  const syncRoomPlayback = usePlayerStore((s) => s.syncRoomPlayback);
  const sendRoomMessage = usePlayerStore((s) => s.sendRoomMessage);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const pushToast = usePlayerStore((s) => s.pushToast);

  const activeRoom = rooms.find((r) => r.id === activeRoomId) || null;

  // Cross-tab real-time sync via BroadcastChannel (+ Supabase Realtime ready hook)
  useEffect(() => {
    if (typeof window === "undefined" || !("BroadcastChannel" in window)) return;
    const ch = new BroadcastChannel("sonicwave-rooms-sync");
    ch.onmessage = (ev) => {
      const data = ev.data;
      if (data?.type === "SYNC" && data.roomId === activeRoomId) {
        syncRoomPlayback(data.roomId, data.trackId, data.isPlaying, data.positionSeconds);
        playTrack(data.trackId, "LISTENING ROOM");
      }
    };
    return () => ch.close();
  }, [activeRoomId, syncRoomPlayback, playTrack]);

  const handleBroadcastSync = () => {
    if (!activeRoom) return;
    syncRoomPlayback(activeRoom.id, currentTrackId, isPlaying, Math.floor(currentTime));
    if (typeof window !== "undefined" && "BroadcastChannel" in window) {
      const ch = new BroadcastChannel("sonicwave-rooms-sync");
      ch.postMessage({ type: "SYNC", roomId: activeRoom.id, trackId: currentTrackId, isPlaying, positionSeconds: Math.floor(currentTime) });
      ch.close();
    }
    pushToast("Room playback synchronized", "success");
  };

  return (
    <div className="mx-auto max-w-[1160px] space-y-8 pt-2">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#22e58b]">Real-Time Social Listening</p>
          <h1 className="mt-1 text-3xl font-bold text-white">Listening Rooms</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <form onSubmit={(e) => { e.preventDefault(); if (joinCode.trim()) { joinRoomByCode(joinCode); setJoinCode(""); } }} className="flex gap-2">
            <input value={joinCode} onChange={(e) => setJoinCode(e.target.value)} placeholder="Invite code..." className="glass-pill w-32 rounded-full px-3.5 py-2 text-xs text-white placeholder-slate-400 focus:outline-none" />
            <button type="submit" className="glass-pill rounded-full px-4 py-2 text-xs font-semibold text-white hover:border-[#22e58b]/40">Join</button>
          </form>
        </div>
      </div>

      {/* Create Room */}
      <form onSubmit={(e) => { e.preventDefault(); createRoom(newRoomName || "Night Wave Session"); setNewRoomName(""); }} className="glass-hero flex flex-col gap-3 rounded-2xl p-4 sm:flex-row">
        <input value={newRoomName} onChange={(e) => setNewRoomName(e.target.value)} placeholder="Start a new room (e.g. Late Night Coding Vibes)..." className="flex-1 rounded-xl border border-white/15 bg-black/30 px-4 py-2.5 text-sm text-white focus:border-[#22e58b] focus:outline-none" />
        <button type="submit" className="flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#22d3ee] to-[#22e58b] px-6 py-2.5 text-xs font-bold text-[#05110f]">
          <Plus className="h-4 w-4" /> Create Room
        </button>
      </form>

      {/* Active Room Panel */}
      {activeRoom && (
        <div className="glass-hero grid gap-6 rounded-3xl p-6 lg:grid-cols-[1.2fr_1fr]">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#22e58b]">
                  <Radio className="h-4 w-4 animate-pulse" /> LIVE ROOM · {activeRoom.invite_code}
                </div>
                <h2 className="mt-1 text-2xl font-bold text-white">{activeRoom.name}</h2>
                <p className="text-xs text-slate-400">Host: {activeRoom.host_name}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => { navigator.clipboard?.writeText(activeRoom.invite_code).catch(() => {}); pushToast(`Copied code ${activeRoom.invite_code}`, "success"); }}
                  className="glass-pill flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs text-white"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy Code
                </button>
                <button onClick={() => leaveRoom(activeRoom.id)} className="flex items-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-500/10 px-3.5 py-1.5 text-xs text-rose-200">
                  <LogOut className="h-3.5 w-3.5" /> Leave
                </button>
              </div>
            </div>

            {(() => {
              const t = getTrackById(activeRoom.track_id);
              return t ? (
                <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={t.cover_sm_url} alt={t.title} className="h-16 w-16 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-[#22e58b]">Synced Track</p>
                    <p className="truncate font-bold text-white">{t.title}</p>
                    <p className="truncate text-xs text-slate-400">{t.artist_name}</p>
                  </div>
                  <button onClick={handleBroadcastSync} className="rounded-full bg-[#22e58b] px-4 py-2 text-xs font-bold text-[#05110f]">Sync Now</button>
                </div>
              ) : null;
            })()}

            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-300"><Users className="h-4 w-4 text-[#22e58b]" /> Participants ({activeRoom.members.length})</p>
              <div className="flex flex-wrap gap-2">
                {activeRoom.members.map((m) => (
                  <span key={m} className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-xs text-white">{m}</span>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              {["🔥", "💜", "🎧", "✨", "👏"].map((emoji) => (
                <button key={emoji} onClick={() => sendRoomMessage(activeRoom.id, `Reacted ${emoji}`, emoji)} className="glass-pill rounded-full px-3 py-1.5 text-sm hover:scale-110 transition">
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          {/* Chat */}
          <div className="flex h-[340px] flex-col rounded-2xl border border-white/10 bg-black/25 p-4">
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-300">Room Chat</p>
            <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
              {activeRoom.messages.map((msg) => (
                <div key={msg.id} className="rounded-xl bg-white/[0.05] p-2.5 text-xs">
                  <span className="font-semibold text-[#4ade80]">{msg.sender}: </span>
                  <span className="text-slate-200">{msg.content}</span>
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => { e.preventDefault(); if (message.trim()) { sendRoomMessage(activeRoom.id, message); setMessage(""); } }}
              className="mt-3 flex gap-2"
            >
              <input value={message} onChange={(e) => setMessage(e.target.value)} maxLength={400} placeholder="Send a message..." className="flex-1 rounded-full border border-white/15 bg-black/40 px-4 py-2 text-xs text-white focus:border-[#22e58b] focus:outline-none" />
              <button type="submit" aria-label="Send" className="flex h-9 w-9 items-center justify-center rounded-full bg-[#22e58b] text-[#05110f]"><Send className="h-4 w-4" /></button>
            </form>
          </div>
        </div>
      )}

      {/* Room Directory */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">Public Rooms</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {rooms.map((r) => {
            const t = getTrackById(r.track_id);
            return (
              <div key={r.id} className="glass-card flex items-center gap-4 rounded-2xl p-4">
                {t && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={t.cover_sm_url} alt={t.title} className="h-16 w-16 rounded-xl object-cover" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-semibold text-[#22e58b]">CODE: {r.invite_code}</p>
                  <p className="truncate font-bold text-white">{r.name}</p>
                  <p className="text-xs text-slate-400">{r.members.length} listening · Host {r.host_name}</p>
                </div>
                <button
                  onClick={() => { joinRoomByCode(r.invite_code); if (t) playTrack(t.id, `ROOM · ${r.name.toUpperCase()}`); }}
                  className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#071015] hover:bg-[#22e58b]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" /> Join
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
