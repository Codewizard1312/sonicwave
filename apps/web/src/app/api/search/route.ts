import { NextRequest, NextResponse } from "next/server";
import { searchCatalog } from "@/lib/catalog";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const genre = searchParams.get("genre") || undefined;
  const mood = searchParams.get("mood") || undefined;
  const result = searchCatalog(q, { genre, mood });
  return NextResponse.json({ query: q, ...result });
}
