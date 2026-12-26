import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { computeHybridRecommendations } from "@/lib/recommendations";

const RecSchema = z.object({
  liked_track_ids: z.array(z.string()).max(200).default([]),
  played_track_ids: z.array(z.string()).max(500).default([]),
  skipped_track_ids: z.array(z.string()).max(200).default([]),
  favorite_genres: z.array(z.string()).max(20).default([]),
  preferred_moods: z.array(z.string()).max(12).default([]),
  limit: z.number().int().min(1).max(40).default(12),
  content_weight: z.number().min(0).max(1).default(0.45),
  preference_weight: z.number().min(0).max(1).default(0.25),
  popularity_weight: z.number().min(0).max(1).default(0.15),
  diversity_penalty: z.number().min(0).max(0.5).default(0.18),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = RecSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request payload", issues: parsed.error.issues }, { status: 400 });
    }
    const p = parsed.data;
    const apiBase = process.env.SONICWAVE_API_URL;
    if (apiBase) {
      try {
        const res = await fetch(`${apiBase}/api/v1/recommendations`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(p),
          signal: AbortSignal.timeout(4000),
        });
        if (res.ok) return NextResponse.json(await res.json());
      } catch {
        // Graceful fallback to embedded hybrid ML engine
      }
    }
    const recommendations = computeHybridRecommendations({
      likedTrackIds: p.liked_track_ids,
      playedTrackIds: p.played_track_ids,
      skippedTrackIds: p.skipped_track_ids,
      favoriteGenres: p.favorite_genres,
      preferredMoods: p.preferred_moods,
      limit: p.limit,
      contentWeight: p.content_weight,
      preferenceWeight: p.preference_weight,
      popularityWeight: p.popularity_weight,
      diversityPenalty: p.diversity_penalty,
    });
    return NextResponse.json({
      model_version: "hybrid-v1-serverless",
      count: recommendations.length,
      recommendations,
    });
  } catch {
    return NextResponse.json({ error: "Malformed JSON request" }, { status: 400 });
  }
}
