"""
SonicWave ML Recommendation Engine — Reproducible Training & Evaluation Pipeline
Implements:
  1. Content-Based Filtering (Audio features + TF-IDF metadata cosine similarity)
  2. Collaborative Filtering (User-Item TruncatedSVD / Matrix Factorization + Item-KNN)
  3. K-Means Audio Mood Clustering (unsupervised track segmentation)
  4. Hybrid Recommendation Ranker (configurable weights + MMR artist diversity)
  5. Evaluation with strict train/test holdout split:
     Precision@K, Recall@K, NDCG@K, MAP@K, Catalog Coverage, Intra-List Diversity

NOTE: Synthetic user-item interaction data is explicitly labeled as synthetic_demo
for offline benchmarking until real user playback events accumulate in production.
"""

from __future__ import annotations
import json, math, os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.preprocessing import StandardScaler

ROOT = Path(__file__).resolve().parents[2]
CATALOG_PATH = ROOT / "ml" / "datasets" / "catalog.json"
MODELS_DIR = ROOT / "ml" / "models"
MODELS_DIR.mkdir(parents=True, exist_ok=True)

AUDIO_COLS = ["energy", "danceability", "valence", "acousticness", "instrumentalness", "tempo"]


def load_catalog(path: Path = CATALOG_PATH) -> pd.DataFrame:
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)
    rows = []
    for t in data["tracks"]:
        feat = t.get("features", {})
        rows.append({
            "id": t["id"],
            "title": t["title"],
            "artist_id": t["artist_id"],
            "artist_name": t["artist_name"],
            "genre": t["genre"],
            "mood": t["mood"],
            "tags": " ".join(t.get("tags", [])),
            "duration": t["duration"],
            "play_count": t.get("play_count", 0),
            "favorite_count": t.get("favorite_count", 0),
            "repost_count": t.get("repost_count", 0),
            "energy": float(feat.get("energy", 0.5)),
            "danceability": float(feat.get("danceability", 0.5)),
            "valence": float(feat.get("valence", 0.5)),
            "acousticness": float(feat.get("acousticness", 0.3)),
            "instrumentalness": float(feat.get("instrumentalness", 0.2)),
            "tempo": float(feat.get("tempo", 115)),
        })
    return pd.DataFrame(rows)


