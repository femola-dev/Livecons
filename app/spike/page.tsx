import { getAllIcons } from "@/lib/db";
import { loadSpec } from "@/lib/motion/store";
import type { IconStyle } from "@/lib/motion/types";
import { SpikeStudio, type SpikeIcon } from "@/components/spike/SpikeStudio";

export const dynamic = "force-dynamic";

const NAMES = ["Alarm Bell", "Settings Gear", "Arrow Up", "Heart", "Checkmark (Circle)"];
const STYLES: IconStyle[] = ["Lined", "Filled"];

export default function SpikePage() {
  const icons = getAllIcons();
  const items: SpikeIcon[] = [];

  for (const variant of STYLES) {
    for (const name of NAMES) {
      const id = `livecons/Interface/${name}`;
      const data = icons.find((i) => i.id === id)?.variants[variant];
      const spec = loadSpec(id, variant);
      if (!data || !spec) continue;
      items.push({
        key: `${id}:${variant}`,
        name,
        variant,
        viewBox: data.viewBox,
        // Only what the renderer needs; drops raw SVG strings and bboxes from the payload.
        paths: data.paths.map(({ id, d, fill, stroke, strokeWidth, label, role, confidence }) => ({
          id,
          d,
          fill,
          stroke,
          strokeWidth,
          label,
          role,
          confidence,
        })),
        spec,
      });
    }
  }

  return <SpikeStudio items={items} ownerMode={process.env.NODE_ENV === "development"} />;
}
