import json, urllib.request, urllib.parse, time, hashlib, re, os
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone

APP_NAME = "SonicWave"
BASE = "https://api.audius.co/v1"
HEADERS = {"User-Agent": "SonicWave/1.0 (+https://github.com/Codewizard1312/sonicwave)"}

QUERIES = [
    ("trending", f"{BASE}/tracks/trending?limit=40&app_name={APP_NAME}"),
    ("Electronic", f"{BASE}/tracks/trending?genre=Electronic&limit=25&app_name={APP_NAME}"),
    ("Pop", f"{BASE}/tracks/trending?genre=Pop&limit=20&app_name={APP_NAME}"),
    ("Hip-Hop/Rap", f"{BASE}/tracks/trending?genre=Hip-Hop/Rap&limit=20&app_name={APP_NAME}"),
    ("Ambient", f"{BASE}/tracks/trending?genre=Ambient&limit=20&app_name={APP_NAME}"),
    ("R&B/Soul", f"{BASE}/tracks/trending?genre=R&B/Soul&limit=18&app_name={APP_NAME}"),
    ("Rock", f"{BASE}/tracks/trending?genre=Rock&limit=18&app_name={APP_NAME}"),
    ("Lo-Fi", f"{BASE}/tracks/search?query=lofi+chill+study&limit=18&app_name={APP_NAME}"),
    ("Jazz", f"{BASE}/tracks/trending?genre=Jazz&limit=15&app_name={APP_NAME}"),
    ("Classical", f"{BASE}/tracks/trending?genre=Classical&limit=15&app_name={APP_NAME}"),
    ("Alternative", f"{BASE}/tracks/trending?genre=Alternative&limit=15&app_name={APP_NAME}"),
    ("Indie", f"{BASE}/tracks/search?query=indie+dream+pop+synth&limit=18&app_name={APP_NAME}"),
    ("Acoustic", f"{BASE}/tracks/trending?genre=Acoustic&limit=15&app_name={APP_NAME}"),
    ("Workout", f"{BASE}/tracks/search?query=workout+gym+energetic+bass&limit=15&app_name={APP_NAME}"),
    ("Focus", f"{BASE}/tracks/search?query=instrumental+focus+piano+calm&limit=15&app_name={APP_NAME}"),
]

def fetch_json(url, timeout=15):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8"))

def slugify(text):
    return re.sub(r"[^a-z0-9]+", "-", (text or "item").lower()).strip("-")[:60] or "item"

def det_hash(s, salt=""):
    h = hashlib.sha256(f"{s}:{salt}".encode()).hexdigest()
    return int(h[:8], 16) / 0xFFFFFFFF

GENRE_PRIORS = {
    "Electronic": {"energy": 0.80, "danceability": 0.78, "valence": 0.62, "acousticness": 0.08, "instrumentalness": 0.45, "tempo": 124},
    "Pop": {"energy": 0.68, "danceability": 0.74, "valence": 0.70, "acousticness": 0.22, "instrumentalness": 0.08, "tempo": 116},
    "Hip-Hop/Rap": {"energy": 0.72, "danceability": 0.82, "valence": 0.56, "acousticness": 0.14, "instrumentalness": 0.10, "tempo": 98},
    "Ambient": {"energy": 0.22, "danceability": 0.25, "valence": 0.42, "acousticness": 0.62, "instrumentalness": 0.88, "tempo": 78},
    "Lo-Fi": {"energy": 0.34, "danceability": 0.58, "valence": 0.50, "acousticness": 0.54, "instrumentalness": 0.78, "tempo": 84},
    "R&B/Soul": {"energy": 0.50, "danceability": 0.68, "valence": 0.58, "acousticness": 0.36, "instrumentalness": 0.12, "tempo": 96},
    "Rock": {"energy": 0.82, "danceability": 0.52, "valence": 0.54, "acousticness": 0.15, "instrumentalness": 0.16, "tempo": 128},
    "Jazz": {"energy": 0.42, "danceability": 0.54, "valence": 0.62, "acousticness": 0.72, "instrumentalness": 0.66, "tempo": 108},
    "Classical": {"energy": 0.28, "danceability": 0.20, "valence": 0.46, "acousticness": 0.92, "instrumentalness": 0.94, "tempo": 88},
    "Alternative": {"energy": 0.62, "danceability": 0.54, "valence": 0.48, "acousticness": 0.34, "instrumentalness": 0.24, "tempo": 112},
    "Indie": {"energy": 0.56, "danceability": 0.60, "valence": 0.55, "acousticness": 0.42, "instrumentalness": 0.22, "tempo": 114},
    "Acoustic": {"energy": 0.36, "danceability": 0.48, "valence": 0.60, "acousticness": 0.86, "instrumentalness": 0.35, "tempo": 100},
    "Dance": {"energy": 0.86, "danceability": 0.86, "valence": 0.72, "acousticness": 0.06, "instrumentalness": 0.38, "tempo": 128},
    "Soundtrack": {"energy": 0.45, "danceability": 0.32, "valence": 0.44, "acousticness": 0.64, "instrumentalness": 0.82, "tempo": 94},
    "Techno": {"energy": 0.88, "danceability": 0.82, "valence": 0.48, "acousticness": 0.04, "instrumentalness": 0.76, "tempo": 134},
    "House": {"energy": 0.80, "danceability": 0.86, "valence": 0.70, "acousticness": 0.06, "instrumentalness": 0.50, "tempo": 124},
}

