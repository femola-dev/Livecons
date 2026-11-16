"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Copy, RotateCw, SearchX, SlidersHorizontal } from "@/components/ui/brand-icons";
import type { IconMetadata, IconVariant } from "@/lib/types";
import type { IconMotion, MotionSpec } from "@/lib/motion/types";
import { RECIPES } from "@/lib/motion/recipes";
import { LiveIcon, type LiveIconHandle } from "@/components/icon/LiveIcon";
import { generateSpecComponent } from "@/lib/codegen/spec";
import { cn } from "@/lib/utils/cn";
import { Button, buttonClass } from "@/components/ui/Button";
import { Chip, Segmented } from "@/components/ui/Controls";
import { Badge, EmptyState } from "@/components/ui/Display";
import { detailUrl, type Gallery, type TriggerFilter } from "@/components/gallery/useGallery";

/* ------------------------------------------------------------ filters */

export function StyleSwitch({ g, className }: { g: Gallery; className?: string }) {
  return (
    <Segmented
      label="Icon style"
      size="sm"
      value={g.variant}
      onChange={g.setVariant}
      options={[
        { value: "Lined", label: "Lined" },
        { value: "Filled", label: "Filled" },
      ]}
      className={className}
    />
  );
}

export function TriggerSwitch({ g, className }: { g: Gallery; className?: string }) {
  return (
    <Segmented
      label="Filter by trigger"
      size="sm"
      value={g.trigger}
      onChange={g.setTrigger}
      options={(["all", "hover", "click", "loop"] as TriggerFilter[]).map((t) => ({ value: t, label: t }))}
      className={className}
    />
  );
}

export function CategoryChips({ g }: { g: Gallery }) {
  return (
    <div
      className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      role="group"
      aria-label="Category"
    >
      {g.categories.map(({ name, count }) => (
        <Chip key={name} selected={g.category === name} onClick={() => g.setCategory(name)} title={`${count} icons`}>
          {name}
        </Chip>
      ))}
    </div>
  );
}

export function ResultCount({ g, className }: { g: Gallery; className?: string }) {
  return (
    <p className={cn("text-sm text-fg-muted", className)} aria-live="polite">
      <span className="font-mono tabular-nums text-fg">{g.filtered.length.toLocaleString()}</span> icons
      {g.category !== "All" && <> in {g.category}</>} · {g.variant}
    </p>
  );
}

export function NoResults({ g }: { g: Gallery }) {
  return (
    <EmptyState
      icon={<SearchX className="h-5 w-5" />}
      title={g.query ? `No icons match “${g.query}”` : "No icons here yet"}
      action={
        <Button variant="secondary" onClick={g.reset}>
          Clear filters
        </Button>
      }
    >
      Try another word, switch between Lined and Filled, or clear the filters.
    </EmptyState>
  );
}

export function GridSkeleton({ count = 14, className }: { count?: number; className?: string }) {
  return (
    <div className={className}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="aspect-square animate-pulse rounded-tile bg-tile" />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------ copy */

export function useCopyComponent(icon: IconMetadata | null, variant: IconVariant, motion?: IconMotion) {
  const [copied, setCopied] = useState(false);
  const spec = motion?.[variant];
  const copy = () => {
    if (!icon || !spec || !icon.variants[variant]) return;
    navigator.clipboard.writeText(generateSpecComponent(icon, variant, spec));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };
  return { copy, copied, canCopy: Boolean(icon && spec && icon.variants[variant]) };
}

/** Recipes that stay in their end pose until released (e.g. a gear turned 120°). */
export const specHolds = (spec: MotionSpec | null | undefined) =>
  Boolean(spec?.parts.some((p) => RECIPES[p.recipe].hold));

/** "Ring + Nudge" — the recipes a spec uses, for captions. */
export const specSummary = (spec: MotionSpec | null | undefined) =>
  spec ? Array.from(new Set(spec.parts.map((p) => RECIPES[p.recipe].label))).join(" + ") : "";

/* ------------------------------------------------------------ glyph */

/**
 * An icon on its per-icon MotionSpec. The parent decides when it plays (`play` is true while
 * its tile or row is hovered/selected), so the whole tile is the hover target.
 * Loop icons keep looping at rest unless previews are paused.
 * `release` lets go of hold recipes after a beat, for previews that play on their own.
 */
export function Glyph({
  icon,
  variant,
  motion,
  size,
  play = false,
  paused = false,
  release = false,
  strokeWidth,
  className,
}: {
  icon: IconMetadata;
  variant: IconVariant;
  motion?: IconMotion;
  size: number;
  play?: boolean;
  paused?: boolean;
  release?: boolean;
  /** Overrides the stroke width of Lined paths. */
  strokeWidth?: number;
  className?: string;
}) {
  const ref = useRef<LiveIconHandle>(null);
  const data = icon.variants[variant];
  const spec = motion?.[variant] ?? null;
  const loops = spec?.trigger === "loop";

  useEffect(() => {
    const h = ref.current;
    if (!h) return;
    if (paused || !(play || loops)) {
      h.stopAnimation();
      return;
    }
    h.startAnimation();
    if (release && !loops && specHolds(spec)) {
      const t = window.setTimeout(() => ref.current?.stopAnimation(), 1100);
      return () => window.clearTimeout(t);
    }
  }, [play, paused, loops, release, spec]);

  if (!data) return <span className="text-xs text-fg-subtle">—</span>;
  return (
    <LiveIcon
      ref={ref}
      paths={data.paths}
      viewBox={data.viewBox}
      spec={spec}
      size={size}
      strokeWidth={strokeWidth}
      className={className}
    />
  );
}

/* ------------------------------------------------------------ list row */

export const IconRow = React.forwardRef<
  HTMLButtonElement,
  {
    icon: IconMetadata;
    variant: IconVariant;
    motion?: IconMotion;
    selected: boolean;
    onSelect: () => void;
    paused?: boolean;
    trailing?: React.ReactNode;
  }
>(function IconRow({ icon, variant, motion, selected, onSelect, paused, trailing }, ref) {
  const [hover, setHover] = useState(false);
  return (
    <button
      ref={ref}
      type="button"
      onClick={onSelect}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      aria-current={selected ? "true" : undefined}
      className={cn(
        "flex h-11 w-full items-center gap-3 rounded-lg px-2.5 text-left text-sm transition-colors duration-150",
        "focus-visible:outline-none focus-visible:ring-2",
        selected ? "bg-accent-subtle text-fg" : "text-fg-muted hover:bg-tile hover:text-fg"
      )}
    >
      <span
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-md border",
          selected ? "border-line-selected bg-app text-fg-accent" : "border-line bg-tile text-fg"
        )}
      >
        <Glyph icon={icon} variant={variant} motion={motion} size={18} play={hover} paused={paused} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate", selected && "font-medium")}>{icon.name}</span>
      </span>
      {trailing ?? <span className="shrink-0 text-xs text-fg-subtle">{icon.category}</span>}
    </button>
  );
});

