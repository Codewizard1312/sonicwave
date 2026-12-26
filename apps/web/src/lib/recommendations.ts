import { ALL_TRACKS, contentGraph, getTrackById, interpretNaturalQuery } from "@/lib/catalog";
import type { RecommendationItem, Track } from "@/types/music";

export interface RecParams {
  likedTrackIds: string[];
  playedTrackIds: string[];
  skippedTrackIds: string[];
  favoriteGenres: string[];
  preferredMoods: string[];
  limit?: number;
  contentWeight?: number;
  preferenceWeight?: number;
  popularityWeight?: number;
  diversityPenalty?: number;
}

/**
 * Hybrid Recommendation Ranker (Content-Based Nearest Neighbors + User Preference +
 * Popularity Prior + MMR Artist Diversity Reranking).
 * Mirrors apps/api/main.py for seamless zero-downtime server/client fallback.
 */
export function computeHybridRecommendations(params: RecParams): RecommendationItem[] {
  const {
    likedTrackIds,
    playedTrackIds,
    skippedTrackIds,
    favoriteGenres,
    preferredMoods,
    limit = 12,
    contentWeight = 0.45,
    preferenceWeight = 0.25,
    popularityWeight = 0.15,
    diversityPenalty = 0.18,
  } = params;

  const liked = new Set(likedTrackIds);
  const played = new Set(playedTrackIds);
  const skipped = new Set(skippedTrackIds);
  const favGenres = new Set(favoriteGenres.map((g) => g.toLowerCase()));
  const prefMoods = new Set(preferredMoods.map((m) => m.toLowerCase()));
  const seedIds = Array.from(new Set([...likedTrackIds, ...playedTrackIds])).slice(0, 20);
  const maxPop = Math.max(...ALL_TRACKS.map((t) => Math.log1p(t.play_count)), 1);

  const cbScores = new Map<string, number>();
  const cbSource = new Map<string, string>();

  for (const sid of seedIds) {
    const w = liked.has(sid) ? 1.4 : 0.85;
    const srcTrack = getTrackById(sid);
    for (const nb of contentGraph.neighbors[sid] ?? []) {
      const sc = nb.score * w;
      if (sc > (cbScores.get(nb.id) ?? 0)) {
        cbScores.set(nb.id, sc);
        if (srcTrack) cbSource.set(nb.id, srcTrack.title);
      }
    }
  }

  const maxCb = Math.max(...Array.from(cbScores.values()), 1);
  const isColdStart = seedIds.length === 0;

  const candidates = ALL_TRACKS.filter((t) => !skipped.has(t.id)).map((t) => {
    const cbNorm = (cbScores.get(t.id) ?? 0) / maxCb;
    const gMatch = favGenres.has(t.genre.toLowerCase()) ? 1 : 0;
    const mMatch = prefMoods.has(t.mood.toLowerCase()) ? 1 : 0;
    const prefScore = 0.6 * gMatch + 0.4 * mMatch;
    const popNorm = Math.log1p(t.play_count) / maxPop;
    const novelty = played.has(t.id) ? -0.14 : 0.08;
    const score =
      contentWeight * cbNorm +
      preferenceWeight * prefScore +
      popularityWeight * popNorm +
      novelty;

    let strategy: RecommendationItem["strategy"] = "popularity_discovery";
    let explanation = isColdStart ? "Trending pick to start your mix" : "Fresh discovery outside your bubble";
    const srcTitle = cbSource.get(t.id);
    if (srcTitle) {
      strategy = "content_hybrid";
      explanation = `Similar audio profile to ${srcTitle.slice(0, 26)}`;
    } else if (mMatch) {
      strategy = "mood_preference";
      explanation = `Matches your ${t.mood} mood`;
    } else if (gMatch) {
      strategy = "cold_start_genre";
      explanation = `Because you like ${t.genre}`;
    }

    return { track: t, score, strategy, explanation };
  });

  candidates.sort((a, b) => b.score - a.score);
  const pool = candidates.slice(0, 75);
  const picked: RecommendationItem[] = [];
  const artistCount = new Map<string, number>();

  while (picked.length < limit && pool.length > 0) {
    let bestIdx = 0;
    let bestAdj = -Infinity;
    for (let i = 0; i < pool.length; i++) {
      const c = pool[i];
      const adj = c.score - diversityPenalty * (artistCount.get(c.track.artist_id) ?? 0);
      if (adj > bestAdj) {
        bestAdj = adj;
        bestIdx = i;
      }
    }
    const [winner] = pool.splice(bestIdx, 1);
    artistCount.set(winner.track.artist_id, (artistCount.get(winner.track.artist_id) ?? 0) + 1);
    picked.push({
      ...winner,
      score: Math.round(Math.max(0.05, Math.min(0.99, bestAdj)) * 100) / 100,
    });
  }

  return picked;
}

export function generateSmartPlaylist(prompt: string, targetMinutes?: number, explicitMood?: string, explicitGenres?: string[]): {
  title: string;
  description: string;
  tracks: Track[];
  totalDuration: number;
  detectedMood: string;
} {
  const intent = interpretNaturalQuery(prompt);
  const durMatch = prompt.match(/(\d{1,3})\s*(?:min|minute|minutes|m\b)/i);
  const minutes = targetMinutes ?? (durMatch ? Math.min(180, Math.max(10, Number(durMatch[1]))) : 30);
  const targetSec = minutes * 60;
  const mood = explicitMood || intent.intentMood || "Relaxed";
  const genresLower = new Set((explicitGenres ?? []).map((g) => g.toLowerCase()));
  const pLow = prompt.toLowerCase();
  const isInstrumental = /\b(instrumental|study|focus|piano|ambient|no vocal)\b/i.test(prompt);

  const ranked = ALL_TRACKS.map((t) => {
    let s = 0;
    if (t.mood.toLowerCase() === mood.toLowerCase()) s += 2.2;
    if (genresLower.has(t.genre.toLowerCase()) || pLow.includes(t.genre.toLowerCase())) s += 2.0;
    if (intent.intentGenre && t.genre.toLowerCase() === intent.intentGenre.toLowerCase()) s += 1.4;
    if (t.tags.some((tg) => pLow.includes(tg.toLowerCase()))) s += 1.1;
    if (isInstrumental) s += t.features.instrumentalness * 1.4;
    if (["Workout", "Energetic", "Party"].includes(mood)) s += t.features.energy * 1.2;
    if (["Calm", "Sleep", "Focused"].includes(mood)) s += (1 - t.features.energy) * 1.2;
    s += (Math.log1p(t.play_count) / 12) * 0.4;
    return { t, s };
  }).sort((a, b) => b.s - a.s);

  const tracks: Track[] = [];
  let total = 0;
  for (const item of ranked) {
    if (total >= targetSec && tracks.length >= 5) break;
    tracks.push(item.t);
    total += item.t.duration;
    if (tracks.length >= 25) break;
  }

  return {
    title: `${mood} Session · ${Math.round(total / 60)} min`,
    description: `Curated from "${prompt}" using hybrid audio-feature & mood matching.`,
    tracks,
    totalDuration: total,
    detectedMood: mood,
  };
}
