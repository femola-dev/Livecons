import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { runIngestion } from "@/scripts/ingest";

const SUMMARY_PATH = path.join(process.cwd(), "db", "last-ingestion-summary.json");

export async function GET() {
  try {
    if (fs.existsSync(SUMMARY_PATH)) {
      const summary = JSON.parse(fs.readFileSync(SUMMARY_PATH, "utf-8"));
      return NextResponse.json({ summary });
    }
    return NextResponse.json({ summary: null });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST() {
  try {
    const summary = runIngestion();
    return NextResponse.json({ success: true, summary });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