/* ------------------------------------------------------------ detail */

/**
 * Selected-icon detail: large looping preview, metadata and the two actions
 * people come for (copy the component, or open it in the Studio).
 */
export function IconDetail({
  g,
  icon,
  stageClassName,
  compact = false,
}: {
  g: Gallery;
  icon: IconMetadata | null;
  stageClassName?: string;
  compact?: boolean;
}) {
  const [replay, setReplay] = useState(0);
  const motion = icon ? g.motion[icon.id] : undefined;
  const { copy, copied, canCopy } = useCopyComponent(icon, g.variant, motion);

  useEffect(() => setReplay((r) => r + 1), [icon?.id, g.variant]);

  if (!icon) {
    return <p className="p-6 text-sm text-fg-muted">Select an icon to preview it.</p>;
  }

  const data = icon.variants[g.variant];
  const spec = motion?.[g.variant] ?? null;

  return (
    <div className="flex flex-col gap-5">
      <div className={cn("canvas-dots relative flex items-center justify-center rounded-panel border border-line text-fg", stageClassName ?? "h-64")}>
        <div key={replay}>
          <Glyph icon={icon} variant={g.variant} motion={motion} size={compact ? 96 : 128} play release paused={g.paused} />
        </div>
        <Button
          variant="secondary"
          size="sm"
          iconOnly
          aria-label="Replay"
          onClick={() => setReplay((r) => r + 1)}
          className="absolute bottom-3 right-3"
        >
          <RotateCw className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-semibold tracking-tight text-fg">{icon.name}</h2>
          <p className="text-sm text-fg-muted">
            {icon.category} · {g.variant}
            {spec && <> · {specSummary(spec)} on {spec.trigger}</>}
          </p>
        </div>
        {data && (
          <Badge mono>
            {data.pathCount} {data.pathCount === 1 ? "path" : "paths"}
          </Badge>
        )}
      </div>

      <div className="flex gap-2">
        <Button variant="primary" className="flex-1" onClick={copy} disabled={!canCopy}>
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copied" : "Copy component"}
        </Button>
        <Link href={detailUrl(icon)} className={buttonClass({ variant: "secondary" })}>
          <SlidersHorizontal className="h-4 w-4" />
          Tune
        </Link>
      </div>

      {!compact && spec && (
        <div>
          <p className="mb-2 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-fg-subtle">Moving parts</p>
          <ul className="flex flex-wrap gap-1.5">
            {spec.parts.map((p) => (
              <li
                key={p.id}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-xs",
                  p.recipe === "none" ? "border-line text-fg-muted" : "border-accent/30 bg-accent-subtle text-fg-accent"
                )}
              >
                {p.recipe !== "none" && <span className="h-1.5 w-1.5 rounded-full bg-accent" />}
                {p.label}
                <span className="text-fg-subtle">{RECIPES[p.recipe].label}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ keyboard */

/** J/K or arrow keys step through the current results, unless you are typing. */
export function useStepKeys(g: Gallery, { arrows = true }: { arrows?: boolean } = {}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const typing = (e.target as HTMLElement | null)?.closest("input, textarea, select, [role=combobox], [role=listbox], [contenteditable]");
      if (typing) return;
      if (e.key === "j" || (arrows && (e.key === "ArrowDown" || e.key === "ArrowRight"))) {
        e.preventDefault();
        g.step(1);
      } else if (e.key === "k" || (arrows && (e.key === "ArrowUp" || e.key === "ArrowLeft"))) {
        e.preventDefault();
        g.step(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [g, arrows]);
}
