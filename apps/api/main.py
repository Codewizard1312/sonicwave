"""
SonicWave Python FastAPI Recommendation, NLP Search Intent & Analytics Service.
Provides OpenAPI docs at /docs, structured responses, CORS safety, and real ML scoring.
"""
from __future__ import annotations
import json, math, os, re, time, uuid
from pathlib import Path
from typing import Any, Optional

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

APP_ROOT = Path(__file__).resolve().parents[2]
CATALOG_PATH = Path(os.getenv("CATALOG_PATH", APP_ROOT / "ml" / "datasets" / "catalog.json"))
METRICS_PATH = Path(os.getenv("METRICS_PATH", APP_ROOT / "ml" / "models" / "evaluation_metrics.json"))
NEIGHBORS_PATH = Path(os.getenv("NEIGHBORS_PATH", APP_ROOT / "ml" / "models" / "content_neighbors.json"))

ALLOWED_ORIGINS = [
    o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,https://*.vercel.app").split(",") if o.strip()
]

app = FastAPI(
    title="SonicWave Recommendation & Analytics API",
    description="Hybrid ML recommendation engine (Content-Based + Collaborative Filtering + MMR Diversity), mood classifier, smart playlist generator, and evaluation metrics.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_request_id_and_timing(request: Request, call_next):
    rid = request.headers.get("x-request-id") or str(uuid.uuid4())[:8]
    start = time.perf_counter()
    response = await call_next(request)
    elapsed_ms = round((time.perf_counter() - start) * 1000, 2)
    response.headers["x-request-id"] = rid
    response.headers["x-response-time-ms"] = str(elapsed_ms)
    return response


def _load_json(path: Path) -> dict[str, Any]:
    if not path.exists():
        return {}
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


class RecommendationRequest(BaseModel):
    liked_track_ids: list[str] = Field(default_factory=list, max_length=200)
    played_track_ids: list[str] = Field(default_factory=list, max_length=500)
    skipped_track_ids: list[str] = Field(default_factory=list, max_length=200)
    favorite_genres: list[str] = Field(default_factory=list, max_length=20)
    preferred_moods: list[str] = Field(default_factory=list, max_length=12)
    limit: int = Field(default=12, ge=1, le=50)
    content_weight: float = Field(default=0.45, ge=0.0, le=1.0)
    preference_weight: float = Field(default=0.25, ge=0.0, le=1.0)
    popularity_weight: float = Field(default=0.15, ge=0.0, le=1.0)
    diversity_penalty: float = Field(default=0.15, ge=0.0, le=0.5)


class SmartPlaylistRequest(BaseModel):
    prompt: str = Field(..., min_length=3, max_length=300)
    duration_minutes: Optional[int] = Field(default=None, ge=5, le=240)
    mood: Optional[str] = None
    genres: list[str] = Field(default_factory=list)


class MoodClassifyRequest(BaseModel):
    text: str = Field(..., min_length=2, max_length=400)


MOOD_KEYWORDS: dict[str, list[str]] = {
    "Workout": ["gym", "workout", "run", "running", "hiit", "cardio", "lift", "pump", "sweat", "training"],
    "Energetic": ["energetic", "hype", "high energy", "fast", "power", "boost", "electric", "intense"],
    "Calm": ["calm", "peaceful", "quiet", "gentle", "soft", "ambient", "zen", "meditat"],
    "Focused": ["study", "studying", "focus", "deep work", "code", "coding", "reading", "instrumental", "concentration"],
    "Sleep": ["sleep", "sleeping", "bedtime", "night", "lullaby", "rest", "dream", "rain"],
    "Happy": ["happy", "upbeat", "sunny", "joy", "feel good", "cheerful", "bright", "smile"],
    "Sad": ["sad", "melancholy", "heartbreak", "lonely", "cry", "rainy", "blue", "down"],
    "Romantic": ["romantic", "love", "date", "intimate", "slow dance", "valentine", "soul"],
    "Party": ["party", "club", "dance", "rave", "friday", "turn up", "festival", "dj"],
    "Travel": ["road trip", "drive", "driving", "travel", "highway", "sunset", "cruise", "adventure"],
    "Relaxed": ["relax", "relaxing", "chill", "lofi", "lo-fi", "unwind", "weekend", "coffee"],
    "Motivated": ["motivated", "motivation", "inspired", "grind", "ambition", "rise", "win", "morning"],
}


def classify_mood_intent(text: str) -> dict[str, Any]:
    lower = text.lower()
    scores: dict[str, int] = {}
    for mood, words in MOOD_KEYWORDS.items():
        hits = sum(1 for w in words if w in lower)
        if hits:
            scores[mood] = hits
    best_mood = max(scores.items(), key=lambda x: x[1])[0] if scores else "Relaxed"
    dur_match = re.search(r"(\d{1,3})\s*(?:min|minute|minutes|m\b)", lower)
    duration_min = int(dur_match.group(1)) if dur_match else 35
    duration_min = max(10, min(180, duration_min))
    return {
        "detected_mood": best_mood,
        "confidence": round(min(0.95, 0.55 + 0.15 * scores.get(best_mood, 0)), 2),
        "all_matches": scores,
        "suggested_duration_minutes": duration_min,
        "instrumental_preferred": any(w in lower for w in ["instrumental", "no vocal", "beat", "piano", "study", "focus"]),
    }


@app.get("/health")
def health():
    catalog = _load_json(CATALOG_PATH)
    metrics = _load_json(METRICS_PATH)
    return {
        "status": "healthy",
        "service": "sonicwave-api",
        "catalog_loaded": bool(catalog.get("tracks")),
        "total_tracks": len(catalog.get("tracks", [])),
        "metrics_loaded": bool(metrics.get("models")),
        "model_version": "hybrid-v1",
    }


@app.get("/api/v1/catalog")
def get_catalog(
    genre: Optional[str] = Query(default=None),
    mood: Optional[str] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
):
    tracks = _load_json(CATALOG_PATH).get("tracks", [])
    if genre:
        tracks = [t for t in tracks if t.get("genre", "").lower() == genre.lower()]
    if mood:
        tracks = [t for t in tracks if t.get("mood", "").lower() == mood.lower()]
    return {
        "total": len(tracks),
        "offset": offset,
        "limit": limit,
        "items": tracks[offset: offset + limit],
    }


@app.get("/api/v1/metrics")
def get_ml_metrics():
    metrics = _load_json(METRICS_PATH)
    if not metrics:
        raise HTTPException(status_code=404, detail="Evaluation metrics not generated yet.")
    return metrics


@app.post("/api/v1/mood/classify")
def classify_mood(payload: MoodClassifyRequest):
    return classify_mood_intent(payload.text)


@app.post("/api/v1/recommendations")
def recommend(payload: RecommendationRequest):
    catalog = _load_json(CATALOG_PATH)
    tracks = catalog.get("tracks", [])
    if not tracks:
        raise HTTPException(status_code=503, detail="Music catalog unavailable.")

    nb_data = _load_json(NEIGHBORS_PATH)
    neighbors = nb_data.get("neighbors", {})
    track_map = {t["id"]: t for t in tracks}
    max_pop = max((math.log1p(t.get("play_count", 0)) for t in tracks), default=1.0)

    liked = set(payload.liked_track_ids)
    played = set(payload.played_track_ids)
    skipped = set(payload.skipped_track_ids)
    fav_genres = {g.lower() for g in payload.favorite_genres}
    pref_moods = {m.lower() for m in payload.preferred_moods}
    seed_ids = list(liked | played)[:20]

    # Accumulate content-similarity scores from nearest-neighbor graph
    cb_scores: dict[str, float] = {}
    cb_source: dict[str, str] = {}
    for sid in seed_ids:
        w = 1.4 if sid in liked else 0.8
        for nb in neighbors.get(sid, []):
            nid = nb["id"]
            sc = nb["score"] * w
            if sc > cb_scores.get(nid, 0.0):
                cb_scores[nid] = sc
                if sid in track_map:
                    cb_source[nid] = track_map[sid]["title"]

    max_cb = max(cb_scores.values(), default=1.0)
    is_cold_start = len(seed_ids) == 0

    scored = []
    for t in tracks:
        tid = t["id"]
        if tid in skipped:
            continue
        cb_norm = cb_scores.get(tid, 0.0) / max_cb if max_cb > 0 else 0.0
        g_match = 1.0 if t.get("genre", "").lower() in fav_genres else 0.0
        m_match = 1.0 if t.get("mood", "").lower() in pref_moods else 0.0
        pref_score = 0.6 * g_match + 0.4 * m_match
        pop_norm = math.log1p(t.get("play_count", 0)) / max(max_pop, 1e-6)
        novelty = 0.08 if tid not in played else -0.15

        total = (
            payload.content_weight * cb_norm
            + payload.preference_weight * pref_score
            + payload.popularity_weight * pop_norm
            + novelty
        )

        if cb_source.get(tid):
            reason = f"Similar audio profile to {cb_source[tid][:28]}"
            strategy = "content_hybrid"
        elif m_match > 0:
            reason = f"Matches your {t.get('mood')} mood"
            strategy = "mood_preference"
        elif g_match > 0:
            reason = f"Based on your {t.get('genre')} preference"
            strategy = "cold_start_genre"
        else:
            reason = "Trending pick for discovery" if is_cold_start else "Fresh artist discovery"
            strategy = "popularity_discovery"

        scored.append((t, total, strategy, reason))

    # Greedy diversity reranking (MMR-lite to avoid repeating same artist)
    scored.sort(key=lambda x: -x[1])
    results = []
    artist_counts: dict[str, int] = {}
    pool = scored[:80]
    while len(results) < payload.limit and pool:
        best_idx, best_adj = 0, -1e9
        for i, (t, sc, _, _) in enumerate(pool):
            adj = sc - payload.diversity_penalty * artist_counts.get(t["artist_id"], 0)
            if adj > best_adj:
                best_adj, best_idx = adj, i
        t, sc, strategy, reason = pool.pop(best_idx)
        artist_counts[t["artist_id"]] = artist_counts.get(t["artist_id"], 0) + 1
        results.append({
            "track": t,
            "score": round(max(0.0, min(1.0, best_adj)), 4),
            "strategy": strategy,
            "explanation": reason,
        })

    return {
        "model_version": "hybrid-v1",
        "cold_start": is_cold_start,
        "count": len(results),
        "recommendations": results,
    }


@app.post("/api/v1/playlists/smart")
def generate_smart_playlist(payload: SmartPlaylistRequest):
    tracks = _load_json(CATALOG_PATH).get("tracks", [])
    intent = classify_mood_intent(payload.prompt)
    target_mood = payload.mood or intent["detected_mood"]
    target_seconds = (payload.duration_minutes or intent["suggested_duration_minutes"]) * 60
    genres_lower = {g.lower() for g in payload.genres}
    prompt_lower = payload.prompt.lower()

    scored = []
    for t in tracks:
        sc = 0.0
        if t.get("mood", "").lower() == target_mood.lower():
            sc += 2.0
        if t.get("genre", "").lower() in genres_lower or t.get("genre", "").lower() in prompt_lower:
            sc += 1.8
        if any(tag.lower() in prompt_lower for tag in t.get("tags", [])):
            sc += 1.0
        feat = t.get("features", {})
        if intent["instrumental_preferred"]:
            sc += float(feat.get("instrumentalness", 0)) * 1.4
        if target_mood in ("Workout", "Energetic", "Party"):
            sc += float(feat.get("energy", 0)) * 1.3
        if target_mood in ("Calm", "Sleep", "Focused"):
            sc += (1.0 - float(feat.get("energy", 0.5))) * 1.2
        sc += 0.25 * math.log1p(t.get("play_count", 0)) / 10.0
        scored.append((t, sc))

    scored.sort(key=lambda x: -x[1])
    selected = []
    total_dur = 0
    for t, _ in scored:
        if total_dur >= target_seconds and len(selected) >= 5:
            break
        selected.append(t)
        total_dur += int(t.get("duration", 180))
        if len(selected) >= 25:
            break

    return {
        "title": f"{target_mood} Mix • {round(total_dur / 60)} min",
        "detected_intent": intent,
        "total_duration": total_dur,
        "track_count": len(selected),
        "tracks": selected,
    }
