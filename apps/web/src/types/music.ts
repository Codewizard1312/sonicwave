export interface AudioFeatures {
  energy: number;
  danceability: number;
  valence: number;
  acousticness: number;
  instrumentalness: number;
  tempo: number;
  feature_source: string;
}

export interface Track {
  id: string;
  source_id: string;
  title: string;
  artist_id: string;
  artist_name: string;
  artist_handle: string;
  artist_verified: boolean;
  album_id: string;
  album_title: string;
  genre: string;
  mood: string;
  raw_mood: string;
  tags: string[];
  duration: number;
  release_date: string;
  cover_url: string;
  cover_sm_url: string;
  audio_url: string;
  source_provider: string;
  source_permalink: string;
  license: string;
  attribution: string;
  play_count: number;
  favorite_count: number;
  repost_count: number;
  is_downloadable: boolean;
  description: string;
  features: AudioFeatures;
  verified_playable: boolean;
}

export interface Artist {
  id: string;
  source_id: string;
  name: string;
  handle: string;
  bio: string;
  is_verified: boolean;
  follower_count: number;
  track_count: number;
  avatar_url: string;
  primary_genre: string;
}

export interface Album {
  id: string;
  title: string;
  artist_id: string;
  artist_name: string;
  cover_url: string;
  cover_sm_url: string;
  genre: string;
  release_date: string;
  total_duration: number;
  track_count: number;
}

export interface CatalogData {
  generated_at: string;
  source: string;
  total_tracks: number;
  total_artists: number;
  total_albums: number;
  genres: Record<string, number>;
  moods: Record<string, number>;
  tracks: Track[];
  artists: Artist[];
  albums: Album[];
}

export interface Playlist {
  id: string;
  title: string;
  description: string;
  cover_url?: string;
  track_ids: string[];
  visibility: "public" | "private" | "collaborative";
  is_smart_generated?: boolean;
  generation_prompt?: string;
  created_at: string;
  updated_at: string;
  share_code: string;
  owner_name: string;
}

export interface RecommendationItem {
  track: Track;
  score: number;
  strategy: "content_hybrid" | "mood_preference" | "cold_start_genre" | "popularity_discovery";
  explanation: string;
}

export interface PlaybackEvent {
  id: string;
  track_id: string;
  artist_name: string;
  genre: string;
  mood: string;
  event_type: "play" | "complete" | "skip" | "pause";
  listened_seconds: number;
  timestamp: string;
}

export interface RoomMessage {
  id: string;
  sender: string;
  content: string;
  reaction?: string;
  created_at: string;
}

export interface ListeningRoom {
  id: string;
  invite_code: string;
  name: string;
  host_name: string;
  is_public: boolean;
  track_id: string;
  is_playing: boolean;
  position_seconds: number;
  updated_at: number;
  members: string[];
  messages: RoomMessage[];
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  username: string;
  avatar_url: string;
  bio: string;
  role: "user" | "admin";
  is_guest: boolean;
  onboarding_completed: boolean;
  favorite_genres: string[];
  preferred_moods: string[];
  favorite_artists: string[];
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  created_at: string;
  read: boolean;
  link?: string;
}

export type RepeatMode = "off" | "all" | "one";
export type EqPreset = "Normal" | "Bass Boost" | "Vocal" | "Rock" | "Classical" | "Electronic" | "Custom";
export type VisualizerMode = "bars" | "waveform" | "circle" | "particles";

export interface MLModelMetric {
  model: string;
  k: number;
  precision_at_k: number;
  recall_at_k: number;
  ndcg_at_k: number;
  map_at_k: number;
  catalog_coverage: number;
  intra_list_diversity: number;
}

export interface MLMetricsReport {
  generated_at: string;
  data_disclosure: string;
  catalog_size: number;
  n_synthetic_users: number;
  train_interactions: number;
  test_interactions: number;
  split_strategy: string;
  n_clusters: number;
  models: MLModelMetric[];
}
