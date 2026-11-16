import { NextResponse } from "next/server";
import { getAllAnimations } from "@/lib/db";

/** Legacy per-icon animation configs, still read by the early UIs in components/history. */
export async function GET() {
  try {
    return NextResponse.json({ animations: getAllAnimations() });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
