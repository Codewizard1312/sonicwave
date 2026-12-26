"use client";

import React, { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Cpu, SlidersHorizontal, Sparkles } from "lucide-react";
import { TrackCard } from "@/components/TrackCard";
import { mlMetrics } from "@/lib/catalog";
import { computeHybridRecommendations } from "@/lib/recommendations";
import { usePlayerStore } from "@/store/usePlayerStore";

export default function DiscoverPage() {
  const [contentWeight, setContentWeight] = useState(0.45);
  const [preferenceWeight, setPreferenceWeight] = useState(0.25);
  const [popularityWeight, setPopularityWeight] = useState(0.15);
  const [diversityPenalty, setDiversityPenalty] = useState(0.18);

  const user = usePlayerStore((s) => s.user);
  const likedTrackIds = usePlayerStore((s) => s.likedTrackIds);
  const recentTrackIds = usePlayerStore((s) => s.recentTrackIds);
  const skippedTrackIds = usePlayerStore((s) => s.skippedTrackIds);

  const recs = useMemo(
    () =>
      computeHybridRecommendations({
        likedTrackIds,
        playedTrackIds: recentTrackIds,
        skippedTrackIds,
        favoriteGenres: user.favorite_genres,
        preferredMoods: user.preferred_moods,
        limit: 12,
        contentWeight,
        preferenceWeight,
        popularityWeight,
        diversityPenalty,
      }),
    [likedTrackIds, recentTrackIds, skippedTrackIds, user.favorite_genres, user.preferred_moods, contentWeight, preferenceWeight, popularityWeight, diversityPenalty]
  );

  const chartData = mlMetrics.models.map((m) => ({
    name: m.model.split(" ")[0],
    "P@10": Number((m.precision_at_k * 100).toFixed(1)),
    "NDCG@10": Number((m.ndcg_at_k * 100).toFixed(1)),
    Coverage: Number((m.catalog_coverage * 100).toFixed(0)),
  }));

  return (
    <div className="mx-auto max-w-[1200px] space-y-10 pt-2">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#22e58b]">Hybrid ML Recommendation Engine</p>
        <h1 className="mt-1 text-3xl font-bold text-white">Discover & Model Lab</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300/85">
          Tune the real-time hybrid ranking weights combining audio-feature cosine similarity, TF-IDF metadata, user preferences, popularity priors, and MMR artist diversity.
        </p>
      </div>

      {/* Live Weight Controls */}
      <div className="glass-hero grid gap-5 rounded-3xl p-6 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Content Similarity", val: contentWeight, set: setContentWeight, max: 1 },
          { label: "Mood & Genre Prefs", val: preferenceWeight, set: setPreferenceWeight, max: 1 },
          { label: "Popularity Prior", val: popularityWeight, set: setPopularityWeight, max: 1 },
          { label: "Artist Diversity Penalty", val: diversityPenalty, set: setDiversityPenalty, max: 0.45 },
        ].map((ctrl) => (
          <label key={ctrl.label} className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-slate-200">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#22e58b]" /> {ctrl.label}
              </span>
              <span className="tabular-nums text-[#4ade80]">{ctrl.val.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={ctrl.max}
              step={0.05}
              value={ctrl.val}
              onChange={(e) => ctrl.set(Number(e.target.value))}
              className="w-full accent-[#22e58b]"
            />
          </label>
        ))}
      </div>

      {/* Ranked Results */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-xl font-bold text-white">
          <Sparkles className="h-5 w-5 text-[#22e58b]" /> Live Ranked Recommendations ({recs.length})
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {recs.map((rec) => (
            <TrackCard
              key={rec.track.id}
              track={rec.track}
              badge={`${Math.round(rec.score * 100)}% · ${rec.explanation}`}
              contextLabel="HYBRID ML ENGINE"
              queue={recs.map((r) => r.track.id)}
              fullWidth
            />
          ))}
        </div>
      </section>

      {/* Reproducible Offline Evaluation Benchmarks */}
      <section className="glass-card space-y-5 rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <Cpu className="h-5 w-5 text-[#2dd4bf]" /> Offline Evaluation Results (K = 10)
            </h2>
            <p className="mt-1 text-xs text-slate-400">{mlMetrics.data_disclosure}</p>
          </div>
          <span className="rounded-full border border-[#22e58b]/30 bg-[#22e58b]/10 px-3 py-1 text-[11px] font-medium text-[#4ade80]">
            {mlMetrics.catalog_size} tracks · {mlMetrics.n_clusters} K-Means clusters
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="py-2 pr-4 font-semibold">Model</th>
                <th className="py-2 pr-4">Precision@10</th>
                <th className="py-2 pr-4">Recall@10</th>
                <th className="py-2 pr-4">NDCG@10</th>
                <th className="py-2 pr-4">MAP@10</th>
                <th className="py-2 pr-4">Coverage</th>
                <th className="py-2">Diversity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-200 tabular-nums">
              {mlMetrics.models.map((m) => (
                <tr key={m.model}>
                  <td className="py-2.5 pr-4 font-semibold text-white">{m.model}</td>
                  <td className="py-2.5 pr-4">{m.precision_at_k.toFixed(4)}</td>
                  <td className="py-2.5 pr-4">{m.recall_at_k.toFixed(4)}</td>
                  <td className="py-2.5 pr-4 text-[#4ade80]">{m.ndcg_at_k.toFixed(4)}</td>
                  <td className="py-2.5 pr-4">{m.map_at_k.toFixed(4)}</td>
                  <td className="py-2.5 pr-4">{(m.catalog_coverage * 100).toFixed(1)}%</td>
                  <td className="py-2.5">{m.intra_list_diversity.toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
              <YAxis stroke="#94a3b8" fontSize={11} />
              <Tooltip contentStyle={{ background: "#0b141a", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12, color: "#fff" }} />
              <Bar dataKey="P@10" fill="#22e58b" radius={[6, 6, 0, 0]} />
              <Bar dataKey="NDCG@10" fill="#22d3ee" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
