import { NextResponse } from "next/server";
import { getAllIcons, getAllAnimations, getAllLibraries } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const query = searchParams.get("query")?.toLowerCase().trim();
    const variant = searchParams.get("variant") as "Lined" | "Filled" | null;

    let icons = getAllIcons();
    const animations = getAllAnimations();
    const libraries = getAllLibraries();

    if (category && category !== "All") {
      icons = icons.filter((i) => i.category.toLowerCase() === category.toLowerCase());
    }

    if (query) {
      icons = icons.filter(
        (i) =>
          i.name.toLowerCase().includes(query) ||
          i.category.toLowerCase().includes(query) ||
          (i.tags && i.tags.some((t) => t.toLowerCase().includes(query)))
      );
    }

    if (variant) {
      icons = icons.filter((i) => Boolean(i.variants[variant]));
    }

    // Attach animation configs
    const enriched = icons.map((icon) => ({
      ...icon,
      animation: animations[icon.id] || null,
    }));

    return NextResponse.json({
      icons: enriched,
      total: enriched.length,
      libraries,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
