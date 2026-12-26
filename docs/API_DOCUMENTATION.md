# SonicWave — API Documentation

## Next.js Web API (`/api/*`)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Service health, catalog totals, integration status |
| GET | `/api/catalog?genre=&mood=&limit=&offset=` | Paginated verified music catalog |
| GET | `/api/search?q=&genre=&mood=` | Typo-tolerant trigram + natural-language intent search |
| POST | `/api/recommendations` | Zod-validated hybrid ML recommendation ranker with explainability |
| POST | `/api/playlists/smart` | Natural-language smart playlist generator |
| GET | `/api/metrics` | Reproducible offline ML evaluation metrics JSON |

## Python FastAPI Service (`apps/api/main.py`)
OpenAPI docs available at `/docs`.
| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | FastAPI + catalog + ML metrics health |
| GET | `/api/v1/catalog` | Filtered paginated catalog |
| GET | `/api/v1/metrics` | Offline P@10, R@10, NDCG@10, MAP@10, Coverage, Diversity |
| POST | `/api/v1/mood/classify` | Rule-based mood & duration intent parser |
| POST | `/api/v1/recommendations` | Hybrid recommender (configurable weights + MMR diversity) |
| POST | `/api/v1/playlists/smart` | Duration-targeted smart playlist builder |
