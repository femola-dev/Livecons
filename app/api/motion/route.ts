import { NextResponse } from "next/server";
import { saveSpec } from "@/lib/motion/store";
import type { MotionSpec } from "@/lib/motion/types";

/** Owner mode: saving changes an icon's default motion, so it only works in local dev. */
const ownerMode =process.env.NODE_ENV === "development";

export async function POST(req: Request) {
  if (!ownerMode) {
    return NextResponse.json({ error: "Saving is only available in owner mode." }, { status: 403 });
  }
  const spec = (await req.json()) as MotionSpec;
  if (spec?.version !== 1 || !spec.iconId || !Array.isArray(spec.parts)) {
    return NextResponse.json({ error: "Not a MotionSpec." }, { status: 400 });
  }
  // "reviewed" = approved as-is on the contact sheet; anything edited and saved becomes "custom".
  const status = spec.status === "reviewed" ? "reviewed" : "custom";
  saveSpec({ ...spec, status, updatedAt: new Date().toISOString() });
  return NextResponse.json({ ok: true });
}