def build_feature_matrices(df: pd.DataFrame):
    # 1. Standardized audio features
    scaler = StandardScaler()
    audio_mat = scaler.fit_transform(df[AUDIO_COLS].values)

    # 2. TF-IDF over genre, mood, tags, artist, title
    corpus = (
        df["genre"].fillna("") + " " +
        df["genre"].fillna("") + " " +
        df["mood"].fillna("") + " " +
        df["mood"].fillna("") + " " +
        df["artist_name"].fillna("") + " " +
        df["tags"].fillna("") + " " +
        df["title"].fillna("")
    )
    tfidf = TfidfVectorizer(max_features=400, ngram_range=(1, 2), stop_words="english")
    text_mat = tfidf.fit_transform(corpus).toarray()

    # 3. Combine for content similarity (60% audio, 40% semantic metadata)
    audio_sim = cosine_similarity(audio_mat)
    text_sim = cosine_similarity(text_mat)
    content_sim = 0.60 * audio_sim + 0.40 * text_sim
    np.fill_diagonal(content_sim, 0.0)

    # 4. K-Means Mood/Audio Clustering
    n_clusters = min(6, max(2, len(df) // 15))
    km = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
    clusters = km.fit_predict(audio_mat)

    return {
        "audio_mat": audio_mat,
        "text_mat": text_mat,
        "audio_sim": audio_sim,
        "text_sim": text_sim,
        "content_sim": content_sim,
        "clusters": clusters,
        "n_clusters": n_clusters,
        "scaler_mean": scaler.mean_.tolist(),
        "scaler_scale": scaler.scale_.tolist(),
    }


def generate_synthetic_interactions(df: pd.DataFrame, n_users: int = 80, seed: int = 42) -> pd.DataFrame:
    """
    Generate clearly labeled synthetic persona-driven listening interactions
    for reproducible offline evaluation (train/test split).
    Personas sample tracks with matching genre/mood affinity + small exploration noise.
    """
    rng = np.random.default_rng(seed)
    genres = df["genre"].value_counts().index.tolist()
    moods = df["mood"].value_counts().index.tolist()
    records = []

    for u in range(n_users):
        uid = f"synth_user_{u:03d}"
        # Each persona prefers 2 genres and 2 moods
        fav_g = set(rng.choice(genres[:min(10, len(genres))], size=min(2, len(genres)), replace=False))
        fav_m = set(rng.choice(moods, size=min(2, len(moods)), replace=False))

        scores = []
        for idx, row in df.iterrows():
            aff = 0.2
            if row["genre"] in fav_g:
                aff += 2.2
            if row["mood"] in fav_m:
                aff += 1.4
            aff += 0.25 * math.log1p(max(0, row["play_count"])) / 10.0
            aff += float(rng.normal(0, 0.35))
            scores.append((idx, max(0.01, aff)))

        probs = np.array([s[1] for s in scores])
        probs = probs / probs.sum()
        n_items = int(rng.integers(14, min(28, len(df) // 2 + 1)))
        chosen_idx = rng.choice(len(df), size=n_items, replace=False, p=probs)

        for rank_i, idx in enumerate(chosen_idx):
            # Implicit feedback weight: repeated listens/likes = higher rating
            row = df.iloc[idx]
            match = (1.0 if row["genre"] in fav_g else 0.0) + (0.6 if row["mood"] in fav_m else 0.0)
            rating = float(np.clip(1.8 + match * 1.4 + rng.normal(0, 0.4), 1.0, 5.0))
            records.append({
                "user_id": uid,
                "track_id": row["id"],
                "rating": round(rating, 2),
                "is_synthetic": True,
                "split_order": rank_i,
            })

    return pd.DataFrame(records)


def build_collab_matrix(train_df: pd.DataFrame, track_ids: list[str]):
    users = sorted(train_df["user_id"].unique().tolist())
    u2i = {u: i for i, u in enumerate(users)}
    t2i = {t: i for i, t in enumerate(track_ids)}
    R = np.zeros((len(users), len(track_ids)), dtype=np.float32)
    for _, row in train_df.iterrows():
        if row["track_id"] in t2i:
            R[u2i[row["user_id"]], t2i[row["track_id"]]] = float(row["rating"])

    k = min(12, min(R.shape) - 1)
    if k >= 2:
        svd = TruncatedSVD(n_components=k, random_state=42)
        U = svd.fit_transform(R)
        Vt = svd.components_
        R_hat = np.clip(U @ Vt, 0.0, 5.0)
    else:
        R_hat = R.copy()

    # Item-item collaborative similarity
    item_sim = cosine_similarity(R.T) if R.shape[1] > 1 else np.zeros((len(track_ids), len(track_ids)))
    np.fill_diagonal(item_sim, 0.0)
    return users, u2i, t2i, R, R_hat, item_sim


def precision_recall_ndcg_map(recs: list[str], relevant: set[str], k: int):
    if not relevant:
        return 0.0, 0.0, 0.0, 0.0
    top_k = recs[:k]
    hits = [1 if r in relevant else 0 for r in top_k]
    p = sum(hits) / k
    rec = sum(hits) / len(relevant)
    dcg = sum(h / math.log2(i + 2) for i, h in enumerate(hits))
    ideal = sum(1.0 / math.log2(i + 2) for i in range(min(len(relevant), k)))
    ndcg = dcg / ideal if ideal > 0 else 0.0
    prec_sum = 0.0
    running = 0
    for i, h in enumerate(hits):
        if h:
            running += 1
            prec_sum += running / (i + 1)
    ap = prec_sum / min(len(relevant), k)
    return p, rec, ndcg, ap


def evaluate_model(name: str, recommend_fn, users: list[str], test_map: dict[str, set[str]],
                   content_sim: np.ndarray, t2i: dict[str, int], total_items: int, k: int = 10):
    ps, rs, ndcgs, maps, divs = [], [], [], [], []
    recommended_all = set()
    for u in users:
        rel = test_map.get(u, set())
        if not rel:
            continue
        recs = recommend_fn(u, k)
        recommended_all.update(recs[:k])
        p, r, n, ap = precision_recall_ndcg_map(recs, rel, k)
        ps.append(p); rs.append(r); ndcgs.append(n); maps.append(ap)
        # Intra-list diversity = 1 - mean pairwise content similarity
        idxs = [t2i[x] for x in recs[:k] if x in t2i]
        if len(idxs) > 1:
            sims = [content_sim[idxs[i], idxs[j]] for i in range(len(idxs)) for j in range(i + 1, len(idxs))]
            divs.append(1.0 - float(np.mean(sims)))
    return {
        "model": name,
        "k": k,
        "precision_at_k": round(float(np.mean(ps)) if ps else 0.0, 4),
        "recall_at_k": round(float(np.mean(rs)) if rs else 0.0, 4),
        "ndcg_at_k": round(float(np.mean(ndcgs)) if ndcgs else 0.0, 4),
        "map_at_k": round(float(np.mean(maps)) if maps else 0.0, 4),
        "catalog_coverage": round(len(recommended_all) / max(1, total_items), 4),
        "intra_list_diversity": round(float(np.mean(divs)) if divs else 0.0, 4),
    }


def main():
    if not CATALOG_PATH.exists():
        raise FileNotFoundError(f"Catalog not found at {CATALOG_PATH}. Run scripts/fetch_catalog.py first.")
    df = load_catalog()
    print(f"Loaded {len(df)} verified tracks for ML training & evaluation.")

    track_ids = df["id"].tolist()
    mats = build_feature_matrices(df)
    content_sim = mats["content_sim"]

    # Generate clearly labeled synthetic demo interactions for offline evaluation
    inter_df = generate_synthetic_interactions(df, n_users=80, seed=42)
    inter_path = ROOT / "ml" / "datasets" / "synthetic_interactions.csv"
    inter_df.to_csv(inter_path, index=False)

    # Strict per-user chronological/order 80/20 train/test split
    train_rows, test_rows = [], []
    for uid, grp in inter_df.groupby("user_id"):
        grp_s = grp.sort_values("split_order")
        cut = max(1, int(len(grp_s) * 0.8))
        train_rows.append(grp_s.iloc[:cut])
        test_rows.append(grp_s.iloc[cut:])
    train_df = pd.concat(train_rows, ignore_index=True)
    test_df = pd.concat(test_rows, ignore_index=True)

    users, u2i, t2i, R, R_hat, item_sim = build_collab_matrix(train_df, track_ids)
    train_seen = train_df.groupby("user_id")["track_id"].apply(set).to_dict()
    test_map = test_df.groupby("user_id")["track_id"].apply(set).to_dict()

    pop_scores = np.log1p(df["play_count"].values.astype(np.float64))
    pop_scores = pop_scores / max(pop_scores.max(), 1e-6)

    def rec_popularity(u: str, k: int):
        seen = train_seen.get(u, set())
        order = np.argsort(-pop_scores)
        return [track_ids[i] for i in order if track_ids[i] not in seen][:k]

    def rec_content(u: str, k: int):
        seen = train_seen.get(u, set())
        ui = u2i[u]
        profile = R[ui]
        scores = content_sim @ (profile / max(profile.sum(), 1e-6))
        order = np.argsort(-scores)
        return [track_ids[i] for i in order if track_ids[i] not in seen][:k]

    def rec_collab(u: str, k: int):
        seen = train_seen.get(u, set())
        ui = u2i[u]
        scores = R_hat[ui] / 5.0
        order = np.argsort(-scores)
        return [track_ids[i] for i in order if track_ids[i] not in seen][:k]

    def rec_hybrid(u: str, k: int):
        seen = train_seen.get(u, set())
        ui = u2i[u]
        profile = R[ui]
        cb = content_sim @ (profile / max(profile.sum(), 1e-6))
        cb = cb / max(cb.max(), 1e-6)
        cf = R_hat[ui] / max(R_hat[ui].max(), 1e-6)
        item_cf = item_sim @ (profile / max(profile.sum(), 1e-6))
        item_cf = item_cf / max(item_cf.max(), 1e-6)
        hybrid = 0.45 * cb + 0.30 * cf + 0.15 * item_cf + 0.10 * pop_scores

        # Artist diversity penalty (greedy MMR-lite)
        candidates = [i for i in np.argsort(-hybrid) if track_ids[i] not in seen]
        picked = []
        artist_counts: dict[str, int] = {}
        while len(picked) < k and candidates:
            best_i, best_score = None, -1e9
            for idx in candidates[:60]:
                aid = df.iloc[idx]["artist_id"]
                penalty = 0.18 * artist_counts.get(aid, 0)
                sc = float(hybrid[idx]) - penalty
                if sc > best_score:
                    best_score, best_i = sc, idx
            if best_i is None:
                break
            picked.append(track_ids[best_i])
            candidates.remove(best_i)
            aid = df.iloc[best_i]["artist_id"]
            artist_counts[aid] = artist_counts.get(aid, 0) + 1
        return picked

    results = [
        evaluate_model("Popularity Baseline", rec_popularity, users, test_map, content_sim, t2i, len(df), k=10),
        evaluate_model("Content-Based (Audio + TF-IDF)", rec_content, users, test_map, content_sim, t2i, len(df), k=10),
        evaluate_model("Collaborative Filtering (SVD)", rec_collab, users, test_map, content_sim, t2i, len(df), k=10),
        evaluate_model("Hybrid Ranker + Diversity (MMR)", rec_hybrid, users, test_map, content_sim, t2i, len(df), k=10),
    ]

    # Save compact nearest-neighbors + clusters artifact for fast runtime serving
    neighbors = {}
    for i, tid in enumerate(track_ids):
        top_idx = np.argsort(-content_sim[i])[:12]
        neighbors[tid] = [{"id": track_ids[j], "score": round(float(content_sim[i, j]), 4)} for j in top_idx]

    cluster_assignments = {track_ids[i]: int(mats["clusters"][i]) for i in range(len(track_ids))}

    metrics_payload = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "data_disclosure": "Evaluated on 80 synthetic persona-driven demo users (clearly labeled synthetic_interactions.csv) over real verified Audius catalog metadata and derived audio feature priors.",
        "catalog_size": len(df),
        "n_synthetic_users": len(users),
        "train_interactions": len(train_df),
        "test_interactions": len(test_df),
        "split_strategy": "Per-user 80/20 holdout",
        "n_clusters": mats["n_clusters"],
        "models": results,
    }

    with open(MODELS_DIR / "evaluation_metrics.json", "w", encoding="utf-8") as f:
        json.dump(metrics_payload, f, indent=2)

    with open(MODELS_DIR / "content_neighbors.json", "w", encoding="utf-8") as f:
        json.dump({"neighbors": neighbors, "clusters": cluster_assignments}, f)

    # Also copy metrics + compact neighbors into apps/web/src/data/ for Vercel serverless fallback
    web_data_dir = ROOT / "apps" / "web" / "src" / "data"
    web_data_dir.mkdir(parents=True, exist_ok=True)
    with open(web_data_dir / "ml_metrics.json", "w", encoding="utf-8") as f:
        json.dump(metrics_payload, f, indent=2)
    with open(web_data_dir / "content_neighbors.json", "w", encoding="utf-8") as f:
        json.dump({"neighbors": neighbors, "clusters": cluster_assignments}, f)

    print("\n=== EVALUATION RESULTS (K=10) ===")
    for r in results:
        print(f"  {r['model']:<34} P@10={r['precision_at_k']:.4f} R@10={r['recall_at_k']:.4f} NDCG={r['ndcg_at_k']:.4f} MAP={r['map_at_k']:.4f} Cov={r['catalog_coverage']:.3f} Div={r['intra_list_diversity']:.3f}")

if __name__ == "__main__":
    main()
