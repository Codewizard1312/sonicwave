# SonicWave — System Architecture

```mermaid
flowchart LR
    U["Browser / PWA Client"] -->|HTTPS / App Router| W["Next.js Web App (Vercel)"]
    U -->|HTTP 206 Range Audio| A["Audius Public CDN (Legal MP3)"]
    W -->|REST + Zod| API["Next.js API Routes (Fallback)"]
    API -->|Optional Proxy| PY["Python FastAPI ML Service"]
    W -->|Optional Auth / Realtime| SB["Supabase PostgreSQL (35 Tables + RLS)"]
    PY --> ML["Scikit-Learn Artifacts & Metrics"]
```

## Key Decisions
- **Global Persistent Audio**: `GlobalAudioEngine.tsx` mounts a single `<audio crossOrigin="anonymous">` element inside `AppShell`, surviving every route change.
- **Web Audio DSP**: Connects `MediaElementAudioSourceNode` → 7-band `BiquadFilterNode` EQ → `AnalyserNode` (FFT) driving the live Canvas visualizer.
- **Dual-Mode Backend**: Next.js API routes proxy to Python FastAPI when `SONICWAVE_API_URL` is configured, with seamless standalone fallback.
- **Supabase-Ready Database**: 35 normalized PostgreSQL tables with strict RLS, `pg_trgm` indexes, conditional `pgvector`, and auth triggers.
