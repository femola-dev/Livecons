import { getAllIcons } from "@/lib/db";
import { loadSpec } from "@/lib/motion/store";
import type { IconStyle, MotionSpec } from "@/lib/motion/types";
import { ReviewSheet, type ReviewItem } from "@/components/review/ReviewSheet";

export const dynamic = "force-dynamic";
export const metadata = { title: "Motion Review — Livecons" };

const STYLES: IconStyle[] = ["Lined", "Filled"];

export default function ReviewPage() {
  const items: ReviewItem[] = [];
  const specs: Record<string, MotionSpec> = {};

  for (const icon of getAllIcons()) {
    for (const variant of STYLES) {
      const data = icon.variants[variant];
      const spec = data && loadSpec(icon.id, variant);
      if (!data || !spec) continue;
      const key = `${icon.id}:${variant}`;
      specs[key] = spec;
      items.push({
        key,
        id: icon.id,
        name: icon.name,
        category: icon.category,
        variant,
        viewBox: data.viewBox,
        paths: data.paths.map(({ id, d, fill, stroke, strokeWidth }) => ({ id, d, fill, stroke, strokeWidth })),
      });
    }
  }

  items.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
  return <ReviewSheet items={items} initialSpecs={specs} ownerMode={process.env.NODE_ENV === "development"} />;
}
