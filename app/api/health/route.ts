import { NextResponse } from "next/server";
import { ensureCollections } from "@/lib/astra";

export const runtime = "nodejs";

export async function GET() {
  try {
    await ensureCollections();
    return NextResponse.json({
      ok: true,
      service: "knots-ai",
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
