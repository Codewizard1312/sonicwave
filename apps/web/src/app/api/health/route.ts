import { NextResponse } from "next/server";
import { catalog, mlMetrics } from "@/lib/catalog";
import { isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  return NextResponse.json({
    status: "healthy",
    service: "sonicwave-web-api",
    timestamp: new Date().toISOString(),
    catalog: {
      source: catalog.source,
      total_tracks: catalog.total_tracks,
      total_artists: catalog.total_artists,
      total_albums: catalog.total_albums,
    },
    integrations: {
      supabase_configured: isSupabaseConfigured,
      fastapi_url_configured: Boolean(process.env.SONICWAVE_API_URL),
      ml_model_version: "hybrid-v1",
      ml_models_evaluated: mlMetrics.models.length,
    },
  });
}
