"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { ALL_TRACKS, getDefaultHeroTrack, getTrackById } from "@/lib/catalog";
import { EQ_PRESETS } from "@/lib/utils";
import type {
  EqPreset, ListeningRoom, NotificationItem, PlaybackEvent,
  Playlist, RepeatMode, UserProfile, VisualizerMode,
} from "@/types/music";

export interface ToastMessage { id: string; message: string; type?: "success" | "info" | "error"; }

interface PlayerState {
  currentTrackId: string; contextLabel: string; isPlaying: boolean; isBuffering: boolean;
  currentTime: number; duration: number; volume: number; isMuted: boolean;
  shuffle: boolean; repeat: RepeatMode; playbackRate: number; queue: string[];
  audioError: string | null; seekRequest: { time: number; seq: number } | null;

  theme: "dark" | "light"; fullScreenOpen: boolean; eqOpen: boolean; queueOpen: boolean;
  smartPlaylistOpen: boolean; authModalOpen: boolean; onboardingOpen: boolean; upgradeModalOpen: boolean;
  visualizerMode: VisualizerMode; visualizerSensitivity: number; eqPreset: EqPreset; eqBands: number[];
  toasts: ToastMessage[];

  user: UserProfile;
  registeredUsers: Array<{ profile: UserProfile; passwordHash: string }>;

  likedTrackIds: string[]; savedAlbumIds: string[]; followedArtistIds: string[];
  playlists: Playlist[]; recentTrackIds: string[]; recentSearches: string[]; skippedTrackIds: string[];
  playbackEvents: PlaybackEvent[]; rooms: ListeningRoom[]; activeRoomId: string | null;
  notifications: NotificationItem[];

  playTrack: (trackId: string, contextLabel?: string, newQueue?: string[]) => void;
  togglePlay: () => void; setPlaying: (playing: boolean) => void; setBuffering: (b: boolean) => void;
  setProgress: (currentTime: number, duration?: number) => void; requestSeek: (time: number) => void;
  setAudioError: (err: string | null) => void; setVolume: (v: number) => void; toggleMute: () => void;
  toggleShuffle: () => void; cycleRepeat: () => void; setPlaybackRate: (rate: number) => void;
  nextTrack: (fromEnded?: boolean) => void; prevTrack: () => void;
  addToQueue: (trackId: string) => void; removeFromQueue: (index: number) => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void; clearQueue: () => void;

  setTheme: (theme: "dark" | "light") => void; setFullScreenOpen: (open: boolean) => void;
  setEqOpen: (open: boolean) => void; setQueueOpen: (open: boolean) => void;
  setSmartPlaylistOpen: (open: boolean) => void; setAuthModalOpen: (open: boolean) => void;
  setOnboardingOpen: (open: boolean) => void; setUpgradeModalOpen: (open: boolean) => void;
  setVisualizerMode: (mode: VisualizerMode) => void; setVisualizerSensitivity: (s: number) => void;
  setEqPreset: (preset: EqPreset) => void; setEqBand: (index: number, value: number) => void;
  pushToast: (message: string, type?: "success" | "info" | "error") => void; dismissToast: (id: string) => void;

  toggleLike: (trackId: string) => void; toggleSaveAlbum: (albumId: string) => void;
  toggleFollowArtist: (artistId: string) => void;
  createPlaylist: (data: { title: string; description?: string; trackIds?: string[]; visibility?: "public" | "private" | "collaborative"; isSmart?: boolean; prompt?: string }) => Playlist;
  updatePlaylist: (id: string, patch: Partial<Pick<Playlist, "title" | "description" | "visibility">>) => void;
  deletePlaylist: (id: string) => void; duplicatePlaylist: (id: string) => void;
  addTrackToPlaylist: (playlistId: string, trackId: string) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  reorderPlaylistTracks: (playlistId: string, fromIdx: number, toIdx: number) => void;
  addRecentSearch: (q: string) => void; clearRecentSearches: () => void;
  recordEvent: (trackId: string, eventType: PlaybackEvent["event_type"], listenedSeconds: number) => void;

