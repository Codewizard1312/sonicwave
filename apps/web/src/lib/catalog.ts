import rawCatalog from "@/data/catalog.json";
import rawMetrics from "@/data/ml_metrics.json";
import rawNeighbors from "@/data/content_neighbors.json";
import type { Album, Artist, CatalogData, MLMetricsReport, Track } from "@/types/music";

export const catalog = rawCatalog as unknown as CatalogData;
export const mlMetrics = rawMetrics as unknown as MLMetricsReport;
export const contentGraph = rawNeighbors as unknown as {
  neighbors: Record<string, Array<{ id: string; score: number }>>;
  clusters: Record<string, number>;
};

export const ALL_TRACKS: Track[] = catalog.tracks;
export const ALL_ARTISTS: Artist[] = catalog.artists;
export const ALL_ALBUMS: Album[] = catalog.albums;

const TRACK_MAP = new Map<string, Track>(ALL_TRACKS.map((t) => [t.id, t]));
const ARTIST_MAP = new Map<string, Artist>(ALL_ARTISTS.map((a) => [a.id, a]));
const ALBUM_MAP = new Map<string, Album>(ALL_ALBUMS.map((a) => [a.id, a]));

export function getTrackById(id: string | null | undefined): Track | undefined {
  if (!id) return undefined;
  return TRACK_MAP.get(id);
}

export function getArtistById(id: string): Artist | undefined {
  return ARTIST_MAP.get(id);
}

export function getAlbumById(id: string): Album | undefined {
  return ALBUM_MAP.get(id);
}

export function getTracksByArtist(artistId: string): Track[] {
  return ALL_TRACKS.filter((t) => t.artist_id === artistId);
}

export function getTracksByAlbum(albumId: string): Track[] {
  return ALL_TRACKS.filter((t) => t.album_id === albumId);
}

export function getDefaultHeroTrack(): Track {
  // Prefer a sleek atmospheric vocal/ambient/pop track with clean cover art for hero stage
  const preferred = ["trk_1qzmPE", "trk_LRR1R", "trk_ENXv2gR", "trk_bdMdJ", "trk_XPyZj"];
  for (const id of preferred) {
    const found = TRACK_MAP.get(id);
    if (found) return found;
  }
  return ALL_TRACKS[0];
}

export function getTopGenres(limit = 10): Array<{ name: string; count: number }> {
  return Object.entries(catalog.genres)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export function getSimilarTracks(trackId: string, limit = 8): Track[] {
  const nbs = contentGraph.neighbors[trackId] ?? [];
  return nbs
    .map((n) => TRACK_MAP.get(n.id))
    .filter((t): t is Track => Boolean(t))
    .slice(0, limit);
}

export interface SearchOptions {
  genre?: string;
  mood?: string;
  minEnergy?: number;
  maxDuration?: number;
}

const NATURAL_INTENT_MAP: Array<{ pattern: RegExp; mood?: string; genre?: string; tags?: string[] }> = [
  { pattern: /\b(gym|workout|run|hiit|lift|pump|cardio)\b/i, mood: "Energetic", tags: ["workout", "bass", "electronic"] },
  { pattern: /\b(study|studying|focus|deep work|coding|reading)\b/i, mood: "Focused", tags: ["instrumental", "lofi", "piano"] },
  { pattern: /\b(sleep|sleeping|bedtime|night|lullaby|insomnia)\b/i, mood: "Sleep", genre: "Ambient" },
  { pattern: /\b(relax|relaxing|chill|unwind|calm|peaceful)\b/i, mood: "Calm", tags: ["ambient", "chill", "soft"] },
  { pattern: /\b(road trip|drive|driving|travel|highway)\b/i, mood: "Energetic", genre: "Pop" },
  { pattern: /\b(party|club|dance|rave|dj)\b/i, mood: "Party", genre: "Electronic" },
  { pattern: /\b(romantic|love|date|slow)\b/i, mood: "Romantic", genre: "Acoustic" },
  { pattern: /\b(sad|heartbreak|rainy|melancholy)\b/i, mood: "Sad" },
  { pattern: /\b(happy|upbeat|sunny|good mood|cheerful)\b/i, mood: "Happy", genre: "Pop" },
  { pattern: /\b(instrumental|piano|no vocal)\b/i, mood: "Focused", genre: "Classical" },
];

function trigramMatch(query: string, target: string): number {
  const q = query.toLowerCase().trim();
  const t = target.toLowerCase();
  if (!q) return 0;
  if (t.includes(q)) return q.length === t.length ? 3 : 2;
  if (q.length < 3) return 0;
  let hits = 0;
  for (let i = 0; i <= q.length - 3; i++) {
    if (t.includes(q.slice(i, i + 3))) hits++;
  }
  return hits / Math.max(1, q.length - 2);
}

export function interpretNaturalQuery(rawQuery: string): {
  intentMood?: string;
  intentGenre?: string;
  keywords: string[];
} {
  const matched = NATURAL_INTENT_MAP.find((m) => m.pattern.test(rawQuery));
  const keywords = rawQuery
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !["for", "the", "and", "with", "songs", "music", "tracks", "playlist"].includes(w));
  return {
    intentMood: matched?.mood,
    intentGenre: matched?.genre,
    keywords,
  };
}

