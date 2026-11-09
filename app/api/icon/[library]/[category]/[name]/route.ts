import { NextResponse } from "next/server";
import { getIconById, saveSingleAnimation, getAllIcons, saveAllIcons } from "@/lib/db";
import { IconAnimationConfig } from "@/lib/types";

interface Params {
  params: {
    library: string;
    category: string;
    name: string;
  };
}

export async function GET(request: Request, { params }: Params) {
  try {
    const { library, category, name } = params;
    const decodedCategory = decodeURIComponent(category);
    const decodedName = decodeURIComponent(name);
    const iconId = `${library}/${decodedCategory}/${decodedName}`;

    const { icon, animation } = getIconById(iconId);

    if (!icon) {
      return NextResponse.json({ error: "Icon not found" }, { status: 404 });
    }

    return NextResponse.json({ icon, animation });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: Params) {
  try {
    const { library, category, name } = params;
    const decodedCategory = decodeURIComponent(category);
    const decodedName = decodeURIComponent(name);
    const iconId = `${library}/${decodedCategory}/${decodedName}`;

    const body = await request.json();

    // Check if updating path labels
    if (body.updatedPaths && body.variant) {
      const allIcons = getAllIcons();
      const targetIcon = allIcons.find((i) => i.id === iconId);
      if (targetIcon && targetIcon.variants[body.variant as "Lined" | "Filled"]) {
        targetIcon.variants[body.variant as "Lined" | "Filled"]!.paths = body.updatedPaths;
        targetIcon.updatedAt = new Date().toISOString();
        saveAllIcons(allIcons);
      }
    }

    // Save animation configuration
    if (body.animation) {
      const animConfig: IconAnimationConfig = {
        iconId,
        library,
        category: decodedCategory,
        name: decodedName,
        updatedAt: new Date().toISOString(),
        variants: body.animation.variants,
      };
      saveSingleAnimation(animConfig);
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
