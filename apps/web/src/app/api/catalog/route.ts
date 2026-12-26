import { NextRequest, NextResponse } from "next/server";
import { ALL_TRACKS, catalog } from "@/lib/catalog";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const genre = searchParams.get("genre");
  const mood = searchParams.get("mood");
  const limit = Math.min(200, Math.max(1, Number(searchParams.get("limit") || 50)));
  const offset = Math.max(0, Number(searchParams.get("offset") || 0));

  let items = ALL_TRACKS;
  if (genre && genre !== "All") items = items.filter((t) => t.genre.toLowerCase() === genre.toLowerCase());
  if (mood && mood !== "All") items = items.filter((t) => t.mood.toLowerCase() === mood.toLowerCase());

  return NextResponse.json({
    total: items.length,
    offset,
    limit,
    genres: catalog.genres,
    moods: catalog.moods,
    items: items.slice(offset, offset + limit),
  });
}
