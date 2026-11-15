import { NextResponse } from "next/server";
import { getAllLibraries } from "@/lib/db";
import { commitImport, ImportError, prepareImport } from "@/lib/import/packs";
import { IMPORT_LIMITS } from "@/lib/import/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ libraries: getAllLibraries(), enabled: process.env.NODE_ENV === "development" });
}

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") return NextResponse.json({ error: "Import packs in your local development workspace to save them to the library." }, { status: 403 });
  const reader = request.body?.getReader();
  if (!reader) return NextResponse.json({ error: "Choose SVG files to import." }, { status: 400 });
  try {
    const chunks: Uint8Array[] = [];
    let bytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > IMPORT_LIMITS.totalBytes + 2 * 1024 * 1024) {
        await reader.cancel();
        throw new ImportError("This upload is too large. Import up to 10 MB at a time.", 413);
      }
      chunks.push(value);
    }
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (body.action !== "preview" && body.action !== "import") throw new ImportError("Choose preview or import.");
    if (body.action === "preview") return NextResponse.json({ preview: prepareImport(body).preview });
    return NextResponse.json({ result: commitImport(body) });
  } catch (error) {
    const status = error instanceof ImportError ? error.status : error instanceof SyntaxError ? 400 : 500;
    return NextResponse.json({ error: status === 500 ? "The pack could not be saved. Please try again." : (error as Error).message }, { status });
  } finally { reader.releaseLock(); }
}
