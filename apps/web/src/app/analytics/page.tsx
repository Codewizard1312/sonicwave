"use client";

import React, { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, Clock, Download, Flame, Music2, Sparkles } from "lucide-react";
import { ALL_TRACKS, getTrackById } from "@/lib/catalog";
import { formatDurationLong } from "@/lib/utils";
import { usePlayerStore } from "@/store/usePlayerStore";

const COLORS = ["#22e58b", "#22d3ee", "#818cf8", "#a78bfa", "#34d399", "#f472b6"];

export default function AnalyticsPage() {
  const [range, setRange] = useState<"all" | "7d" | "30d">("all");
  const playbackEvents = usePlayerStore((s) => s.playbackEvents);
  const likedTrackIds = usePlayerStore((s) => s.likedTrackIds);
  const recentTrackIds = usePlayerStore((s) => s.recentTrackIds);
  const user = usePlayerStore((s) => s.user);
  const pushToast = usePlayerStore((s) => s.pushToast);

  const stats = useMemo(() => {
    const now = Date.now();
    const cutoff = range === "7d" ? now - 7 * 864e5 : range === "30d" ? now - 30 * 864e5 : 0;
    const filtered = playbackEvents.filter((e) => new Date(e.timestamp).getTime() >= cutoff);

    // Compute real stats strictly from actual playback events (plus liked library baseline labels)
    const plays = filtered.filter((e) => e.event_type === "play" || e.event_type === "complete");
    const completes = filtered.filter((e) => e.event_type === "complete").length;
    const skips = filtered.filter((e) => e.event_type === "skip").length;
    const totalSeconds = filtered.reduce((acc, e) => acc + e.listened_seconds, 0);

    const uniqueArtists = new Set(filtered.map((e) => e.artist_name));
    const genreMap: Record<string, number> = {};
    const moodMap: Record<string, number> = {};

    const sourceTracks = filtered.length
      ? filtered.map((e) => getTrackById(e.track_id)).filter((t): t is NonNullable<typeof t> => Boolean(t))
      : likedTrackIds.map((id) => getTrackById(id)).filter((t): t is NonNullable<typeof t> => Boolean(t));

    sourceTracks.forEach((t) => {
      genreMap[t.genre] = (genreMap[t.genre] || 0) + 1;
      moodMap[t.mood] = (moodMap[t.mood] || 0) + 1;
    });

    const genreData = Object.entries(genreMap).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 6);
    const moodData = Object.entries(moodMap).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 6);

    const denom = Math.max(1, completes + skips);
    const completionRate = filtered.length ? Math.round((completes / denom) * 100) : 0;

    return {
      isEventBacked: filtered.length > 0,
      playCount: plays.length,
      totalSeconds,
      uniqueArtists: uniqueArtists.size || new Set(sourceTracks.map((t) => t.artist_id)).size,
      completionRate,
      skips,
      genreData,
      moodData,
      topGenre: genreData[0]?.name || "Electronic",
      topMood: moodData[0]?.name || "Calm",
    };
  }, [playbackEvents, likedTrackIds, range]);

  const downloadReplay = () => {
    const payload = {
      title: "SonicWave Replay Summary",
      listener: user.name,
      generated_at: new Date().toISOString(),
      data_source: stats.isEventBacked ? "Recorded playback events" : "Liked songs library snapshot (play tracks to record live events)",
      ...stats,
      recent_tracks_count: recentTrackIds.length,
      catalog_size: ALL_TRACKS.length,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "sonicwave-replay.json"; a.click();
    URL.revokeObjectURL(url);
    pushToast("SonicWave Replay exported!", "success");
  };

  return (
    <div className="mx-auto max-w-[1160px] space-y-8 pt-2">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#22e58b]">Personal Insights</p>
          <h1 className="mt-1 text-3xl font-bold text-white">Listening Analytics & Replay</h1>
          <p className="mt-1 text-xs text-slate-400">
            {stats.isEventBacked
              ? "Calculated strictly from your real recorded playback events."
              : "Showing genre & mood breakdown from your Liked Songs until live playback events accumulate."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(["7d", "30d", "all"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold uppercase ${range === r ? "border-[#22e58b]/50 bg-[#22e58b]/20 text-[#4ade80]" : "border-white/10 bg-white/[0.04] text-slate-300"}`}
            >
              {r}
            </button>
          ))}
          <button onClick={downloadReplay} className="glass-pill flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-white">
            <Download className="h-3.5 w-3.5 text-[#22e58b]" /> Export Replay
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { icon: Clock, label: "Listening Time", value: formatDurationLong(stats.totalSeconds) },
          { icon: Activity, label: "Playback Events", value: String(stats.playCount) },
          { icon: Music2, label: "Unique Artists", value: String(stats.uniqueArtists) },
          { icon: Flame, label: "Completion Rate", value: `${stats.completionRate}%` },
        ].map((k) => (
          <div key={k.label} className="glass-card rounded-2xl p-5">
            <k.icon className="h-5 w-5 text-[#22e58b]" />
            <p className="mt-3 text-2xl font-bold text-white tabular-nums">{k.value}</p>
            <p className="text-xs text-slate-400">{k.label}</p>
          </div>
        ))}
      </div>

      {/* SonicWave Replay Highlight Banner */}
      <div className="glass-hero flex flex-col items-start justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center">
        <div>
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#22e58b]">
            <Sparkles className="h-4 w-4" /> SonicWave Replay
          </p>
          <h2 className="mt-1 text-2xl font-bold text-white">Your Signature Sound: {stats.topGenre} · {stats.topMood}</h2>
          <p className="mt-1 text-sm text-slate-300">{likedTrackIds.length} liked tracks powering your hybrid recommendations.</p>
        </div>
        <button onClick={downloadReplay} className="rounded-full bg-gradient-to-r from-[#22d3ee] to-[#22e58b] px-5 py-2.5 text-xs font-bold text-[#05110f]">
          Download Summary
        </button>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-card rounded-3xl p-6">
          <h3 className="mb-4 text-base font-bold text-white">Genre Distribution</h3>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={stats.genreData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={58} outerRadius={96} paddingAngle={3}>
                  {stats.genreData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: "#0b141a", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12, color: "#fff" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-3 text-xs text-slate-300">
            {stats.genreData.map((g, i) => (
              <span key={g.name} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />{g.name}</span>
            ))}
          </div>
        </div>

        <div className="glass-card rounded-3xl p-6">
          <h3 className="mb-4 text-base font-bold text-white">Mood Profile</h3>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.moodData}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "#0b141a", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12, color: "#fff" }} />
                <Bar dataKey="value" fill="#22d3ee" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
