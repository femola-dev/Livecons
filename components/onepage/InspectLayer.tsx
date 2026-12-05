"use client";

import React, { useMemo, useRef, useState } from "react";
import { boundsOf, friendlyLabel, isStroke, pathIdsOf, type PathLike } from "@/lib/motion/edit";
import { measurePath } from "@/lib/motion/geometry";
import type { MotionPart, Point } from "@/lib/motion/types";

type InspectPath = PathLike & { strokeWidth?: number };

const round = (n: number) => Math.round(n * 20) / 20;

/**
 * Pick-a-stroke layer drawn over the stage icon at rest: hover outlines a stroke, click picks it,
 * and the selected part's pivot is a dot you can drag (or nudge with the arrow keys).
 */
export function InspectLayer({ paths, viewBox, size, lined, strokeWidth, part, picked, onPick, onOrigin }: {
  paths: InspectPath[];
  viewBox: string;
  size: number;
  lined: boolean;
  strokeWidth?: number;
  part: MotionPart | null;
  picked: string | null;
  onPick: (path: InspectPath) => void;
  onOrigin: (point: Point) => void;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [vx, vy, vw, vh] = viewBox.split(/[\s,]+/).map(Number);

  // Small shapes sit on top, so a detail inside a frame stays pickable.
  const ordered = useMemo(
    () => [...paths].sort((a, b) => measurePath(b.id, b.d).bounds.area - measurePath(a.id, a.d).bounds.area),
    [paths]
  );
  const partIds = part ? pathIdsOf(part, paths) : [];
  const box = part ? boundsOf(partIds, paths) : null;
  const widthOf = (p: InspectPath) => strokeWidth ?? p.strokeWidth ?? 1.5;
  const hovered = paths.find((p) => p.id === hover) ?? null;
  const pickedPath = paths.find((p) => p.id === picked) ?? null;

  const toView = (e: React.PointerEvent): Point | null => {
    const ctm = svg.current?.getScreenCTM();
    if (!ctm) return null;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    const pad = vw * 0.25;
    return { x: round(Math.min(vx + vw + pad, Math.max(vx - pad, pt.x))), y: round(Math.min(vy + vh + pad, Math.max(vy - pad, pt.y))) };
  };

  const outline = (p: InspectPath, strong: boolean) =>
    isStroke(p, lined) ? (
      <g key={`o-${p.id}-${strong}`}>
        <path d={p.d} fill="none" stroke="currentColor" strokeOpacity={strong ? 0.22 : 0.14} strokeWidth={widthOf(p) + 2.2} strokeLinecap="round" strokeLinejoin="round" />
        <path d={p.d} fill="none" stroke="currentColor" strokeWidth={widthOf(p)} strokeLinecap="round" strokeLinejoin="round" />
      </g>
    ) : (
      <path key={`o-${p.id}-${strong}`} d={p.d} fill="currentColor" fillOpacity={strong ? 0.4 : 0.28} fillRule="evenodd" stroke="currentColor" strokeWidth={1} vectorEffect="non-scaling-stroke" />
    );

  return (
    <svg ref={svg} viewBox={viewBox} width={size} height={size} aria-hidden={false} role="group" aria-label="Pick a stroke"
      className="pointer-events-none absolute left-1/2 top-1/2 z-[2] -translate-x-1/2 -translate-y-1/2 text-fg-accent" style={{ overflow: "visible" }}>
      {/* The selected part's extent */}
      {box && (
        <rect x={box.minX - 0.6} y={box.minY - 0.6} width={box.w + 1.2} height={box.h + 1.2} rx={0.8}
          fill="none" stroke="currentColor" strokeWidth={1} strokeDasharray="4 3" vectorEffect="non-scaling-stroke" opacity={0.7} />
      )}
      {pickedPath && pickedPath.id !== hover && outline(pickedPath, false)}
      {hovered && !dragging && outline(hovered, true)}

      {/* Hit targets, wider than the artwork so thin strokes are easy to catch */}
      {ordered.map((p) => {
        const stroke = isStroke(p, lined);
        return (
          <path key={p.id} d={p.d} fill={stroke ? "none" : "transparent"} stroke="transparent" strokeWidth={Math.max(widthOf(p) + 1.6, 2.6)}
            strokeLinecap="round" strokeLinejoin="round" pointerEvents={stroke ? "stroke" : "all"} style={{ cursor: "crosshair" }}
            onPointerEnter={() => setHover(p.id)} onPointerLeave={() => setHover((h) => (h === p.id ? null : h))}
            onClick={(e) => { e.stopPropagation(); onPick(p); }}>
            <title>{friendlyLabel(p.label)}</title>
          </path>
        );
      })}

      {/* Pivot */}
      {part && (
        <g transform={`translate(${part.origin.x} ${part.origin.y})`}>
          <line x1={-1.6} x2={1.6} y1={0} y2={0} stroke="currentColor" strokeWidth={1} vectorEffect="non-scaling-stroke" opacity={0.6} />
          <line x1={0} x2={0} y1={-1.6} y2={1.6} stroke="currentColor" strokeWidth={1} vectorEffect="non-scaling-stroke" opacity={0.6} />
          <circle r={0.7} fill="currentColor" stroke="var(--lc-bg-app, #fff)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
          <circle r={1.8} fill="transparent" pointerEvents="all" tabIndex={0} role="slider" aria-label={`${friendlyLabel(part.label)} pivot`}
            aria-valuetext={`x ${part.origin.x}, y ${part.origin.y}`}
            className="outline-none focus-visible:[stroke:currentColor] focus-visible:[stroke-width:1px]"
            style={{ cursor: dragging ? "grabbing" : "grab", touchAction: "none" }}
            onPointerDown={(e) => { e.stopPropagation(); (e.currentTarget as Element).setPointerCapture(e.pointerId); setDragging(true); }}
            onPointerMove={(e) => { if (!dragging) return; const p = toView(e); if (p) onOrigin(p); }}
            onPointerUp={(e) => { (e.currentTarget as Element).releasePointerCapture(e.pointerId); setDragging(false); }}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              const step = e.shiftKey ? 1 : 0.25;
              const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
              if (!d) return;
              e.preventDefault(); e.stopPropagation();
              onOrigin({ x: round(part.origin.x + d[0]), y: round(part.origin.y + d[1]) });
            }}>
            <title>Drag to move the pivot</title>
          </circle>
        </g>
      )}
    </svg>
  );
}
