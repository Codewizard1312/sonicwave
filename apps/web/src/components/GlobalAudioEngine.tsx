"use client";

import React, { useEffect, useRef, useState } from "react";
import { getTrackById } from "@/lib/catalog";
import { audioEngine } from "@/lib/audioEngine";
import { usePlayerStore } from "@/store/usePlayerStore";

export function GlobalAudioEngine() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [useCors, setUseCors] = useState(true);
  const lastTrackIdRef = useRef<string | null>(null);
  const lastSeqRef = useRef<number>(0);

  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const playbackRate = usePlayerStore((s) => s.playbackRate);
  const seekRequest = usePlayerStore((s) => s.seekRequest);
  const eqBands = usePlayerStore((s) => s.eqBands);

  const track = getTrackById(currentTrackId);

  // Attach Web Audio EQ & FFT bands
  useEffect(() => {
    audioEngine.setEqBands(eqBands);
  }, [eqBands]);

  // Volume & rate sync
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.volume = isMuted ? 0 : volume;
    el.playbackRate = playbackRate;
  }, [volume, isMuted, playbackRate]);

  // Track source switching
  useEffect(() => {
    const el = audioRef.current;
    if (!el || !track) return;
    if (lastTrackIdRef.current !== track.id) {
      lastTrackIdRef.current = track.id;
      el.src = track.audio_url;
      el.load();
      if (isPlaying) {
        audioEngine.attach(el, usePlayerStore.getState().eqBands);
        el.play().catch(() => {
          // Autoplay blocked or transient network issue
          usePlayerStore.getState().setPlaying(false);
        });
      }
    }
  }, [track, isPlaying]);

  // Play/Pause sync
  useEffect(() => {
    const el = audioRef.current;
    if (!el || !track) return;
    if (!el.src) {
      el.src = track.audio_url;
      lastTrackIdRef.current = track.id;
    }
    if (isPlaying) {
      if (useCors) audioEngine.attach(el, usePlayerStore.getState().eqBands);
      el.play().catch((err: Error) => {
        if (err?.name === "NotAllowedError") {
          usePlayerStore.getState().setPlaying(false);
          usePlayerStore.getState().pushToast("Click Play to start audio (browser autoplay policy).", "info");
        }
      });
    } else {
      el.pause();
    }
  }, [isPlaying, track, useCors]);

  // Seek sync
  useEffect(() => {
    const el = audioRef.current;
    if (!el || !seekRequest || seekRequest.seq === lastSeqRef.current) return;
    lastSeqRef.current = seekRequest.seq;
    if (Number.isFinite(seekRequest.time)) {
      try {
        el.currentTime = seekRequest.time;
      } catch {
        // Seek before metadata ready
      }
    }
  }, [seekRequest]);

  // Media Session API
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator) || !track) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist_name,
        album: track.album_title,
        artwork: [{ src: track.cover_url, sizes: "512x512", type: "image/jpeg" }],
      });
      navigator.mediaSession.setActionHandler("play", () => usePlayerStore.getState().setPlaying(true));
      navigator.mediaSession.setActionHandler("pause", () => usePlayerStore.getState().setPlaying(false));
      navigator.mediaSession.setActionHandler("previoustrack", () => usePlayerStore.getState().prevTrack());
      navigator.mediaSession.setActionHandler("nexttrack", () => usePlayerStore.getState().nextTrack());
      navigator.mediaSession.setActionHandler("seekto", (d) => {
        if (typeof d.seekTime === "number") usePlayerStore.getState().requestSeek(d.seekTime);
      });
    } catch {
      // Unsupported mediaSession action
    }
  }, [track]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space") {
        e.preventDefault();
        usePlayerStore.getState().togglePlay();
      } else if (e.key.toLowerCase() === "m") {
        usePlayerStore.getState().toggleMute();
      } else if (e.key.toLowerCase() === "f") {
        usePlayerStore.getState().setFullScreenOpen(!usePlayerStore.getState().fullScreenOpen);
      } else if (e.key === "ArrowRight") {
        const s = usePlayerStore.getState();
        s.requestSeek(Math.min(s.duration, s.currentTime + 5));
      } else if (e.key === "ArrowLeft") {
        const s = usePlayerStore.getState();
        s.requestSeek(Math.max(0, s.currentTime - 5));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <audio
      ref={audioRef}
      crossOrigin={useCors ? "anonymous" : undefined}
      preload="metadata"
      onTimeUpdate={(e) => {
        const el = e.currentTarget;
        usePlayerStore.getState().setProgress(el.currentTime, el.duration || track?.duration);
      }}
      onLoadedMetadata={(e) => {
        const el = e.currentTarget;
        if (el.duration && Number.isFinite(el.duration)) {
          usePlayerStore.getState().setProgress(el.currentTime, el.duration);
        }
      }}
      onWaiting={() => usePlayerStore.getState().setBuffering(true)}
      onCanPlay={() => usePlayerStore.getState().setBuffering(false)}
      onPlaying={() => {
        usePlayerStore.getState().setBuffering(false);
        usePlayerStore.getState().setAudioError(null);
      }}
      onEnded={() => {
        const st = usePlayerStore.getState();
        st.recordEvent(st.currentTrackId, "complete", Math.floor(st.duration));
        st.nextTrack(true);
      }}
      onError={() => {
        const el = audioRef.current;
        if (useCors) {
          // Retry once without CORS attribute if a mirror omits ACAO header
          setUseCors(false);
          if (el && track) {
            el.src = track.audio_url;
            el.load();
            if (usePlayerStore.getState().isPlaying) el.play().catch(() => {});
          }
          return;
        }
        usePlayerStore.getState().setBuffering(false);
        usePlayerStore.getState().setAudioError("Stream temporarily unavailable. Skipping or retry.");
        usePlayerStore.getState().pushToast("Stream unreachable — try next track or retry.", "error");
      }}
    />
  );
}
