import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateSmartPlaylist } from "@/lib/recommendations";

const SmartSchema = z.object({
  prompt: z.string().min(3).max(300),
  duration_minutes: z.number().int().min(5).max(180).optional(),
  mood: z.string().optional(),
  genres: z.array(z.string()).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = SmartSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid prompt payload", issues: parsed.error.issues }, { status: 400 });
    }
    const p = parsed.data;
    const result = generateSmartPlaylist(p.prompt, p.duration_minutes, p.mood, p.genres);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Malformed JSON request" }, { status: 400 });
  }
}
