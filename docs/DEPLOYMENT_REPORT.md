# SonicWave — Deployment Report

## Live Production Architecture
- **Frontend & Serverless API**: Deployed on **Vercel** (`sonicwave-web`, region `iad1`, Next.js 15.5.31)
  - Production URL: https://sonicwave-web.vercel.app
  - Deployment ID: `dpl_5iSohHcTUcZjAR3Sh25TabBAWnse`
  - GitHub Link: `Codewizard1312/sonicwave` (`main` branch auto-deploy)
- **Source Code Repository**: https://github.com/Codewizard1312/sonicwave
- **Music Streaming Provider**: Audius Public API v1 (legal open streaming, 148 verified HTTP 206 tracks)
- **ML Recommendation Architecture**:
  - Embedded hybrid ML engine serves live recommendations on Vercel (`/api/recommendations`, `/api/playlists/smart`) using artifacts trained by `ml/training/train_and_eval.py`.
  - Standalone Python FastAPI microservice (`apps/api/main.py` + `Dockerfile`) is included for local Docker/cloud execution with OpenAPI docs at `/docs`.
- **Database Status**:
  - Complete normalized 35-table PostgreSQL schema with strict RLS (`supabase/migrations/001_sonicwave_schema.sql`) and 577-statement catalog seed (`supabase/seed/001_seed_catalog.sql`).
  - Live Supabase org currently holds 2 active free-tier projects (`attendvision-ai`, `careerpilot-ai`); no unrelated projects were modified or paused. Connect any free Supabase project by setting `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel environment settings and applying the migration files.