  loginDemo: () => void;
  registerLocal: (name: string, email: string, password: string) => { ok: boolean; error?: string };
  loginLocal: (email: string, password: string) => { ok: boolean; error?: string };
  logout: () => void; updateProfile: (patch: Partial<UserProfile>) => void;
  completeOnboarding: (genres: string[], moods: string[], artists: string[]) => void;
  deleteAccount: () => void; exportUserData: () => string;

  createRoom: (name: string, isPublic?: boolean) => ListeningRoom;
  joinRoomByCode: (code: string) => ListeningRoom | null;
  leaveRoom: (roomId: string) => void;
  syncRoomPlayback: (roomId: string, trackId: string, isPlaying: boolean, positionSeconds: number) => void;
  sendRoomMessage: (roomId: string, content: string, reaction?: string) => void;
  markAllNotificationsRead: () => void; markNotificationRead: (id: string) => void;
}

const DEFAULT_TRACK = getDefaultHeroTrack();
const DEFAULT_QUEUE = ALL_TRACKS.slice(0, 18).map((t) => t.id);
if (!DEFAULT_QUEUE.includes(DEFAULT_TRACK.id)) DEFAULT_QUEUE.unshift(DEFAULT_TRACK.id);

const DEMO_USER: UserProfile = {
  id: "usr_demo_alex", name: "Alex", email: "alex@sonicwave.app", username: "alex_wave",
  avatar_url: "/icons/avatar-alex.svg",
  bio: "Exploring late-night electronics, ambient focus sets, and live indie releases.",
  role: "admin", is_guest: true, onboarding_completed: true,
  favorite_genres: ["Electronic", "Ambient", "Pop", "Lo-Fi"],
  preferred_moods: ["Calm", "Energetic", "Focused"],
  favorite_artists: ALL_TRACKS.slice(0, 4).map((t) => t.artist_id),
};

const SEED_PLAYLISTS: Playlist[] = [
  {
    id: "pl_midnight_focus", title: "Midnight Focus",
    description: "Atmospheric ambient, soft piano, and nocturnal beats built for deep work.",
    cover_url: ALL_TRACKS.find((t) => t.mood === "Calm")?.cover_sm_url || DEFAULT_TRACK.cover_sm_url,
    track_ids: ALL_TRACKS.filter((t) => ["Calm", "Focused", "Sleep"].includes(t.mood)).slice(0, 10).map((t) => t.id),
    visibility: "public", created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    share_code: "MIDNIGHT", owner_name: "SonicWave Curated",
  },
  {
    id: "pl_neon_energy", title: "Neon Energy",
    description: "High-voltage electronic, pop, and driving synth cuts for workouts and late drives.",
    cover_url: ALL_TRACKS.find((t) => t.mood === "Energetic")?.cover_sm_url || DEFAULT_TRACK.cover_sm_url,
    track_ids: ALL_TRACKS.filter((t) => ["Energetic", "Party", "Happy"].includes(t.mood)).slice(0, 10).map((t) => t.id),
    visibility: "public", created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    share_code: "NEONRUN", owner_name: "SonicWave Curated",
  },
  {
    id: "pl_chill_lounge", title: "Rainy Glass Lounge",
    description: "Warm jazz, acoustic guitars, and mellow lo-fi grooves for unwinding.",
    cover_url: ALL_TRACKS.find((t) => t.mood === "Relaxed")?.cover_sm_url || DEFAULT_TRACK.cover_sm_url,
    track_ids: ALL_TRACKS.filter((t) => ["Relaxed", "Romantic", "Sad"].includes(t.mood)).slice(0, 10).map((t) => t.id),
    visibility: "collaborative", created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    share_code: "LOUNGE9", owner_name: "Alex",
  },
];