export function searchCatalog(query: string, options: SearchOptions = {}) {
  const q = query.trim();
  const intent = interpretNaturalQuery(q);

  const scoredTracks = ALL_TRACKS.map((t) => {
    if (options.genre && options.genre !== "All" && t.genre.toLowerCase() !== options.genre.toLowerCase()) {
      return { track: t, score: -1 };
    }
    if (options.mood && options.mood !== "All" && t.mood.toLowerCase() !== options.mood.toLowerCase()) {
      return { track: t, score: -1 };
    }
    if (options.minEnergy && t.features.energy < options.minEnergy) {
      return { track: t, score: -1 };
    }
    if (options.maxDuration && t.duration > options.maxDuration) {
      return { track: t, score: -1 };
    }

    if (!q) {
      return { track: t, score: Math.log1p(t.play_count) };
    }

    let score = 0;
    score += trigramMatch(q, t.title) * 4.0;
    score += trigramMatch(q, t.artist_name) * 3.0;
    score += trigramMatch(q, t.genre) * 2.2;
    score += trigramMatch(q, t.mood) * 2.0;
    score += t.tags.reduce((acc, tag) => acc + trigramMatch(q, tag) * 0.8, 0);

    for (const kw of intent.keywords) {
      if (t.title.toLowerCase().includes(kw)) score += 1.8;
      if (t.genre.toLowerCase().includes(kw)) score += 1.5;
      if (t.mood.toLowerCase().includes(kw)) score += 1.5;
      if (t.tags.some((tg) => tg.toLowerCase().includes(kw))) score += 1.2;
    }

    if (intent.intentMood && t.mood.toLowerCase() === intent.intentMood.toLowerCase()) score += 2.6;
    if (intent.intentGenre && t.genre.toLowerCase() === intent.intentGenre.toLowerCase()) score += 2.0;
    if (score > 0.4) score += Math.log1p(t.play_count) * 0.08;
    return { track: t, score };
  })
    .filter((x) => x.score > 0.45)
    .sort((a, b) => b.score - a.score)
    .slice(0, 40)
    .map((x) => x.track);

  const artists = !q
    ? ALL_ARTISTS.slice(0, 10)
    : ALL_ARTISTS.filter(
        (a) =>
          a.name.toLowerCase().includes(q.toLowerCase()) ||
          a.primary_genre.toLowerCase().includes(q.toLowerCase())
      ).slice(0, 10);

  const albums = !q
    ? ALL_ALBUMS.slice(0, 10)
    : ALL_ALBUMS.filter(
        (a) =>
          a.title.toLowerCase().includes(q.toLowerCase()) ||
          a.artist_name.toLowerCase().includes(q.toLowerCase())
      ).slice(0, 10);

  return { tracks: scoredTracks, artists, albums, intent };
}
