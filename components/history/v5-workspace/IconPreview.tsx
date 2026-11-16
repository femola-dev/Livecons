"use client";

import { useEffect, useRef } from "react";
import { Play } from "@/components/ui/brand-icons";
import type { IconMetadata, IconVariant } from "@/lib/types";
import type { MotionSpec } from "@/lib/motion/types";
import { LiveIcon, type LiveIconHandle } from "@/components/icon/LiveIcon";
import { Button } from "@/components/ui/Button";


export function IconPreview({ icon, variant, spec, size, stroke, color, paused, highlight }: {
  icon: IconMetadata; variant: IconVariant; spec: MotionSpec | null; size: number; stroke: number;
  color: string; paused: boolean; highlight: string | null;
}) {
  const ref = useRef<LiveIconHandle>(null);
  const play = () => {
    if (paused) return;
    ref.current?.replay();
  };
  useEffect(() => {
    if (paused) ref.current?.stopAnimation();
    else if (spec?.trigger === "loop") ref.current?.startAnimation();
    else if (spec?.trigger === "mount") play();
    else ref.current?.stopAnimation();
  }, [spec, paused]);
  const data = icon.variants[variant]!;
  return (
    <div className="wv1-workspace-preview canvas-dots relative flex h-[210px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line"
      onMouseEnter={() => { if (spec?.trigger === "hover") play(); }} onMouseLeave={() => { if (spec?.trigger === "hover") ref.current?.stopAnimation(); }}>
      <span className="absolute left-3 top-3 rounded-md border border-line bg-app px-2 py-1 font-mono text-[10px] text-fg-muted">PREVIEW · 3×</span>
      <button type="button" aria-label={`Preview ${icon.name} animation`} onClick={play} className="rounded-lg p-5 focus-visible:outline-none focus-visible:ring-2" style={{ color }}>
        <LiveIcon ref={ref} paths={data.paths} viewBox={data.viewBox} spec={spec} size={size * 3} strokeWidth={variant === "Lined" ? stroke : undefined} highlightPartId={highlight} />
      </button>
      <span className="absolute bottom-3 left-3 font-mono text-[10px] text-fg-muted">{size} × {size} px</span>
      <Button variant="ghost" iconOnly aria-label="Replay animation" onClick={play} disabled={paused || !spec} className="absolute bottom-1 right-1"><Play size={14} /></Button>
    </div>
  );
}

