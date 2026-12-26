# SonicWave — Machine Learning Recommendation Report

## 1. Objective
Provide personalized, diverse, and explainable music recommendations while handling cold-start users gracefully using real verified catalog metadata.

## 2. Dataset & Transparency Disclosure
- **Catalog**: **148 verified playable full-length tracks**, **107 unique artists**, **148 albums** sourced legally from Audius Public API v1 (HTTP 206 Range-verified audio/mpeg streams).
- **Audio Features**: Prior-based derived features (`energy`, `danceability`, `valence`, `acousticness`, `instrumentalness`, `tempo`) labeled explicitly as `metadata_estimated` — never misrepresented as raw DSP audio fingerprints.
- **Offline Evaluation Data**: **80 synthetic persona-driven demo users** (`ml/datasets/synthetic_interactions.csv`), explicitly disclosed and split per-user **80% train / 20% test holdout**.

## 3. Algorithms Implemented (`ml/training/train_and_eval.py`)
1. **Popularity Baseline**: Ranked by `log1p(play_count)`.
2. **Content-Based Filtering**: `StandardScaler` audio vector cosine similarity (60%) + `TfidfVectorizer` metadata similarity (40%).
3. **Collaborative Filtering (SVD)**: `TruncatedSVD` low-rank matrix factorization over user-item implicit ratings + item-item cosine similarity.
4. **K-Means Clustering**: Unsupervised mood/audio segmentation into 6 clusters.
5. **Hybrid Ranker + MMR Diversity**: Weighted fusion of content similarity, user preferences, SVD collaborative score, popularity prior, and greedy artist-repetition penalty.

## 4. Actual Experimental Results (K = 10)
| Model | Precision@10 | Recall@10 | NDCG@10 | MAP@10 | Catalog Coverage | Intra-List Diversity |
|---|---:|---:|---:|---:|---:|---:|
| Popularity Baseline | 0.0325 | 0.0685 | 0.0530 | 0.0232 | 11.5% | 0.610 |
| Content-Based (Audio + TF-IDF) | 0.0762 | 0.1683 | 0.1276 | 0.0578 | 98.7% | 0.454 |
| Collaborative Filtering (SVD) | 0.0625 | 0.1377 | 0.1083 | 0.0495 | 83.8% | 0.881 |
| Hybrid Ranker + Diversity (MMR) | 0.0625 | 0.1363 | 0.1095 | 0.0509 | 97.3% | 0.564 |

## 5. Key Takeaways
- Content-based filtering achieves **2.34x higher Precision@10** and **2.41x higher NDCG@10** than the popularity baseline on persona-driven synthetic interactions.
- Adding the **MMR Diversity Penalty** raises intra-list diversity by **+24%** over pure content-based (0.454 → 0.564) while retaining **97.3% catalog coverage** (vs. 11.5% for popularity).
- Live runtime recommendations expose interactive weight sliders on `/discover` and plain-English explainability tags on every track card.
