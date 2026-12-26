"use client";

import React from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ListMusic, Radio, Trash2, X } from "lucide-react";
import { getTrackById } from "@/lib/catalog";
import { formatTime, cn } from "@/lib/utils";
import { usePlayerStore } from "@/store/usePlayerStore";

export function QueueDrawer() {
  const open = usePlayerStore((s) => s.queueOpen);
  const queue = usePlayerStore((s) => s.queue);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const setOpen = usePlayerStore((s) => s.setQueueOpen);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const removeFromQueue = usePlayerStore((s) => s.removeFromQueue);
  const reorderQueue = usePlayerStore((s) => s.reorderQueue);
  const clearQueue = usePlayerStore((s) => s.clearQueue);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[75] flex justify-end bg-black/50 backdrop-blur-sm">
      <div className="glass-hero flex h-full w-full max-w-md flex-col border-l border-white/15 p-5">
        <div className="flex items-center justify-between pb-4">
          <div className="flex items-center gap-2">
            <ListMusic className="h-5 w-5 text-[#22e58b]" />
            <h3 className="text-lg font-bold text-white">Playback Queue ({queue.length})</h3>
          </div>
          <button onClick={() => setOpen(false)} className="rounded-full p-1.5 text-slate-300 hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>

        <Link
          href="/rooms"
          onClick={() => setOpen(false)}
          className="mb-4 flex items-center justify-between rounded-2xl border border-[#22e58b]/25 bg-[#22e58b]/10 px-4 py-3 text-sm text-[#4ade80] transition hover:bg-[#22e58b]/15"
        >
          <span className="flex items-center gap-2 font-semibold">
            <Radio className="h-4 w-4" /> Listen Together in Rooms
          </span>
          <span className="text-xs">Live Sync →</span>
        </Link>

        <div className="flex-1 space-y-2 overflow-y-auto pr-1">
          {queue.map((id, idx) => {
            const t = getTrackById(id);
            if (!t) return null;
            const active = id === currentTrackId;
            return (
              <div
                key={`${id}_${idx}`}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-2 transition",
                  active ? "border-[#22e58b]/40 bg-[#22e58b]/10" : "border-white/5 bg-white/[0.03] hover:bg-white/[0.07]"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.cover_sm_url} alt={t.title} className="h-10 w-10 rounded-lg object-cover" />
                <button onClick={() => playTrack(t.id, "PLAYING FROM QUEUE")} className="min-w-0 flex-1 text-left">
                  <p className={cn("truncate text-sm font-medium", active ? "text-[#4ade80]" : "text-white")}>{t.title}</p>
                  <p className="truncate text-xs text-slate-400">{t.artist_name} · {formatTime(t.duration)}</p>
                </button>
                <div className="flex items-center gap-0.5 text-slate-400">
                  <button disabled={idx === 0} onClick={() => reorderQueue(idx, idx - 1)} className="rounded p-1 hover:bg-white/10 disabled:opacity-30" aria-label="Move up">
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button disabled={idx === queue.length - 1} onClick={() => reorderQueue(idx, idx + 1)} className="rounded p-1 hover:bg-white/10 disabled:opacity-30" aria-label="Move down">
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => removeFromQueue(idx)} className="rounded p-1 hover:bg-white/10 hover:text-rose-400" aria-label="Remove">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <button
          onClick={clearQueue}
          className="mt-4 w-full rounded-xl border border-white/15 bg-white/[0.05] py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
        >
          Clear Upcoming Queue
        </button>
      </div>
    </div>
  );
}