MOOD_DELTAS = {
    "energetic": (0.14, 0.08, 0.10, -0.06, 0, 10),
    "excited": (0.14, 0.08, 0.16, -0.05, 0, 8),
    "rowdy": (0.18, 0.05, 0.02, -0.08, 0, 12),
    "fiery": (0.16, 0.02, -0.02, -0.08, 0, 10),
    "empowering": (0.12, 0.06, 0.12, -0.04, 0, 6),
    "happy": (0.06, 0.08, 0.22, 0.02, 0, 6),
    "peaceful": (-0.22, -0.14, 0.08, 0.22, 0.12, -16),
    "calm": (-0.20, -0.12, 0.06, 0.20, 0.12, -14),
    "easygoing": (-0.12, 0.02, 0.12, 0.12, 0.04, -10),
    "melancholy": (-0.16, -0.10, -0.26, 0.14, 0.04, -12),
    "sad": (-0.18, -0.12, -0.28, 0.16, 0.02, -14),
    "brooding": (-0.08, -0.08, -0.24, 0.04, 0.06, -8),
    "romantic": (-0.10, 0.04, 0.10, 0.16, -0.04, -8),
    "sensual": (-0.06, 0.10, 0.08, 0.08, -0.04, -6),
    "focused": (-0.10, -0.06, 0.00, 0.12, 0.20, -6),
    "cool": (0.02, 0.08, 0.06, 0.00, 0.04, 0),
    "upbeat": (0.10, 0.12, 0.18, -0.04, 0, 8),
    "defiant": (0.14, 0.02, -0.06, -0.08, 0, 8),
    "yearning": (-0.06, -0.02, -0.12, 0.10, 0.00, -6),
    "gritty": (0.12, 0.00, -0.10, -0.10, 0, 6),
    "stirring": (0.08, -0.04, 0.04, 0.08, 0.08, 2),
    "sophisticated": (-0.06, 0.04, 0.08, 0.18, 0.10, -4),
}

def clamp(v, lo=0.04, hi=0.98):
    return round(max(lo, min(hi, v)), 3)

def derive_mood(raw_mood, genre, title, tags):
    text = f"{raw_mood or ''} {genre or ''} {title or ''} {tags or ''}".lower()
    if raw_mood and raw_mood.lower() in ("peaceful", "calm"): return "Calm"
    if raw_mood and raw_mood.lower() in ("energizing", "excited", "rowdy", "fiery", "empowering"): return "Energetic"
    if raw_mood and raw_mood.lower() in ("melancholy", "brooding", "sad", "yearning"): return "Sad"
    if raw_mood and raw_mood.lower() in ("romantic", "sensual"): return "Romantic"
    if raw_mood and raw_mood.lower() in ("easygoing", "cool", "sophisticated"): return "Relaxed"
    if raw_mood and raw_mood.lower() in ("upbeat", "happy", "bright"): return "Happy"
    if any(w in text for w in ["sleep", "ambient", "night", "lullaby", "rain"]): return "Sleep"
    if any(w in text for w in ["workout", "gym", "run", "pump", "beast", "hiit"]): return "Workout"
    if any(w in text for w in ["study", "focus", "piano", "instrumental", "lofi", "lo-fi"]): return "Focused"
    if any(w in text for w in ["party", "club", "rave", "dance", "banger"]): return "Party"
    if any(w in text for w in ["road", "drive", "travel", "horizon", "sunset"]): return "Travel"
    if any(w in text for w in ["motivat", "rise", "win", "champion", "power"]): return "Motivated"
    if genre in ("Ambient", "Classical"): return "Calm"
    if genre in ("Electronic", "Dance", "Techno", "House", "Rock"): return "Energetic"
    if genre in ("Jazz", "Acoustic", "Lo-Fi"): return "Relaxed"
    if genre == "Pop": return "Happy"
    return "Focused"

