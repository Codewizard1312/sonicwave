-- ============================================================================
-- SonicWave — Complete Normalized PostgreSQL Schema (Supabase Compatible)
-- 35 Core Tables + Indexes + Triggers + Functions + Row Level Security (RLS)
-- ============================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS "vector";
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'pgvector extension unavailable in this environment; continuing with JSONB embeddings fallback.';
END $$;

-- Enum types
DO $$ BEGIN CREATE TYPE user_role AS ENUM ('user', 'artist', 'moderator', 'admin'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE playlist_visibility AS ENUM ('public', 'private', 'collaborative'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE playback_event_type AS ENUM ('play', 'pause', 'resume', 'seek', 'complete', 'skip', 'error'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE notification_type AS ENUM ('follow', 'playlist_invite', 'room_invite', 'release', 'weekly_recap', 'system'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE report_status AS ENUM ('open', 'reviewing', 'resolved', 'dismissed'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Helper trigger for updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL CHECK (char_length(username) BETWEEN 3 AND 32),
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  bio TEXT DEFAULT '',
  role user_role NOT NULL DEFAULT 'user',
  is_private_listening BOOLEAN NOT NULL DEFAULT FALSE,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. user_preferences
CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  favorite_genres TEXT[] NOT NULL DEFAULT '{}',
  favorite_artists TEXT[] NOT NULL DEFAULT '{}',
  preferred_moods TEXT[] NOT NULL DEFAULT '{}',
  theme TEXT NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark', 'light')),
  audio_quality TEXT NOT NULL DEFAULT 'high' CHECK (audio_quality IN ('normal', 'high', 'lossless')),
  eq_preset TEXT NOT NULL DEFAULT 'normal',
  eq_bands JSONB NOT NULL DEFAULT '[0,0,0,0,0,0,0]'::jsonb,
  crossfade_seconds INTEGER NOT NULL DEFAULT 0 CHECK (crossfade_seconds BETWEEN 0 AND 12),
  notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  discovery_weight NUMERIC(3,2) NOT NULL DEFAULT 0.35 CHECK (discovery_weight BETWEEN 0 AND 1),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. genres
CREATE TABLE IF NOT EXISTS public.genres (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  accent_color TEXT DEFAULT '#22e58b',
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. artists
CREATE TABLE IF NOT EXISTS public.artists (
  id TEXT PRIMARY KEY,
  source_id TEXT UNIQUE,
  name TEXT NOT NULL,
  handle TEXT,
  bio TEXT DEFAULT '',
  avatar_url TEXT,
  banner_url TEXT,
  primary_genre TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  follower_count INTEGER NOT NULL DEFAULT 0 CHECK (follower_count >= 0),
  track_count INTEGER NOT NULL DEFAULT 0 CHECK (track_count >= 0),
  source_provider TEXT NOT NULL DEFAULT 'audius',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_artists_name_trgm ON public.artists USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_artists_genre ON public.artists (primary_genre);

-- 5. albums
CREATE TABLE IF NOT EXISTS public.albums (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  artist_id TEXT NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
  cover_url TEXT,
  cover_sm_url TEXT,
  genre TEXT,
  release_date DATE,
  total_duration INTEGER NOT NULL DEFAULT 0 CHECK (total_duration >= 0),
  track_count INTEGER NOT NULL DEFAULT 1 CHECK (track_count >= 0),
  source_provider TEXT NOT NULL DEFAULT 'audius',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_albums_artist ON public.albums (artist_id);
CREATE INDEX IF NOT EXISTS idx_albums_release ON public.albums (release_date DESC);

-- 6. content_licenses
CREATE TABLE IF NOT EXISTS public.content_licenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  provider TEXT NOT NULL,
  license_url TEXT,
  allows_streaming BOOLEAN NOT NULL DEFAULT TRUE,
  allows_offline_cache BOOLEAN NOT NULL DEFAULT FALSE,
  requires_attribution BOOLEAN NOT NULL DEFAULT TRUE,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. tracks
CREATE TABLE IF NOT EXISTS public.tracks (
  id TEXT PRIMARY KEY,
  source_id TEXT UNIQUE,
  title TEXT NOT NULL,
  artist_id TEXT NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
  album_id TEXT REFERENCES public.albums(id) ON DELETE SET NULL,
  genre TEXT NOT NULL,
  mood TEXT NOT NULL DEFAULT 'Focused',
  raw_mood TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  duration INTEGER NOT NULL CHECK (duration > 0),
  release_date DATE,
  cover_url TEXT,
  cover_sm_url TEXT,
  audio_url TEXT NOT NULL,
  source_provider TEXT NOT NULL DEFAULT 'audius',
  source_permalink TEXT,
  license_id UUID REFERENCES public.content_licenses(id) ON DELETE SET NULL,
  license_label TEXT NOT NULL DEFAULT 'Audius Open Streaming',
  attribution TEXT NOT NULL DEFAULT '',
  play_count INTEGER NOT NULL DEFAULT 0 CHECK (play_count >= 0),
  favorite_count INTEGER NOT NULL DEFAULT 0 CHECK (favorite_count >= 0),
  repost_count INTEGER NOT NULL DEFAULT 0 CHECK (repost_count >= 0),
  is_downloadable BOOLEAN NOT NULL DEFAULT FALSE,
  is_playable BOOLEAN NOT NULL DEFAULT TRUE,
  last_health_check TIMESTAMPTZ,
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_tracks_artist ON public.tracks (artist_id);
CREATE INDEX IF NOT EXISTS idx_tracks_album ON public.tracks (album_id);
CREATE INDEX IF NOT EXISTS idx_tracks_genre_mood ON public.tracks (genre, mood);
CREATE INDEX IF NOT EXISTS idx_tracks_play_count ON public.tracks (play_count DESC);
CREATE INDEX IF NOT EXISTS idx_tracks_title_trgm ON public.tracks USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_tracks_tags_gin ON public.tracks USING gin (tags);

-- 8. track_audio_features
CREATE TABLE IF NOT EXISTS public.track_audio_features (
  track_id TEXT PRIMARY KEY REFERENCES public.tracks(id) ON DELETE CASCADE,
  energy NUMERIC(4,3) NOT NULL CHECK (energy BETWEEN 0 AND 1),
  danceability NUMERIC(4,3) NOT NULL CHECK (danceability BETWEEN 0 AND 1),
  valence NUMERIC(4,3) NOT NULL CHECK (valence BETWEEN 0 AND 1),
  acousticness NUMERIC(4,3) NOT NULL CHECK (acousticness BETWEEN 0 AND 1),
  instrumentalness NUMERIC(4,3) NOT NULL CHECK (instrumentalness BETWEEN 0 AND 1),
  tempo INTEGER NOT NULL CHECK (tempo BETWEEN 40 AND 240),
  feature_source TEXT NOT NULL DEFAULT 'metadata_estimated',
  cluster_id INTEGER,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. track_genres (many-to-many)
CREATE TABLE IF NOT EXISTS public.track_genres (
  track_id TEXT NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  genre_id TEXT NOT NULL REFERENCES public.genres(id) ON DELETE CASCADE,
  PRIMARY KEY (track_id, genre_id)
);

-- 10. playlists
CREATE TABLE IF NOT EXISTS public.playlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  description TEXT DEFAULT '',
  cover_url TEXT,
  visibility playlist_visibility NOT NULL DEFAULT 'private',
  is_smart_generated BOOLEAN NOT NULL DEFAULT FALSE,
  generation_prompt TEXT,
  share_code TEXT UNIQUE DEFAULT encode(gen_random_bytes(6), 'hex'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_playlists_owner ON public.playlists (owner_id);
CREATE INDEX IF NOT EXISTS idx_playlists_visibility ON public.playlists (visibility);

-- 11. playlist_tracks
CREATE TABLE IF NOT EXISTS public.playlist_tracks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  playlist_id UUID NOT NULL REFERENCES public.playlists(id) ON DELETE CASCADE,
  track_id TEXT NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position >= 0),
  added_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (playlist_id, track_id)
);
CREATE INDEX IF NOT EXISTS idx_playlist_tracks_order ON public.playlist_tracks (playlist_id, position);

-- 12. playlist_collaborators
CREATE TABLE IF NOT EXISTS public.playlist_collaborators (
  playlist_id UUID NOT NULL REFERENCES public.playlists(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  can_edit BOOLEAN NOT NULL DEFAULT TRUE,
  invited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  accepted_at TIMESTAMPTZ,
  PRIMARY KEY (playlist_id, user_id)
);

-- 13. liked_tracks
CREATE TABLE IF NOT EXISTS public.liked_tracks (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  track_id TEXT NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, track_id)
);
CREATE INDEX IF NOT EXISTS idx_liked_tracks_user ON public.liked_tracks (user_id, created_at DESC);

-- 14. saved_albums
CREATE TABLE IF NOT EXISTS public.saved_albums (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  album_id TEXT NOT NULL REFERENCES public.albums(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, album_id)
);

-- 15. followed_artists
CREATE TABLE IF NOT EXISTS public.followed_artists (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  artist_id TEXT NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, artist_id)
);

-- 16. user_follows
CREATE TABLE IF NOT EXISTS public.user_follows (
  follower_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (follower_id, following_id),
  CHECK (follower_id <> following_id)
);

-- 17. listening_history
CREATE TABLE IF NOT EXISTS public.listening_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  track_id TEXT NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  listened_seconds INTEGER NOT NULL DEFAULT 0 CHECK (listened_seconds >= 0),
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  skipped BOOLEAN NOT NULL DEFAULT FALSE,
  mood_context TEXT,
  source_context TEXT DEFAULT 'home',
  played_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_listening_history_user_time ON public.listening_history (user_id, played_at DESC);

-- 18. playback_sessions
CREATE TABLE IF NOT EXISTS public.playback_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  device_label TEXT DEFAULT 'Web Browser',
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  duration_seconds INTEGER NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0)
);

-- 19. playback_events
CREATE TABLE IF NOT EXISTS public.playback_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_id UUID REFERENCES public.playback_sessions(id) ON DELETE SET NULL,
  track_id TEXT NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  event_type playback_event_type NOT NULL,
  position_seconds NUMERIC(8,2) NOT NULL DEFAULT 0 CHECK (position_seconds >= 0),
  idempotency_key TEXT UNIQUE,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_playback_events_user_time ON public.playback_events (user_id, created_at DESC);

-- 20. playback_queues
CREATE TABLE IF NOT EXISTS public.playback_queues (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  current_track_id TEXT REFERENCES public.tracks(id) ON DELETE SET NULL,
  position_seconds NUMERIC(8,2) NOT NULL DEFAULT 0,
  track_ids TEXT[] NOT NULL DEFAULT '{}',
  shuffle_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  repeat_mode TEXT NOT NULL DEFAULT 'off' CHECK (repeat_mode IN ('off', 'all', 'one')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 21. search_history
CREATE TABLE IF NOT EXISTS public.search_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  query TEXT NOT NULL CHECK (char_length(query) BETWEEN 1 AND 200),
  result_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_search_history_user ON public.search_history (user_id, created_at DESC);

-- 22. recommendation_results
CREATE TABLE IF NOT EXISTS public.recommendation_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  track_id TEXT NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  score NUMERIC(6,4) NOT NULL,
  strategy TEXT NOT NULL,
  explanation TEXT NOT NULL,
  model_version TEXT NOT NULL DEFAULT 'hybrid-v1',
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_recs_user_gen ON public.recommendation_results (user_id, generated_at DESC);

-- 23. recommendation_feedback
CREATE TABLE IF NOT EXISTS public.recommendation_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  track_id TEXT NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  feedback TEXT NOT NULL CHECK (feedback IN ('like', 'dislike', 'not_interested', 'play', 'skip')),
  context TEXT DEFAULT 'home',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 24. user_embeddings
CREATE TABLE IF NOT EXISTS public.user_embeddings (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  embedding_json JSONB NOT NULL,
  model_version TEXT NOT NULL DEFAULT 'hybrid-v1',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 25. track_embeddings
CREATE TABLE IF NOT EXISTS public.track_embeddings (
  track_id TEXT PRIMARY KEY REFERENCES public.tracks(id) ON DELETE CASCADE,
  embedding_json JSONB NOT NULL,
  tfidf_norm NUMERIC(8,4),
  model_version TEXT NOT NULL DEFAULT 'hybrid-v1',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 26. lyrics
CREATE TABLE IF NOT EXISTS public.lyrics (
  track_id TEXT PRIMARY KEY REFERENCES public.tracks(id) ON DELETE CASCADE,
  source TEXT NOT NULL,
  license_note TEXT NOT NULL,
  is_synced BOOLEAN NOT NULL DEFAULT FALSE,
  lrc_content TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 27. listening_rooms
CREATE TABLE IF NOT EXISTS public.listening_rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invite_code TEXT UNIQUE NOT NULL DEFAULT upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 6)),
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 2 AND 80),
  host_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_public BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  max_members INTEGER NOT NULL DEFAULT 25 CHECK (max_members BETWEEN 2 AND 100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 28. room_members
CREATE TABLE IF NOT EXISTS public.room_members (
  room_id UUID NOT NULL REFERENCES public.listening_rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  is_host BOOLEAN NOT NULL DEFAULT FALSE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (room_id, user_id)
);

-- 29. room_playback_state
CREATE TABLE IF NOT EXISTS public.room_playback_state (
  room_id UUID PRIMARY KEY REFERENCES public.listening_rooms(id) ON DELETE CASCADE,
  track_id TEXT REFERENCES public.tracks(id) ON DELETE SET NULL,
  is_playing BOOLEAN NOT NULL DEFAULT FALSE,
  position_seconds NUMERIC(8,2) NOT NULL DEFAULT 0,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  server_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 30. room_messages
CREATE TABLE IF NOT EXISTS public.room_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.listening_rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 500),
  reaction TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_room_messages_room ON public.room_messages (room_id, created_at DESC);

-- 31. notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type notification_type NOT NULL DEFAULT 'system',
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications (user_id, is_read, created_at DESC);

-- 32. user_reports
CREATE TABLE IF NOT EXISTS public.user_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('track', 'playlist', 'user', 'room_message')),
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (char_length(reason) BETWEEN 5 AND 500),
  status report_status NOT NULL DEFAULT 'open',
  moderator_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- 33. ingestion_jobs
CREATE TABLE IF NOT EXISTS public.ingestion_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('queued', 'running', 'succeeded', 'failed')),
  tracks_fetched INTEGER NOT NULL DEFAULT 0,
  tracks_verified INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ
);

-- 34. audit_logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_time ON public.audit_logs (created_at DESC);

-- 35. system_health
CREATE TABLE IF NOT EXISTS public.system_health (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('healthy', 'degraded', 'down')),
  latency_ms INTEGER,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-create profile + preferences on auth signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  base_username TEXT;
BEGIN
  base_username := regexp_replace(split_part(COALESCE(NEW.email, 'listener'), '@', 1), '[^a-zA-Z0-9_]', '', 'g');
  IF char_length(base_username) < 3 THEN base_username := 'listener'; END IF;
  INSERT INTO public.profiles (id, username, display_name, avatar_url)
  VALUES (
    NEW.id,
    left(base_username, 20) || '_' || substr(NEW.id::text, 1, 6),
    COALESCE(NEW.raw_user_meta_data->>'display_name', initcap(base_username)),
    NEW.raw_user_meta_data->>'avatar_url'
  ) ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_preferences (user_id)
  VALUES (NEW.id) ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Helper: check if current user is admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) — Strict by Default
-- ============================================================================
DO $$
DECLARE
  t TEXT;
BEGIN
  FOR t IN SELECT unnest(ARRAY[
    'profiles','user_preferences','genres','artists','albums','content_licenses',
    'tracks','track_audio_features','track_genres','playlists','playlist_tracks',
    'playlist_collaborators','liked_tracks','saved_albums','followed_artists',
    'user_follows','listening_history','playback_sessions','playback_events',
    'playback_queues','search_history','recommendation_results','recommendation_feedback',
    'user_embeddings','track_embeddings','lyrics','listening_rooms','room_members',
    'room_playback_state','room_messages','notifications','user_reports',
    'ingestion_jobs','audit_logs','system_health'
  ]) LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;

-- Public read-only catalog tables
CREATE POLICY "public_read_genres" ON public.genres FOR SELECT USING (true);
CREATE POLICY "public_read_artists" ON public.artists FOR SELECT USING (true);
CREATE POLICY "public_read_albums" ON public.albums FOR SELECT USING (true);
CREATE POLICY "public_read_licenses" ON public.content_licenses FOR SELECT USING (true);
CREATE POLICY "public_read_tracks" ON public.tracks FOR SELECT USING (true);
CREATE POLICY "public_read_audio_features" ON public.track_audio_features FOR SELECT USING (true);
CREATE POLICY "public_read_track_genres" ON public.track_genres FOR SELECT USING (true);
CREATE POLICY "public_read_track_embeddings" ON public.track_embeddings FOR SELECT USING (true);
CREATE POLICY "public_read_lyrics" ON public.lyrics FOR SELECT USING (true);

-- Admin write on catalog
CREATE POLICY "admin_manage_tracks" ON public.tracks FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_manage_artists" ON public.artists FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_manage_ingestion" ON public.ingestion_jobs FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_read_audit" ON public.audit_logs FOR SELECT USING (public.is_admin());
CREATE POLICY "admin_read_health" ON public.system_health FOR SELECT USING (public.is_admin());

-- Profiles & preferences
CREATE POLICY "profiles_read_all" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "prefs_own" ON public.user_preferences FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Personal library & activity (strict owner isolation)
CREATE POLICY "liked_own" ON public.liked_tracks FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "saved_albums_own" ON public.saved_albums FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "followed_artists_own" ON public.followed_artists FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "user_follows_read" ON public.user_follows FOR SELECT USING (true);
CREATE POLICY "user_follows_manage" ON public.user_follows FOR INSERT WITH CHECK (auth.uid() = follower_id);
CREATE POLICY "user_follows_delete" ON public.user_follows FOR DELETE USING (auth.uid() = follower_id);
CREATE POLICY "history_own" ON public.listening_history FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "sessions_own" ON public.playback_sessions FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "events_own" ON public.playback_events FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "queues_own" ON public.playback_queues FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "search_own" ON public.search_history FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "recs_own" ON public.recommendation_results FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "rec_feedback_own" ON public.recommendation_feedback FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "user_embed_own" ON public.user_embeddings FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "notifications_own" ON public.notifications FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Playlists (public read, owner/collab write)
CREATE POLICY "playlists_read" ON public.playlists FOR SELECT USING (
  visibility IN ('public', 'collaborative') OR owner_id = auth.uid() OR
  EXISTS (SELECT 1 FROM public.playlist_collaborators c WHERE c.playlist_id = id AND c.user_id = auth.uid())
);
CREATE POLICY "playlists_owner_write" ON public.playlists FOR ALL USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY "playlist_tracks_read" ON public.playlist_tracks FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.playlists p WHERE p.id = playlist_id AND (p.visibility IN ('public','collaborative') OR p.owner_id = auth.uid()))
);
CREATE POLICY "playlist_tracks_write" ON public.playlist_tracks FOR ALL USING (
  EXISTS (SELECT 1 FROM public.playlists p WHERE p.id = playlist_id AND p.owner_id = auth.uid()) OR
  EXISTS (SELECT 1 FROM public.playlist_collaborators c WHERE c.playlist_id = playlist_tracks.playlist_id AND c.user_id = auth.uid() AND c.can_edit)
);
CREATE POLICY "collab_own_or_owner" ON public.playlist_collaborators FOR SELECT USING (
  user_id = auth.uid() OR EXISTS (SELECT 1 FROM public.playlists p WHERE p.id = playlist_id AND p.owner_id = auth.uid())
);
CREATE POLICY "collab_owner_manage" ON public.playlist_collaborators FOR ALL USING (
  EXISTS (SELECT 1 FROM public.playlists p WHERE p.id = playlist_id AND p.owner_id = auth.uid())
);

-- Listening rooms
CREATE POLICY "rooms_read" ON public.listening_rooms FOR SELECT USING (is_public OR host_id = auth.uid() OR EXISTS (SELECT 1 FROM public.room_members m WHERE m.room_id = id AND m.user_id = auth.uid()));
CREATE POLICY "rooms_create" ON public.listening_rooms FOR INSERT WITH CHECK (auth.uid() = host_id);
CREATE POLICY "rooms_host_update" ON public.listening_rooms FOR UPDATE USING (auth.uid() = host_id) WITH CHECK (auth.uid() = host_id);
CREATE POLICY "room_members_read" ON public.room_members FOR SELECT USING (true);
CREATE POLICY "room_members_join" ON public.room_members FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "room_members_leave" ON public.room_members FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "room_state_read" ON public.room_playback_state FOR SELECT USING (true);
CREATE POLICY "room_state_host_write" ON public.room_playback_state FOR ALL USING (
  EXISTS (SELECT 1 FROM public.listening_rooms r WHERE r.id = room_id AND r.host_id = auth.uid())
);
CREATE POLICY "room_messages_read" ON public.room_messages FOR SELECT USING (true);
CREATE POLICY "room_messages_insert" ON public.room_messages FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Reports
CREATE POLICY "reports_create" ON public.user_reports FOR INSERT WITH CHECK (auth.uid() = reporter_id);
CREATE POLICY "reports_admin" ON public.user_reports FOR ALL USING (public.is_admin());

-- Storage Buckets (avatars, playlist-covers)
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('playlist-covers', 'playlist-covers', true) ON CONFLICT (id) DO NOTHING;
