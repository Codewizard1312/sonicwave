import React from "react";
import Link from "next/link";
import { ShieldCheck, Music2, Cpu, Lock } from "lucide-react";
import { catalog } from "@/lib/catalog";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-[960px] space-y-8 pt-2">
      <div className="glass-hero rounded-[28px] p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#22e58b]">About SonicWave</p>
        <h1 className="mt-2 text-3xl font-bold text-white sm:text-4xl">Your Music. Your Mood. Your World.</h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          SonicWave is a third-year B.Tech Computer Science &amp; Engineering major project showcasing full-stack software engineering,
          machine learning recommendation systems, normalized PostgreSQL database architecture with Row Level Security, real-time audio processing,
          and modern glassmorphic UI/UX.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="glass-card rounded-2xl p-6 space-y-2">
          <Music2 className="h-5 w-5 text-[#22e58b]" />
          <h2 className="font-bold text-white">Music Licensing &amp; Attribution</h2>
          <p className="text-xs leading-relaxed text-slate-300">
            All {catalog.total_tracks} verified tracks are streamed legally via the public Audius API v1 (open streaming terms).
            SonicWave does not scrape Spotify, YouTube, or copyrighted catalogs, does not bypass DRM, and does not cache external audio streams offline.
          </p>
        </div>
        <div className="glass-card rounded-2xl p-6 space-y-2">
          <Cpu className="h-5 w-5 text-[#2dd4bf]" />
          <h2 className="font-bold text-white">Recommendation Methodology</h2>
          <p className="text-xs leading-relaxed text-slate-300">
            Combines audio-feature cosine similarity, TF-IDF metadata vectors, TruncatedSVD collaborative filtering, K-Means clustering,
            and greedy MMR artist-diversity reranking. Offline evaluation explicitly discloses synthetic demo interaction usage.
          </p>
        </div>
        <div className="glass-card rounded-2xl p-6 space-y-2">
          <Lock className="h-5 w-5 text-violet-400" />
          <h2 className="font-bold text-white">Privacy Policy</h2>
          <p className="text-xs leading-relaxed text-slate-300">
            Listening history and preferences belong to you. Export your complete data in JSON or delete your account from the profile menu anytime.
            No private listening history is shared publicly without opt-in.
          </p>
        </div>
        <div className="glass-card rounded-2xl p-6 space-y-2">
          <ShieldCheck className="h-5 w-5 text-cyan-300" />
          <h2 className="font-bold text-white">Terms of Use</h2>
          <p className="text-xs leading-relaxed text-slate-300">
            Provided strictly for educational demonstration and legal personal streaming. Artist rights and track attribution remain with
            their respective creators on Audius.
          </p>
        </div>
      </div>

      <div className="text-center">
        <Link href="/" className="rounded-full bg-[#22e58b] px-6 py-2.5 text-xs font-bold text-[#05110f]">Return to Player</Link>
      </div>
    </div>
  );
}