def derive_features(tid, genre, mood, raw_mood, title, tags):
    p = GENRE_PRIORS.get(genre, GENRE_PRIORS["Electronic"])
    key = (raw_mood or mood or "").lower()
    d = MOOD_DELTAS.get(key, (0, 0, 0, 0, 0, 0))
    j = lambda salt, amp=0.10: (det_hash(tid, salt) - 0.5) * 2 * amp
    energy = clamp(p["energy"] + d[0] + j("e"))
    danceability = clamp(p["danceability"] + d[1] + j("d"))
    valence = clamp(p["valence"] + d[2] + j("v"))
    acousticness = clamp(p["acousticness"] + d[3] + j("a"))
    instrumentalness = clamp(p["instrumentalness"] + d[4] + j("i"))
    if any(w in f"{title} {tags}".lower() for w in ["instrumental", "beat", "piano", "synth", "lofi", "ambient"]):
        instrumentalness = clamp(max(instrumentalness, 0.78))
    tempo = int(max(62, min(176, p["tempo"] + d[5] + j("t", 12))))
    return {
        "energy": energy,
        "danceability": danceability,
        "valence": valence,
        "acousticness": acousticness,
        "instrumentalness": instrumentalness,
        "tempo": tempo,
        "feature_source": "metadata_estimated",
    }

def check_stream(track):
    url = track["audio_url"]
    try:
        req = urllib.request.Request(url, method="GET", headers={**HEADERS, "Range": "bytes=0-255"})
        with urllib.request.urlopen(req, timeout=8) as r:
            ct = r.headers.get("Content-Type", "")
            ok = r.status in (200, 206) and ("audio" in ct or "octet-stream" in ct or "mpeg" in ct)
            return track["id"], ok, r.status, ct
    except Exception:
        return track["id"], False, 0, ""

