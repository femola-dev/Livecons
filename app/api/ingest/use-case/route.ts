import { NextResponse } from "next/server";
import { renameUseCase } from "@/lib/import/categories";
import { ImportError } from "@/lib/import/packs";

export const runtime = "nodejs";
export async function PATCH(request: Request) {
  if (process.env.NODE_ENV !== "development") return NextResponse.json({ error: "Renaming is available in the local development workspace." }, { status: 403 });
  try {
    const text = await request.text();
    if (text.length > 2048) throw new ImportError("The use-case name is too long.");
    const body = JSON.parse(text);
    if (!body || typeof body.libraryId !== "string" || typeof body.category !== "string" || typeof body.name !== "string") throw new ImportError("Choose a pack, use case and new name.");
    return NextResponse.json(renameUseCase(body));
  } catch (error) {
    return NextResponse.json({ error: error instanceof ImportError ? error.message : "Couldn’t rename this use case. Try again." }, { status: error instanceof ImportError ? error.status : 500 });
  }
}
