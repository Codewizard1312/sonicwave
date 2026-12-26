# SonicWave — Academic Major Project Report

## Abstract
SonicWave (*Your Music. Your Mood. Your World.*) is a full-stack music streaming platform engineered as a third-year B.Tech Computer Science & Engineering major project. It integrates a glassmorphic Next.js App Router frontend, a Python FastAPI hybrid machine learning recommendation engine, a normalized 35-table Supabase PostgreSQL schema with Row Level Security, real-time Web Audio API DSP (7-band equalizer + live FFT visualizer), social listening rooms, personal listening analytics, and automated CI/CD deployment.

## Key Modules & Objectives
1. **Legal Playable Catalog**: 148 verified full-length tracks, 107 artists, and 148 albums streamed legally via Audius Public API v1.
2. **Hybrid ML Recommendation System**: Content-based (standardized audio features + TF-IDF), Collaborative Filtering (TruncatedSVD), K-Means mood clustering (6 clusters), and greedy MMR artist-diversity reranking.
3. **Real-Time Audio & Visualization**: Persistent global audio engine with 7-band BiquadFilterNode EQ and 4-mode FFT canvas visualizer (`bars`, `waveform`, `circle`, `particles`).
4. **Social & Analytics**: Listening rooms with invite codes, chat, reactions, cross-tab sync, real playback-event analytics, and SonicWave Replay summary export.
5. **Security & Testing**: RLS policies across 35 SQL tables, Zod/Pydantic validation, security headers, GitHub Actions CI, and automated pytest + Playwright verification.

## Experimental Evaluation (K = 10, Synthetic Demo Holdout Split)
- Popularity Baseline: P@10 = 0.0325, NDCG@10 = 0.0530, Coverage = 11.5%
- Content-Based (Audio + TF-IDF): P@10 = 0.0762, NDCG@10 = 0.1276, Coverage = 98.7%
- Collaborative Filtering (SVD): P@10 = 0.0625, NDCG@10 = 0.1083, Coverage = 83.8%, Diversity = 0.881
- Hybrid Ranker + Diversity (MMR): P@10 = 0.0625, NDCG@10 = 0.1095, Coverage = 97.3%, Diversity = 0.564

*Note: Offline evaluation uses 80 clearly labeled synthetic persona-driven demo users over real Audius catalog metadata (`ml/datasets/synthetic_interactions.csv`).*

## Conclusion & Future Scope
SonicWave demonstrates end-to-end modern full-stack, ML, database, and cloud engineering. Future work includes live audio waveform DSP feature extraction (Librosa/Essentia), full Supabase Realtime multi-device sync, collaborative playlist invitations, and push notifications.
