# SonicWave — Database Schema & ER Architecture

SonicWave defines a normalized **35-table PostgreSQL schema** in [001_sonicwave_schema.sql](../supabase/migrations/001_sonicwave_schema.sql) designed for **Supabase PostgreSQL**, with:
- **Row Level Security (RLS)** enabled on every single table.
- **pg_trgm** GIN indexes for typo-tolerant track/artist search.
- Conditional **pgvector** extension setup with JSONB embedding fallback.
- Automated `set_updated_at()` triggers and `handle_new_user()` Auth signup trigger.
- Server-side `is_admin()` security-definer helper for role-based authorization.
- Seeded storage buckets (`avatars`, `playlist-covers`).
- Reproducible catalog seed (`supabase/seed/001_seed_catalog.sql`, 577 SQL statements covering 148 verified tracks, 107 artists, and 148 albums).

## Entity Relationship Diagram

```mermaid
erDiagram
    PROFILES ||--|| USER_PREFERENCES : configures
    PROFILES ||--o{ PLAYLISTS : owns
    PROFILES ||--o{ LIKED_TRACKS : likes
    PROFILES ||--o{ LISTENING_HISTORY : records
    PROFILES ||--o{ PLAYBACK_EVENTS : emits
    PROFILES ||--o{ LISTENING_ROOMS : hosts
    PROFILES ||--o{ NOTIFICATIONS : receives

    ARTISTS ||--o{ ALBUMS : releases
    ARTISTS ||--o{ TRACKS : performs
    ALBUMS ||--o{ TRACKS : contains
    TRACKS ||--|| TRACK_AUDIO_FEATURES : has
    TRACKS ||--o{ TRACK_GENRES : categorized
    GENRES ||--o{ TRACK_GENRES : maps
    CONTENT_LICENSES ||--o{ TRACKS : governs

    PLAYLISTS ||--o{ PLAYLIST_TRACKS : contains
    TRACKS ||--o{ PLAYLIST_TRACKS : included
    PLAYLISTS ||--o{ PLAYLIST_COLLABORATORS : shares

    LISTENING_ROOMS ||--|| ROOM_PLAYBACK_STATE : syncs
    LISTENING_ROOMS ||--o{ ROOM_MEMBERS : has
    LISTENING_ROOMS ||--o{ ROOM_MESSAGES : logs
```

## Table Groups (35 Total)
1. **Identity & Preferences**: `profiles`, `user_preferences`, `notifications`, `user_follows`
2. **Music Catalog & Rights**: `genres`, `artists`, `albums`, `tracks`, `track_audio_features`, `track_genres`, `content_licenses`, `lyrics`
3. **Library & Social**: `playlists`, `playlist_tracks`, `playlist_collaborators`, `liked_tracks`, `saved_albums`, `followed_artists`
4. **Playback & Analytics**: `listening_history`, `playback_sessions`, `playback_events`, `playback_queues`, `search_history`
5. **ML Recommendation Engine**: `recommendation_results`, `recommendation_feedback`, `user_embeddings`, `track_embeddings`
6. **Real-Time Listening Rooms**: `listening_rooms`, `room_members`, `room_playback_state`, `room_messages`
7. **Admin, Governance & Observability**: `user_reports`, `ingestion_jobs`, `audit_logs`, `system_health`
