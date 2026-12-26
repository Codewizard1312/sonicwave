import { NextResponse } from "next/server";
import { mlMetrics } from "@/lib/catalog";

export async function GET() {
  return NextResponse.json(mlMetrics);
}
