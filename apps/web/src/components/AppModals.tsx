"use client";

import React, { useState } from "react";
import { CheckCircle2, Sparkles, Wand2, X, ShieldCheck, Music2, Radio, BarChart3 } from "lucide-react";
import { ALL_ARTISTS, getTopGenres } from "@/lib/catalog";
import { generateSmartPlaylist } from "@/lib/recommendations";
import { MOODS, cn, formatDurationLong } from "@/lib/utils";
import { usePlayerStore } from "@/store/usePlayerStore";

export function ToastStack() {
  const toasts = usePlayerStore((s) => s.toasts);
  const dismiss = usePlayerStore((s) => s.dismissToast);
  if (!toasts.length) return null;
  return (
    <div className="fixed bottom-24 right-4 z-[100] flex flex-col gap-2 md:bottom-6">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            "flex items-center gap-2.5 rounded-2xl border px-4 py-2.5 text-xs font-medium text-white shadow-2xl backdrop-blur-2xl",
            t.type === "error" ? "border-rose-400/35 bg-rose-950/85" : t.type === "success" ? "border-[#22e58b]/35 bg-[#0a1e18]/90" : "border-white/15 bg-[#0c151c]/90"
          )}
        >
          <span className="h-2 w-2 rounded-full bg-[#22e58b]" />
          <span>{t.message}</span>
          <button onClick={() => dismiss(t.id)} className="ml-1 text-slate-400 hover:text-white"><X className="h-3.5 w-3.5" /></button>
        </div>
      ))}
    </div>
  );
}