const SEED_ROOMS: ListeningRoom[] = [
  {
    id: "room_midnight_lounge", invite_code: "WAVE01", name: "Midnight Synth & Focus",
    host_name: "Alex", is_public: true, track_id: DEFAULT_TRACK.id, is_playing: false,
    position_seconds: 0, updated_at: Date.now(), members: ["Alex", "Maya", "Rohan"],
    messages: [
      { id: "msg_1", sender: "Maya", content: "This mix is unreal for late-night coding!", reaction: "🔥", created_at: new Date(Date.now() - 420000).toISOString() },
      { id: "msg_2", sender: "Rohan", content: "Queueing the ambient cut next.", created_at: new Date(Date.now() - 180000).toISOString() },
    ],
  },
  {
    id: "room_study_hub", invite_code: "STUDY7", name: "Deep Study Acoustics",
    host_name: "Priya", is_public: true, track_id: ALL_TRACKS.find((t) => t.genre === "Classical")?.id || DEFAULT_TRACK.id,
    is_playing: false, position_seconds: 24, updated_at: Date.now(), members: ["Priya", "Daniel"],
    messages: [{ id: "msg_3", sender: "Priya", content: "Welcome! Pomodoro 50/10 session starting now.", created_at: new Date(Date.now() - 600000).toISOString() }],
  },
];

const SEED_NOTIFICATIONS: NotificationItem[] = [
  { id: "notif_1", title: "Your Discover Mix is ready", body: "Hybrid ML engine ranked fresh tracks based on your mood and genre profile.", created_at: new Date(Date.now() - 1800000).toISOString(), read: false, link: "/discover" },
  { id: "notif_2", title: `${ALL_TRACKS.length} verified playable tracks loaded`, body: "Stream full-length legal audio via Audius with zero preview cutoffs.", created_at: new Date(Date.now() - 7200000).toISOString(), read: false, link: "/search" },
  { id: "notif_3", title: "Listening Room Invite: WAVE01", body: "Join Midnight Synth & Focus for synchronized playback with friends.", created_at: new Date(Date.now() - 14400000).toISOString(), read: true, link: "/rooms" },
];

function simpleHash(input: string): string {
  let h = 5381;
  for (let i = 0; i < input.length; i++) h = (h * 33) ^ input.charCodeAt(i);
  return `sw_${(h >>> 0).toString(16)}`;
}

