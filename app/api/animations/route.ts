import { NextResponse } from "next/server";
import { getAllAnimations } from "@/lib/db";

/**
 * Legacy per-icon animation configs (db/animations-registry.json).
 * /api/icons used to attach these as `animation`; it now attaches motion specs instead.
 * The early gallery UIs preserved in components/layouts/history still read this shape.
 */
export async function GET() {
  try {
    return NextResponse.json({ animations: getAllAnimations() });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
