import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function formatCompactNumber(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
}

export function formatDurationLong(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m ${seconds % 60}s`;
}

export const MOODS = [
  { id: "Happy", label: "Happy", color: "#22e58b", icon: "sun" },
  { id: "Energetic", label: "Energetic", color: "#38bdf8", icon: "zap" },
  { id: "Calm", label: "Calm", color: "#2dd4bf", icon: "wind" },
  { id: "Focused", label: "Focused", color: "#818cf8", icon: "target" },
  { id: "Relaxed", label: "Relaxed", color: "#34d399", icon: "coffee" },
  { id: "Workout", label: "Workout", color: "#f97316", icon: "flame" },
  { id: "Sleep", label: "Sleep", color: "#a78bfa", icon: "moon" },
  { id: "Party", label: "Party", color: "#f43f5e", icon: "sparkles" },
  { id: "Romantic", label: "Romantic", color: "#ec4899", icon: "heart" },
  { id: "Travel", label: "Travel", color: "#0ea5e9", icon: "compass" },
  { id: "Motivated", label: "Motivated", color: "#eab308", icon: "trophy" },
  { id: "Sad", label: "Sad", color: "#64748b", icon: "cloud-rain" },
] as const;

export const EQ_FREQUENCIES = [60, 170, 350, 1000, 3000, 6000, 12000] as const;

export const EQ_PRESETS: Record<string, number[]> = {
  Normal: [0, 0, 0, 0, 0, 0, 0],
  "Bass Boost": [6, 5, 3, 0, -1, 0, 1],
  Vocal: [-2, -1, 1, 4, 4, 2, 0],
  Rock: [4, 3, 0, -1, 2, 4, 4],
  Classical: [3, 2, 0, 0, 1, 2, 3],
  Electronic: [5, 4, 1, -1, 2, 4, 5],
  Custom: [0, 0, 0, 0, 0, 0, 0],
};