export const usePlayerStore = create<PlayerState>()(
  persist(
    (set, get) => ({
      currentTrackId: DEFAULT_TRACK.id, contextLabel: "PLAYING FROM ALBUM",
      isPlaying: false, isBuffering: false, currentTime: 0, duration: DEFAULT_TRACK.duration,
      volume: 0.72, isMuted: false, shuffle: false, repeat: "all", playbackRate: 1,
      queue: DEFAULT_QUEUE, audioError: null, seekRequest: null,

      theme: "dark", fullScreenOpen: false, eqOpen: false, queueOpen: false,
      smartPlaylistOpen: false, authModalOpen: false, onboardingOpen: false, upgradeModalOpen: false,
      visualizerMode: "bars", visualizerSensitivity: 1.2, eqPreset: "Normal", eqBands: [...EQ_PRESETS.Normal],
      toasts: [], user: DEMO_USER, registeredUsers: [],

      likedTrackIds: [DEFAULT_TRACK.id, ...ALL_TRACKS.slice(1, 5).map((t) => t.id)],
      savedAlbumIds: ALL_TRACKS.slice(0, 3).map((t) => t.album_id),
      followedArtistIds: ALL_TRACKS.slice(0, 4).map((t) => t.artist_id),
      playlists: SEED_PLAYLISTS, recentTrackIds: ALL_TRACKS.slice(0, 8).map((t) => t.id),
      recentSearches: ["ambient focus", "electronic", "piano study", "jazz"], skippedTrackIds: [],
      playbackEvents: [], rooms: SEED_ROOMS, activeRoomId: null, notifications: SEED_NOTIFICATIONS,

      playTrack: (trackId, contextLabel, newQueue) => {
        const track = getTrackById(trackId); if (!track) return;
        const st = get();
        const recent = [trackId, ...st.recentTrackIds.filter((id) => id !== trackId)].slice(0, 30);
        set({
          currentTrackId: trackId, contextLabel: contextLabel || "PLAYING FROM ALBUM",
          duration: track.duration, currentTime: 0, isPlaying: true, audioError: null, recentTrackIds: recent,
          queue: newQueue && newQueue.length ? newQueue : st.queue.includes(trackId) ? st.queue : [trackId, ...st.queue],
        });
        get().recordEvent(trackId, "play", 0);
      },
      togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying, audioError: null })),
      setPlaying: (isPlaying) => set({ isPlaying }),
      setBuffering: (isBuffering) => set({ isBuffering }),
      setProgress: (currentTime, duration) => set((s) => ({ currentTime, duration: duration && Number.isFinite(duration) && duration > 0 ? duration : s.duration })),
      requestSeek: (time) => set((s) => ({ currentTime: Math.max(0, Math.min(s.duration || 1, time)), seekRequest: { time, seq: (s.seekRequest?.seq ?? 0) + 1 } })),
      setAudioError: (audioError) => set({ audioError }),
      setVolume: (v) => set({ volume: Math.max(0, Math.min(1, v)), isMuted: v === 0 }),
      toggleMute: () => set((s) => ({ isMuted: !s.isMuted })),
      toggleShuffle: () => set((s) => ({ shuffle: !s.shuffle })),
      cycleRepeat: () => set((s) => ({ repeat: s.repeat === "off" ? "all" : s.repeat === "all" ? "one" : "off" })),
      setPlaybackRate: (playbackRate) => set({ playbackRate }),

      nextTrack: (fromEnded = false) => {
        const s = get();
        if (s.repeat === "one" && fromEnded) { s.requestSeek(0); set({ isPlaying: true }); return; }
        if (!fromEnded && s.currentTime < 18) {
          set({ skippedTrackIds: Array.from(new Set([s.currentTrackId, ...s.skippedTrackIds])).slice(0, 40) });
          s.recordEvent(s.currentTrackId, "skip", Math.floor(s.currentTime));
        }
        const q = s.queue.length ? s.queue : ALL_TRACKS.map((t) => t.id);
        const idx = q.indexOf(s.currentTrackId);
        let nextId: string;
        if (s.shuffle && q.length > 1) {
          const others = q.filter((id) => id !== s.currentTrackId);
          nextId = others[Math.floor(Math.random() * others.length)];
        } else if (idx >= 0 && idx < q.length - 1) nextId = q[idx + 1];
        else if (s.repeat === "all" || !fromEnded) nextId = q[0];
        else { set({ isPlaying: false }); return; }
        s.playTrack(nextId, s.contextLabel);
      },
      prevTrack: () => {
        const s = get();
        if (s.currentTime > 3) { s.requestSeek(0); return; }
        const q = s.queue.length ? s.queue : ALL_TRACKS.map((t) => t.id);
        const idx = q.indexOf(s.currentTrackId);
        s.playTrack(q[idx <= 0 ? q.length - 1 : idx - 1], s.contextLabel);
      },
      addToQueue: (trackId) => {
        const t = getTrackById(trackId); if (!t) return;
        set((s) => ({ queue: s.queue.includes(trackId) ? s.queue : [...s.queue, trackId] }));
        get().pushToast(`Added "${t.title}" to queue`, "success");
      },
      removeFromQueue: (index) => set((s) => ({ queue: s.queue.filter((_, i) => i !== index) })),
      reorderQueue: (fromIndex, toIndex) => set((s) => {
        const arr = [...s.queue]; const [moved] = arr.splice(fromIndex, 1); arr.splice(toIndex, 0, moved);
        return { queue: arr };
      }),
      clearQueue: () => set((s) => ({ queue: [s.currentTrackId] })),

      setTheme: (theme) => set({ theme }), setFullScreenOpen: (fullScreenOpen) => set({ fullScreenOpen }),
      setEqOpen: (eqOpen) => set({ eqOpen }), setQueueOpen: (queueOpen) => set({ queueOpen }),
      setSmartPlaylistOpen: (smartPlaylistOpen) => set({ smartPlaylistOpen }), setAuthModalOpen: (authModalOpen) => set({ authModalOpen }),
      setOnboardingOpen: (onboardingOpen) => set({ onboardingOpen }), setUpgradeModalOpen: (upgradeModalOpen) => set({ upgradeModalOpen }),
      setVisualizerMode: (visualizerMode) => set({ visualizerMode }), setVisualizerSensitivity: (visualizerSensitivity) => set({ visualizerSensitivity }),
      setEqPreset: (eqPreset) => set({ eqPreset, eqBands: [...(EQ_PRESETS[eqPreset] ?? EQ_PRESETS.Normal)] }),
      setEqBand: (index, value) => set((s) => { const next = [...s.eqBands]; next[index] = value; return { eqBands: next, eqPreset: "Custom" }; }),
      pushToast: (message, type = "info") => {
        const id = `tst_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        set((s) => ({ toasts: [...s.toasts.slice(-3), { id, message, type }] }));
        setTimeout(() => get().dismissToast(id), 3200);
      },
      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

      toggleLike: (trackId) => {
        const exists = get().likedTrackIds.includes(trackId);
        const t = getTrackById(trackId);
        set((s) => ({ likedTrackIds: exists ? s.likedTrackIds.filter((id) => id !== trackId) : [trackId, ...s.likedTrackIds] }));
        if (t) get().pushToast(exists ? `Removed from Liked Songs` : `Saved "${t.title}" to Liked Songs`, exists ? "info" : "success");
      },
      toggleSaveAlbum: (albumId) => set((s) => ({ savedAlbumIds: s.savedAlbumIds.includes(albumId) ? s.savedAlbumIds.filter((id) => id !== albumId) : [albumId, ...s.savedAlbumIds] })),
      toggleFollowArtist: (artistId) => {
        const exists = get().followedArtistIds.includes(artistId);
        set((s) => ({ followedArtistIds: exists ? s.followedArtistIds.filter((id) => id !== artistId) : [artistId, ...s.followedArtistIds] }));
        get().pushToast(exists ? "Unfollowed artist" : "Following artist", "success");
      },
      createPlaylist: ({ title, description = "", trackIds = [], visibility = "private", isSmart = false, prompt }) => {
        const cover = trackIds[0] ? getTrackById(trackIds[0])?.cover_sm_url : DEFAULT_TRACK.cover_sm_url;
        const pl: Playlist = {
          id: `pl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, title: title.trim() || "New Playlist",
          description, cover_url: cover, track_ids: Array.from(new Set(trackIds)), visibility,
          is_smart_generated: isSmart, generation_prompt: prompt, created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(), share_code: Math.random().toString(36).slice(2, 8).toUpperCase(),
          owner_name: get().user.name,
        };
        set((s) => ({ playlists: [pl, ...s.playlists] }));
        get().pushToast(`Created playlist "${pl.title}"`, "success");
        return pl;
      },
      updatePlaylist: (id, patch) => set((s) => ({ playlists: s.playlists.map((p) => (p.id === id ? { ...p, ...patch, updated_at: new Date().toISOString() } : p)) })),
      deletePlaylist: (id) => { set((s) => ({ playlists: s.playlists.filter((p) => p.id !== id) })); get().pushToast("Playlist deleted", "info"); },
      duplicatePlaylist: (id) => {
        const src = get().playlists.find((p) => p.id === id); if (!src) return;
        get().createPlaylist({ title: `${src.title} (Copy)`, description: src.description, trackIds: [...src.track_ids], visibility: "private" });
      },
      addTrackToPlaylist: (playlistId, trackId) => {
        const p = get().playlists.find((pl) => pl.id === playlistId); if (!p) return;
        if (p.track_ids.includes(trackId)) { get().pushToast("Track already in playlist", "info"); return; }
        set((s) => ({ playlists: s.playlists.map((pl) => (pl.id === playlistId ? { ...pl, track_ids: [...pl.track_ids, trackId], cover_url: pl.cover_url || getTrackById(trackId)?.cover_sm_url, updated_at: new Date().toISOString() } : pl)) }));
        get().pushToast(`Added to "${p.title}"`, "success");
      },
      removeTrackFromPlaylist: (playlistId, trackId) => set((s) => ({ playlists: s.playlists.map((pl) => (pl.id === playlistId ? { ...pl, track_ids: pl.track_ids.filter((id) => id !== trackId), updated_at: new Date().toISOString() } : pl)) })),
      reorderPlaylistTracks: (playlistId, fromIdx, toIdx) => set((s) => ({
        playlists: s.playlists.map((pl) => {
          if (pl.id !== playlistId) return pl;
          const next = [...pl.track_ids]; const [moved] = next.splice(fromIdx, 1); next.splice(toIdx, 0, moved);
          return { ...pl, track_ids: next, updated_at: new Date().toISOString() };
        }),
      })),
      addRecentSearch: (q) => {
        const clean = q.trim(); if (!clean) return;
        set((s) => ({ recentSearches: [clean, ...s.recentSearches.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 8) }));
      },
      clearRecentSearches: () => set({ recentSearches: [] }),
      recordEvent: (trackId, eventType, listenedSeconds) => {
        const t = getTrackById(trackId); if (!t) return;
        const ev: PlaybackEvent = {
          id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, track_id: trackId,
          artist_name: t.artist_name, genre: t.genre, mood: t.mood, event_type: eventType,
          listened_seconds: Math.max(0, Math.min(t.duration, Math.round(listenedSeconds))), timestamp: new Date().toISOString(),
        };
        set((s) => ({ playbackEvents: [ev, ...s.playbackEvents].slice(0, 400) }));
      },
      loginDemo: () => { set({ user: DEMO_USER, authModalOpen: false }); get().pushToast("Signed in as Alex (Demo Guest)", "success"); },
      registerLocal: (name, email, password) => {
        const cleanEmail = email.trim().toLowerCase();
        if (!name.trim() || !cleanEmail.includes("@") || password.length < 6) return { ok: false, error: "Provide valid name, email, and 6+ char password." };
        if (get().registeredUsers.some((u) => u.profile.email === cleanEmail)) return { ok: false, error: "Account already exists." };
        const profile: UserProfile = {
          id: `usr_${Date.now()}`, name: name.trim(), email: cleanEmail,
          username: cleanEmail.split("@")[0].replace(/[^a-z0-9_]/gi, "_").slice(0, 20),
          avatar_url: ALL_TRACKS[3]?.cover_sm_url || DEFAULT_TRACK.cover_sm_url, bio: "SonicWave listener.",
          role: "user", is_guest: false, onboarding_completed: false, favorite_genres: [], preferred_moods: [], favorite_artists: [],
        };
        set((s) => ({ registeredUsers: [...s.registeredUsers, { profile, passwordHash: simpleHash(password) }], user: profile, authModalOpen: false, onboardingOpen: true }));
        get().pushToast(`Welcome to SonicWave, ${profile.name}!`, "success");
        return { ok: true };
      },
      loginLocal: (email, password) => {
        const found = get().registeredUsers.find((u) => u.profile.email === email.trim().toLowerCase() && u.passwordHash === simpleHash(password));
        if (!found) return { ok: false, error: "Invalid credentials. Try Demo Mode." };
        set({ user: found.profile, authModalOpen: false }); get().pushToast(`Welcome back, ${found.profile.name}!`, "success");
        return { ok: true };
      },
      logout: () => { set({ user: DEMO_USER }); get().pushToast("Signed out — switched to Demo Guest", "info"); },
      updateProfile: (patch) => { set((s) => ({ user: { ...s.user, ...patch } })); get().pushToast("Profile updated", "success"); },
      completeOnboarding: (genres, moods, artists) => {
        set((s) => ({ user: { ...s.user, favorite_genres: genres, preferred_moods: moods, favorite_artists: artists, onboarding_completed: true }, onboardingOpen: false }));
        get().pushToast("Preferences saved — recommendations tuned!", "success");
      },
      deleteAccount: () => { set((s) => ({ registeredUsers: s.registeredUsers.filter((u) => u.profile.id !== s.user.id), user: DEMO_USER, likedTrackIds: [], playbackEvents: [] })); get().pushToast("Account removed.", "info"); },
      exportUserData: () => {
        const s = get();
        return JSON.stringify({ exported_at: new Date().toISOString(), profile: s.user, liked_track_ids: s.likedTrackIds, playlists: s.playlists, playback_events: s.playbackEvents }, null, 2);
      },
      createRoom: (name, isPublic = true) => {
        const s = get(); const code = Math.random().toString(36).slice(2, 8).toUpperCase();
        const room: ListeningRoom = {
          id: `room_${Date.now()}`, invite_code: code, name: name.trim() || "Listening Session", host_name: s.user.name,
          is_public: isPublic, track_id: s.currentTrackId, is_playing: s.isPlaying, position_seconds: Math.floor(s.currentTime),
          updated_at: Date.now(), members: [s.user.name],
          messages: [{ id: `msg_${Date.now()}`, sender: "SonicWave", content: `Room created! Share code ${code}.`, created_at: new Date().toISOString() }],
        };
        set({ rooms: [room, ...s.rooms], activeRoomId: room.id }); get().pushToast(`Room created (${code})`, "success");
        return room;
      },
      joinRoomByCode: (code) => {
        const room = get().rooms.find((r) => r.invite_code.toUpperCase() === code.trim().toUpperCase());
        if (!room) { get().pushToast("No room found with that code", "error"); return null; }
        set((s) => ({ activeRoomId: room.id, rooms: s.rooms.map((r) => (r.id === room.id ? { ...r, members: Array.from(new Set([...r.members, s.user.name])) } : r)) }));
        get().pushToast(`Joined "${room.name}"`, "success"); return room;
      },
      leaveRoom: (roomId) => set((s) => ({ activeRoomId: s.activeRoomId === roomId ? null : s.activeRoomId, rooms: s.rooms.map((r) => (r.id === roomId ? { ...r, members: r.members.filter((m) => m !== s.user.name) } : r)) })),
      syncRoomPlayback: (roomId, trackId, isPlaying, positionSeconds) => set((s) => ({ rooms: s.rooms.map((r) => (r.id === roomId ? { ...r, track_id: trackId, is_playing: isPlaying, position_seconds: positionSeconds, updated_at: Date.now() } : r)) })),
      sendRoomMessage: (roomId, content, reaction) => {
        const clean = content.trim().slice(0, 400); if (!clean && !reaction) return;
        const msg = { id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, sender: get().user.name, content: clean || reaction || "", reaction, created_at: new Date().toISOString() };
        set((s) => ({ rooms: s.rooms.map((r) => (r.id === roomId ? { ...r, messages: [...r.messages.slice(-80), msg] } : r)) }));
      },
      markAllNotificationsRead: () => set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
      markNotificationRead: (id) => set((s) => ({ notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
    }),
    {
      name: "sonicwave-store-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        theme: s.theme, volume: s.volume, shuffle: s.shuffle, repeat: s.repeat, eqPreset: s.eqPreset, eqBands: s.eqBands,
        user: s.user, registeredUsers: s.registeredUsers, likedTrackIds: s.likedTrackIds, savedAlbumIds: s.savedAlbumIds,
        followedArtistIds: s.followedArtistIds, playlists: s.playlists, recentTrackIds: s.recentTrackIds,
        recentSearches: s.recentSearches, skippedTrackIds: s.skippedTrackIds, playbackEvents: s.playbackEvents,
        rooms: s.rooms, notifications: s.notifications,
      }),
    }
  )
);
