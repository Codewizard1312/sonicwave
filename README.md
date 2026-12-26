# SonicWave

> **Your Music. Your Mood. Your World.**

An advanced full-stack music streaming platform featuring a glassmorphic obsidian-and-mint UI, personalized hybrid machine learning recommendations, real-time Web Audio API DSP (7-band equalizer + 4-mode FFT visualizer), social listening rooms, listening analytics, and a normalized 35-table Supabase PostgreSQL architecture.

**Live Production App**: https://sonicwave-web.vercel.app  
**GitHub Repository**: https://github.com/Codewizard1312/sonicwave  
**Portfolio Thumbnail**: [assets/sonicwave-portfolio-thumbnail.png](assets/sonicwave-portfolio-thumbnail.png)

![SonicWave Portfolio Preview](assets/sonicwave-portfolio-thumbnail.png)

---

## Core Features
- **Glassmorphic Now-Playing Dashboard**: Full-bleed blurred dynamic album-art backdrop, slim vertical icon rail, split hero now-playing card with animated equalizer bars, gradient seek & volume sliders, and persistent cross-route mini-player.
- **148 Verified Legal Playable Tracks**: Streamed legally via **Audius Public API v1** (HTTP 206 byte-range verified `audio/mpeg` streams across 107 artists and 148 albums). Zero copyrighted scraping or DRM bypass.
- **Hybrid ML Recommendation Engine**: Content-based filtering (standardized audio features + TF-IDF cosine similarity), Collaborative Filtering (`TruncatedSVD`), K-Means clustering (6 clusters), and greedy MMR artist-diversity reranking — with live tuning sliders on `/discover` and explainability badges.
- **Real-Time Web Audio API DSP**: 7-band `BiquadFilterNode` Equalizer (7 presets + Custom) and live FFT Canvas Visualizer (`bars`, `waveform`, `circle`, `particles`). Stops rendering automatically when paused or tab hidden.
- **Advanced Semantic & Voice Search**: Trigram typo-tolerance, natural-language intent detection (`"calm music for studying"`), genre/mood filters, and Web Speech API voice search.
- **Smart Playlist Generator**: Natural-language duration/mood/genre playlist builder backed by catalog audio features.
- **Library & Playlists**: Liked songs, saved albums, followed artists, custom playlist CRUD, track reordering, duplication, public/private/collaborative flags, and JSON data export.
- **Real-Time Listening Rooms**: Create or join by invite code, host playback sync, BroadcastChannel cross-tab sync, live participant list, chat, and emoji reactions.
- **Listening Analytics & SonicWave Replay**: Real playback-event tracking, KPI cards, Recharts genre/mood charts, date-range filters, and downloadable Replay summary.
- **Role-Based Admin Dashboard**: Live `/api/health` check, catalog health & licensing table, security checklist, and infrastructure status.
- **Progressive Web App (PWA)**: Web app manifest, SVG icons, and offline application-shell service worker (excluding external audio streams for license compliance).

---

## Tech Stack
- **Frontend**: Next.js 15 (App Router), React 19, TypeScript strict mode, Tailwind CSS, Zustand, TanStack Query, Recharts, Lucide Icons, Zod.
- **Backend API**: Next.js Route Handlers (serverless fallback) + Python FastAPI (`apps/api/main.py`, Pydantic, OpenAPI `/docs`, Docker-ready).
- **Machine Learning**: Python, NumPy, Pandas, Scikit-learn (`StandardScaler`, `TfidfVectorizer`, `TruncatedSVD`, `KMeans`, cosine similarity).
- **Database**: Supabase PostgreSQL (`supabase/migrations/001_sonicwave_schema.sql` — 35 normalized tables, Row Level Security, `pg_trgm`, conditional `pgvector`, triggers, storage buckets) + 577-statement catalog seed (`supabase/seed/001_seed_catalog.sql`).
- **DevOps**: Git, GitHub Actions CI (`.github/workflows/ci.yml`), Vercel, Docker Compose.

---

## Offline ML Evaluation Results (K = 10)
| Model | Precision@10 | Recall@10 | NDCG@10 | MAP@10 | Coverage | Diversity |
|---|---:|---:|---:|---:|---:|---:|
| Popularity Baseline | 0.0325 | 0.0685 | 0.0530 | 0.0232 | 11.5% | 0.610 |
| Content-Based (Audio + TF-IDF) | 0.0762 | 0.1683 | 0.1276 | 0.0578 | 98.7% | 0.454 |
| Collaborative Filtering (SVD) | 0.0625 | 0.1377 | 0.1083 | 0.0495 | 83.8% | 0.881 |
| Hybrid Ranker + Diversity (MMR) | 0.0625 | 0.1363 | 0.1095 | 0.0509 | 97.3% | 0.564 |

> *Transparency Disclosure*: Offline evaluation uses 80 clearly labeled synthetic persona-driven demo users (`ml/datasets/synthetic_interactions.csv`) on a per-user 80/20 holdout split over real Audius catalog metadata and derived audio feature priors (`metadata_estimated`).

---

## Local Development

### Web Frontend (`apps/web`)
```bash
cd apps/web
npm install
npm run dev
```

### Python FastAPI ML Service (`apps/api`)
```bash
pip install -r apps/api/requirements.txt
python ml/training/train_and_eval.py
uvicorn main:app --app-dir apps/api --reload --port 8000
```

### Run Tests
```bash
# Python FastAPI integration tests
pytest tests/integration/test_api.py -v

# TypeScript strict check & production build
cd apps/web && npx tsc --noEmit && npm run build
```

---

## Documentation
- [PROJECT_REPORT.md](docs/PROJECT_REPORT.md)
- [SYSTEM_ARCHITECTURE.md](docs/SYSTEM_ARCHITECTURE.md)
- [DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md)
- [API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md)
- [ML_MODEL_REPORT.md](docs/ML_MODEL_REPORT.md)
- [SECURITY_REPORT.md](docs/SECURITY_REPORT.md)
- [BUG_FIX_LOG.md](docs/BUG_FIX_LOG.md)
- [VIVA_QUESTIONS.md](docs/VIVA_QUESTIONS.md)

## Music Licensing & Attribution
All 148 tracks are streamed legally via the public [Audius API v1](https://docs.audius.org/). SonicWave does not host, scrape, or cache copyrighted audio. Artist attribution and original source links are displayed in the player and album views.

## License
MIT License — see [LICENSE](LICENSE).
