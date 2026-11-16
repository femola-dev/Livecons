"use client";

import { motion, useAnimationControls, useReducedMotion } from "motion/react";
import type { Variants } from "motion/react";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  type HTMLAttributes,
} from "react";
import { compilePart } from "@/lib/motion/compile";
import { RECIPES } from "@/lib/motion/recipes";
import type { MotionPart, MotionSpec } from "@/lib/motion/types";
import type { SemanticPath } from "@/lib/types";

/** The path fields the renderer needs. */
export type RenderPath = Pick<SemanticPath, "id" | "d" | "fill" | "stroke" | "strokeWidth" | "strokeLinecap" | "strokeLinejoin" | "fillRule">;

export interface LiveIconHandle {
  startAnimation: () => void;
  stopAnimation: () => void;
  /** Snap to rest, then play again — used by the tweak panel. */
  replay: () => void;
}

export interface LiveIconProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  paths: RenderPath[];
  viewBox?: string;
  spec: MotionSpec | null;
  size?: number;
  strokeWidth?: number;
  /** Slow playback for owner review, without changing the authored spec. */
  playbackRate?: number;
  /** Part to outline while it's being edited. */
  highlightPartId?: string | null;
  /** Shows the pivot point of the highlighted part. */
  showOrigin?: boolean;
}

// Motion builds `transform-origin` from originX/originY itself (a plain transformOrigin is
// overwritten), so the pivot goes through those. With transform-box: view-box, px values are
// viewBox units, so { x: 12, y: 2.75 } is the top of a 24px bell.
const originStyle = (part: MotionPart) => ({
  transformBox: "view-box" as const,
  originX: `${part.origin.x}px`,
  originY: `${part.origin.y}px`,
});