export function SmartPlaylistModal() {
  const open = usePlayerStore((s) => s.smartPlaylistOpen);
  const setOpen = usePlayerStore((s) => s.setSmartPlaylistOpen);
  const createPlaylist = usePlayerStore((s) => s.createPlaylist);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const [prompt, setPrompt] = useState("Create a 30-minute calm instrumental playlist for deep studying");
  const [selectedMood, setSelectedMood] = useState("");
  const [preview, setPreview] = useState<ReturnType<typeof generateSmartPlaylist> | null>(null);
  if (!open) return null;

  const presets = ["35-minute energetic electronic workout mix", "45-minute calm instrumental study session", "25-minute relaxing acoustic evening chill", "30-minute upbeat pop road trip playlist"];
  const handleSave = () => {
    if (!preview) return;
    createPlaylist({ title: preview.title, description: preview.description, trackIds: preview.tracks.map((t) => t.id), visibility: "private", isSmart: true, prompt });
    if (preview.tracks[0]) playTrack(preview.tracks[0].id, "SMART PLAYLIST", preview.tracks.map((t) => t.id));
    setOpen(false); setPreview(null);
  };

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
      <div className="glass-hero max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5"><Wand2 className="h-5 w-5 text-[#22e58b]" /><h3 className="text-lg font-bold text-white">Smart Playlist Generator</h3></div>
          <button onClick={() => setOpen(false)} className="rounded-full p-1.5 text-slate-300 hover:bg-white/10"><X className="h-5 w-5" /></button>
        </div>
        <p className="mt-1 text-xs text-slate-400">Describe mood, activity, genre, or duration. Generated from verified catalog audio features.</p>
        <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={2} className="mt-4 w-full rounded-2xl border border-white/15 bg-black/30 p-3.5 text-sm text-white focus:border-[#22e58b]/60 focus:outline-none" />
        <div className="mt-3 flex flex-wrap gap-1.5">
          {presets.map((p) => <button key={p} onClick={() => setPrompt(p)} className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] text-slate-300 hover:border-[#22e58b]/40 hover:text-white">{p}</button>)}
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {MOODS.slice(0, 8).map((m) => (
            <button key={m.id} onClick={() => setSelectedMood(selectedMood === m.id ? "" : m.id)} className={cn("rounded-full border px-2.5 py-1 text-[11px] font-medium", selectedMood === m.id ? "border-[#22e58b]/50 bg-[#22e58b]/20 text-[#4ade80]" : "border-white/10 bg-white/[0.03] text-slate-400")}>{m.label}</button>
          ))}
        </div>
        <button onClick={() => setPreview(generateSmartPlaylist(prompt, undefined, selectedMood || undefined))} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#22d3ee] to-[#22e58b] py-2.5 text-sm font-bold text-[#05110f]">
          <Sparkles className="h-4 w-4" /> Generate Playlist
        </button>
        {preview && (
          <div className="mt-5 space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex items-center justify-between">
              <div><h4 className="font-bold text-white">{preview.title}</h4><p className="text-xs text-slate-400">{preview.tracks.length} tracks · {formatDurationLong(preview.totalDuration)}</p></div>
              <button onClick={handleSave} className="rounded-full bg-white px-4 py-1.5 text-xs font-bold text-[#071015] hover:bg-[#22e58b]">Save & Play</button>
            </div>
            <div className="max-h-48 space-y-1.5 overflow-y-auto">
              {preview.tracks.map((t) => (
                <div key={t.id} className="flex items-center gap-3 rounded-xl bg-white/[0.03] p-2 text-xs">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={t.cover_sm_url} alt={t.title} className="h-8 w-8 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1"><p className="truncate font-medium text-white">{t.title}</p><p className="truncate text-slate-400">{t.artist_name} · {t.genre}</p></div>
                  <span className="rounded-full bg-[#22e58b]/10 px-2 py-0.5 text-[10px] text-[#4ade80]">{t.mood}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function AuthModal() {
  const open = usePlayerStore((s) => s.authModalOpen);
  const setOpen = usePlayerStore((s) => s.setAuthModalOpen);
  const registerLocal = usePlayerStore((s) => s.registerLocal);
  const loginLocal = usePlayerStore((s) => s.loginLocal);
  const loginDemo = usePlayerStore((s) => s.loginDemo);
  const [tab, setTab] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  if (!open) return null;

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault(); setError("");
    const res = tab === "login" ? loginLocal(email, password) : registerLocal(name, email, password);
    if (!res.ok && res.error) setError(res.error);
  };

  return (
    <div className="fixed inset-0 z-[88] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="glass-hero w-full max-w-md rounded-3xl p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-white">{tab === "login" ? "Sign in to SonicWave" : "Create account"}</h3>
          <button onClick={() => setOpen(false)} className="rounded-full p-1.5 text-slate-300 hover:bg-white/10"><X className="h-5 w-5" /></button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1 text-xs font-semibold">
          <button onClick={() => setTab("login")} className={cn("rounded-full py-1.5", tab === "login" ? "bg-[#22e58b] text-[#05110f]" : "text-slate-300")}>Login</button>
          <button onClick={() => setTab("register")} className={cn("rounded-full py-1.5", tab === "register" ? "bg-[#22e58b] text-[#05110f]" : "text-slate-300")}>Register</button>
        </div>
        <form onSubmit={onSubmit} className="mt-4 space-y-3">
          {tab === "register" && <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Full name" className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2.5 text-sm text-white focus:border-[#22e58b] focus:outline-none" />}
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="Email address" className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2.5 text-sm text-white focus:border-[#22e58b] focus:outline-none" />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} placeholder="Password (min 6 chars)" className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2.5 text-sm text-white focus:border-[#22e58b] focus:outline-none" />
          {error && <p className="text-xs text-rose-300">{error}</p>}
          <button type="submit" className="w-full rounded-full bg-white py-2.5 text-sm font-bold text-[#071015] hover:bg-[#22e58b]">{tab === "login" ? "Sign In" : "Create Account"}</button>
        </form>
        <div className="my-4 border-t border-white/10 pt-4">
          <button onClick={loginDemo} className="w-full rounded-full border border-white/15 bg-white/[0.06] py-2 text-xs font-semibold text-slate-200 hover:bg-white/10">Continue as Demo Guest (Alex)</button>
          <p className="mt-2 text-center text-[10px] text-slate-400">OAuth providers stay hidden until configured with real credentials. Supabase Auth migrations included.</p>
        </div>
      </div>
    </div>
  );
}

export function OnboardingModal() {
  const open = usePlayerStore((s) => s.onboardingOpen);
  const user = usePlayerStore((s) => s.user);
  const setOpen = usePlayerStore((s) => s.setOnboardingOpen);
  const complete = usePlayerStore((s) => s.completeOnboarding);
  const [genres, setGenres] = useState<string[]>(user.favorite_genres.length ? user.favorite_genres : ["Electronic", "Ambient"]);
  const [moods, setMoods] = useState<string[]>(user.preferred_moods.length ? user.preferred_moods : ["Calm", "Energetic"]);
  const [artists, setArtists] = useState<string[]>(user.favorite_artists);
  if (!open) return null;
  const toggle = (arr: string[], val: string, setter: (n: string[]) => void) => setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);

  return (
    <div className="fixed inset-0 z-[88] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="glass-hero max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-3xl p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-white">Tune Your SonicWave Profile</h3>
          <button onClick={() => setOpen(false)} className="rounded-full p-1.5 text-slate-300 hover:bg-white/10"><X className="h-5 w-5" /></button>
        </div>
        <p className="mt-1 text-xs text-slate-400">Cold-start calibration: choose genres, moods, and artists to personalize your feed.</p>
        <div className="mt-5">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-300">Genres</p>
          <div className="flex flex-wrap gap-2">
            {getTopGenres(12).map((g) => (
              <button key={g.name} onClick={() => toggle(genres, g.name, setGenres)} className={cn("rounded-full border px-3 py-1.5 text-xs font-medium", genres.includes(g.name) ? "border-[#22e58b]/50 bg-[#22e58b]/20 text-[#4ade80]" : "border-white/10 bg-white/[0.04] text-slate-300")}>{g.name}</button>
            ))}
          </div>
        </div>
        <div className="mt-5">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-300">Moods</p>
          <div className="flex flex-wrap gap-2">
            {MOODS.map((m) => (
              <button key={m.id} onClick={() => toggle(moods, m.id, setMoods)} className={cn("rounded-full border px-3 py-1.5 text-xs font-medium", moods.includes(m.id) ? "border-[#2dd4bf]/50 bg-[#2dd4bf]/20 text-[#5eead4]" : "border-white/10 bg-white/[0.04] text-slate-300")}>{m.label}</button>
            ))}
          </div>
        </div>
        <div className="mt-5">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-300">Artists</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {ALL_ARTISTS.slice(0, 6).map((a) => (
              <button key={a.id} onClick={() => toggle(artists, a.id, setArtists)} className={cn("flex items-center gap-2 rounded-xl border p-2 text-left text-xs", artists.includes(a.id) ? "border-[#22e58b]/50 bg-[#22e58b]/15 text-white" : "border-white/10 bg-white/[0.03] text-slate-300")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={a.avatar_url} alt={a.name} className="h-7 w-7 rounded-full object-cover" /><span className="truncate">{a.name}</span>
              </button>
            ))}
          </div>
        </div>
        <button onClick={() => complete(genres, moods, artists)} className="mt-6 w-full rounded-full bg-gradient-to-r from-[#22d3ee] to-[#22e58b] py-2.5 text-sm font-bold text-[#05110f]">Save Preferences</button>
      </div>
    </div>
  );
}

export function UpgradeModal() {
  const open = usePlayerStore((s) => s.upgradeModalOpen);
  const setOpen = usePlayerStore((s) => s.setUpgradeModalOpen);
  const setSmartOpen = usePlayerStore((s) => s.setSmartPlaylistOpen);
  if (!open) return null;
  const features = [
    { icon: Music2, title: "148 Verified Full-Length Tracks", desc: "Legal Audius Open Streaming with zero 30-second previews." },
    { icon: Sparkles, title: "Hybrid ML Recommendations", desc: "Content-based + SVD collaborative ranking with MMR diversity." },
    { icon: Radio, title: "Live Listening Rooms", desc: "Invite friends with codes, sync playback, chat & react." },
    { icon: BarChart3, title: "Analytics & SonicWave Replay", desc: "Real listening time, mood breakdowns, streaks, and recap." },
    { icon: ShieldCheck, title: "Open Academic Edition", desc: "All features unlocked with zero subscriptions or paywalls." },
  ];
  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
      <div className="glass-hero w-full max-w-lg rounded-3xl p-6">
        <div className="flex items-center justify-between">
          <div><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#22e58b]">SonicWave Studio</p><h3 className="text-xl font-bold text-white">All Features Unlocked</h3></div>
          <button onClick={() => setOpen(false)} className="rounded-full p-1.5 text-slate-300 hover:bg-white/10"><X className="h-5 w-5" /></button>
        </div>
        <div className="mt-5 space-y-2.5">
          {features.map((f) => (
            <div key={f.title} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#22e58b]/15 text-[#22e58b]"><f.icon className="h-4 w-4" /></div>
              <div><p className="text-sm font-semibold text-white">{f.title}</p><p className="text-xs text-slate-400">{f.desc}</p></div>
            </div>
          ))}
        </div>
        <div className="mt-5 flex gap-3">
          <button onClick={() => { setOpen(false); setSmartOpen(true); }} className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#22d3ee] to-[#22e58b] py-2.5 text-xs font-bold text-[#05110f]"><CheckCircle2 className="h-4 w-4" /> Try Smart Playlist</button>
          <button onClick={() => setOpen(false)} className="rounded-full border border-white/15 bg-white/[0.05] px-5 py-2.5 text-xs font-semibold text-white">Close</button>
        </div>
      </div>
    </div>
  );
}