def main():
    seen = {}
    artists = {}
    albums = {}
    for label, url in QUERIES:
        try:
            payload = fetch_json(url)
            items = payload.get("data", [])
            print(f"[{label}] fetched {len(items)} items")
            for t in items:
                tid = str(t.get("id") or "").strip()
                if not tid or tid in seen:
                    continue
                if not t.get("is_streamable", True):
                    continue
                dur = int(t.get("duration") or 0)
                if dur < 45 or dur > 480:  # real songs 45s - 8min
                    continue
                aw = t.get("artwork") or {}
                cover = aw.get("1000x1000") or aw.get("480x480") or aw.get("150x150")
                cover_sm = aw.get("480x480") or aw.get("150x150") or cover
                if not cover:
                    continue
                u = t.get("user") or {}
                aid = str(u.get("id") or "").strip()
                if not aid:
                    continue
                title = (t.get("title") or "").strip()
                if not title or len(title) > 120:
                    continue
                genre = (t.get("genre") or label or "Electronic").strip()
                if label in ("Lo-Fi", "Workout", "Focus") and genre in ("Electronic", "Other", ""):
                    genre = "Lo-Fi" if label == "Lo-Fi" else genre
                raw_mood = (t.get("mood") or "").strip()
                tags = (t.get("tags") or "").strip()
                mood = derive_mood(raw_mood, genre, title, tags)
                features = derive_features(tid, genre, mood, raw_mood, title, tags)

                pp = u.get("profile_picture") or {}
                avatar = pp.get("480x480") or pp.get("1000x1000") or pp.get("150x150") or cover_sm
                artist_name = (u.get("name") or u.get("handle") or "Independent Artist").strip()
                if aid not in artists:
                    artists[aid] = {
                        "id": f"art_{aid}",
                        "source_id": aid,
                        "name": artist_name,
                        "handle": u.get("handle") or slugify(artist_name),
                        "bio": (u.get("bio") or "").strip()[:500],
                        "is_verified": bool(u.get("is_verified")),
                        "follower_count": int(u.get("follower_count") or 0),
                        "track_count": int(u.get("track_count") or 1),
                        "avatar_url": avatar,
                        "primary_genre": genre,
                    }

                album_id = f"alb_{tid}"
                release_date = (t.get("release_date") or datetime.now(timezone.utc).isoformat())[:10]
                albums[album_id] = {
                    "id": album_id,
                    "title": title if len(title) < 42 else title[:39] + "...",
                    "artist_id": f"art_{aid}",
                    "artist_name": artist_name,
                    "cover_url": cover,
                    "cover_sm_url": cover_sm,
                    "genre": genre,
                    "release_date": release_date,
                    "total_duration": dur,
                    "track_count": 1,
                }

                tags_list = [x.strip() for x in tags.split(",") if x.strip()][:8]
                license_str = t.get("license") or "Audius Open Streaming (Standard Artist License)"
                seen[tid] = {
                    "id": f"trk_{tid}",
                    "source_id": tid,
                    "title": title,
                    "artist_id": f"art_{aid}",
                    "artist_name": artist_name,
                    "artist_handle": artists[aid]["handle"],
                    "artist_verified": artists[aid]["is_verified"],
                    "album_id": album_id,
                    "album_title": albums[album_id]["title"],
                    "genre": genre,
                    "mood": mood,
                    "raw_mood": raw_mood or mood,
                    "tags": tags_list,
                    "duration": dur,
                    "release_date": release_date,
                    "cover_url": cover,
                    "cover_sm_url": cover_sm,
                    "audio_url": f"{BASE}/tracks/{tid}/stream?app_name={APP_NAME}",
                    "source_provider": "audius",
                    "source_permalink": f"https://audius.co{t.get('permalink', '')}",
                    "license": license_str,
                    "attribution": f"{artist_name} — streamed legally via Audius ({license_str})",
                    "play_count": int(t.get("play_count") or 0),
                    "favorite_count": int(t.get("favorite_count") or 0),
                    "repost_count": int(t.get("repost_count") or 0),
                    "is_downloadable": bool(t.get("is_downloadable")),
                    "description": (t.get("description") or "").strip()[:300],
                    "features": features,
                    "verified_playable": False,
                }
        except Exception as e:
            print(f"[{label}] ERR: {e}")

    print(f"Total candidate unique tracks: {len(seen)}")
    candidates = list(seen.values())
    # Cap at 160 for fast parallel stream verification
    candidates.sort(key=lambda x: x["play_count"], reverse=True)
    to_check = candidates[:155]
    verified = []
    with ThreadPoolExecutor(max_workers=16) as ex:
        futs = [ex.submit(check_stream, tr) for tr in to_check]
        for f in as_completed(futs):
            tid, ok, status, ct = f.result()
            if ok:
                for tr in to_check:
                    if tr["id"] == tid:
                        tr["verified_playable"] = True
                        tr["content_type"] = ct
                        verified.append(tr)
                        break

    verified.sort(key=lambda x: x["play_count"], reverse=True)
    used_artist_ids = {t["artist_id"] for t in verified}
    used_album_ids = {t["album_id"] for t in verified}
    final_artists = [a for a in artists.values() if a["id"] in used_artist_ids]
    final_albums = [a for a in albums.values() if a["id"] in used_album_ids]
    final_artists.sort(key=lambda x: x["follower_count"], reverse=True)

    genres_count = {}
    moods_count = {}
    for t in verified:
        genres_count[t["genre"]] = genres_count.get(t["genre"], 0) + 1
        moods_count[t["mood"]] = moods_count.get(t["mood"], 0) + 1

    catalog = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "source": "Audius Public API v1 (legal open streaming)",
        "total_tracks": len(verified),
        "total_artists": len(final_artists),
        "total_albums": len(final_albums),
        "genres": dict(sorted(genres_count.items(), key=lambda x: -x[1])),
        "moods": dict(sorted(moods_count.items(), key=lambda x: -x[1])),
        "tracks": verified,
        "artists": final_artists,
        "albums": final_albums,
    }

    for path in ["ml/datasets/catalog.json", "apps/web/src/data/catalog.json"]:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            json.dump(catalog, f, indent=2, ensure_ascii=False)

    print(f"VERIFIED PLAYABLE TRACKS: {len(verified)}")
    print(f"ARTISTS: {len(final_artists)}, ALBUMS: {len(final_albums)}")
    print("GENRES:", catalog["genres"])
    print("MOODS:", catalog["moods"])

if __name__ == "__main__":
    main()
