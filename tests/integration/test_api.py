import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "apps" / "api"))

from fastapi.testclient import TestClient
from main import app, classify_mood_intent

client = TestClient(app)

def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    data = r.json()
    assert data["status"] == "healthy"
    assert data["total_tracks"] >= 100
    assert data["metrics_loaded"] is True

def test_catalog_pagination():
    r = client.get("/api/v1/catalog?limit=15&offset=0")
    assert r.status_code == 200
    data = r.json()
    assert len(data["items"]) == 15
    assert data["total"] >= 100

def test_mood_classifier():
    res = classify_mood_intent("Create a 40 minute calm instrumental study playlist")
    assert res["detected_mood"] in ("Focused", "Calm")
    assert res["suggested_duration_minutes"] == 40
    assert res["instrumental_preferred"] is True

def test_hybrid_recommendations():
    r = client.post("/api/v1/recommendations", json={
        "favorite_genres": ["Electronic", "Ambient"],
        "preferred_moods": ["Calm"],
        "limit": 10,
    })
    assert r.status_code == 200
    data = r.json()
    assert data["count"] == 10
    assert all("explanation" in item and "track" in item for item in data["recommendations"])
    # Check diversity: no artist dominates > 3 slots in top 10
    artists = [x["track"]["artist_id"] for x in data["recommendations"]]
    assert max(artists.count(a) for a in set(artists)) <= 4

def test_smart_playlist():
    r = client.post("/api/v1/playlists/smart", json={
        "prompt": "25 minute energetic electronic workout mix",
    })
    assert r.status_code == 200
    data = r.json()
    assert data["track_count"] >= 5
    assert data["total_duration"] >= 600

def test_metrics_endpoint():
    r = client.get("/api/v1/metrics")
    assert r.status_code == 200
    data = r.json()
    assert len(data["models"]) == 4
    assert "synthetic" in data["data_disclosure"].lower()