export const LiveIcon = forwardRef<LiveIconHandle, LiveIconProps>(function LiveIcon(
  {
    paths,
    viewBox = "0 0 24 24",
    spec,
    size = 28,
    strokeWidth,
    playbackRate = 1,
    highlightPartId = null,
    showOrigin = false,
    className,
    style,
    onMouseEnter,
    onMouseLeave,
    onClick,
    ...rest
  },
  ref
) {
  const controls = useAnimationControls();
  const reducedMotion = useReducedMotion() ?? false;
  const isControlled = useRef(false);
  const isActive = useRef(false);
  const replayFrame = useRef<number | null>(null);
  const cancelReplay = useCallback(() => {
    if (replayFrame.current !== null) cancelAnimationFrame(replayFrame.current);
    replayFrame.current = null;
  }, []);
  const trigger = spec?.trigger ?? "hover";
  const loop = trigger === "loop";

  const holds = useMemo(
    () => spec?.parts.some((p) => RECIPES[p.recipe].hold) ?? false,
    [spec]
  );

  const start = useCallback(() => {
    cancelReplay();
    isActive.current = true;
    controls.start("animate");
  }, [controls, cancelReplay]);

  const stop = useCallback(() => {
    cancelReplay();
    isActive.current = false;
    controls.start("normal");
  }, [controls, cancelReplay]);

  const replay = useCallback(() => {
    cancelReplay();
    controls.set("normal");
    isActive.current = true;
    // Next frame, so the reset is painted before the gesture restarts.
    replayFrame.current = requestAnimationFrame(() => {
      replayFrame.current = null;
      controls.start("animate");
    });
  }, [controls, cancelReplay]);

  useEffect(() => cancelReplay, [cancelReplay]);

  // A parent that holds a ref drives the icon (e.g. a whole gallery tile is the hover target).
  useImperativeHandle(ref, () => {
    isControlled.current = true;
    return { startAnimation: start, stopAnimation: stop, replay };
  }, [start, stop, replay]);

  useEffect(() => {
    cancelReplay();
    if (trigger === "loop" || trigger === "mount") start();
    else controls.set("normal");
  }, [trigger, spec, start, controls, cancelReplay]);

  const compiled = useMemo(() => {
    const out = new Map<string, Variants | null>();
    for (const part of spec?.parts ?? []) {
      out.set(
        part.id,
        compilePart(part, { loop, loopDelay: spec?.loopDelay, reducedMotion, playbackRate })
      );
    }
    return out;
  }, [spec, loop, reducedMotion, playbackRate]);

  const root = spec?.parts.find((p) => p.pathIds === "*") ?? null;
  const rootPathLevel = root ? RECIPES[root.recipe].pathLevel === true : false;
  const groups = (spec?.parts ?? []).filter((p) => p.pathIds !== "*");
  const claimed = new Set(groups.flatMap((g) => g.pathIds as string[]));
  const byId = new Map(paths.map((p) => [p.id, p]));

  const renderPath = (p: RenderPath, part: MotionPart | null) => {
    const variants =
      part && RECIPES[part.recipe].pathLevel ? compiled.get(part.id) ?? undefined : undefined;
    const sw = strokeWidth ?? p.strokeWidth ?? (p.stroke ? 1.5 : undefined);
    const common = {
      d: p.d,
      fill: p.fill || "none",
      stroke: p.stroke || (p.fill && p.fill !== "none" ? "none" : "currentColor"),
      strokeWidth: sw,
      strokeLinecap: p.strokeLinecap ?? "round",
      strokeLinejoin: p.strokeLinejoin ?? "round",
      fillRule: p.fillRule,
    };
    if (variants && part) {
      return (
        <motion.path
          key={p.id}
          {...common}
          variants={variants}
          initial="normal"
          animate={controls}
          style={originStyle(part)}
        />
      );
    }
    return <path key={p.id} {...common} />;
  };

  const renderGroup = (part: MotionPart) => {
    const pathLevel = RECIPES[part.recipe].pathLevel;
    const variants = pathLevel ? undefined : compiled.get(part.id) ?? undefined;
    const ids = part.pathIds as string[];
    const highlighted = highlightPartId === part.id;
    return (
      <motion.g
        key={part.id}
        variants={variants}
        initial="normal"
        animate={controls}
        style={{
          ...originStyle(part),
          color: highlighted ? "var(--live-highlight, #741de2)" : undefined,
        }}
      >
        {ids.map((id) => byId.get(id)).map((p) => (p ? renderPath(p, part) : null))}
      </motion.g>
    );
  };

  const highlightedPart = spec?.parts.find((p) => p.id === highlightPartId) ?? null;

  return (
    <div
      className={className}
      style={{ display: "inline-flex", width: size, height: size, ...style }}
      onMouseEnter={(e) => {
        if (!isControlled.current && trigger === "hover") start();
        onMouseEnter?.(e);
      }}
      onMouseLeave={(e) => {
        if (!isControlled.current && trigger === "hover") stop();
        onMouseLeave?.(e);
      }}
      onClick={(e) => {
        if (!isControlled.current && trigger === "click") {
          if (holds && isActive.current) stop();
          else replay();
        }
        onClick?.(e);
      }}
      {...rest}
    >
      <svg
        viewBox={viewBox}
        width={size}
        height={size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ overflow: "visible" }}
      >
        <motion.g
          variants={root && !rootPathLevel ? compiled.get(root.id) ?? undefined : undefined}
          initial="normal"
          animate={controls}
          style={root ? originStyle(root) : undefined}
        >
          {groups.map(renderGroup)}
          {paths
            .filter((p) => !claimed.has(p.id))
            .map((p) => renderPath(p, rootPathLevel ? root : null))}
        </motion.g>
        {showOrigin && highlightedPart && (
          <circle
            cx={highlightedPart.origin.x}
            cy={highlightedPart.origin.y}
            r={0.9}
            fill="var(--live-highlight, #741de2)"
            stroke="var(--live-origin-ring, #ffffff)"
            strokeWidth={0.4}
          />
        )}
      </svg>
    </div>
  );
});
