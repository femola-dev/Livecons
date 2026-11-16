"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, RotateCw, SearchX, SlidersHorizontal } from "@/components/ui/brand-icons";
import type { IconAnimationConfig, IconMetadata, IconVariant } from "@/lib/types";
import { AnimatedIcon } from "@/components/icon/AnimatedIcon";
import { generateReactFramerComponent } from "@/lib/codegen";
import { cn } from "@/lib/utils/cn";
import { Button, buttonClass } from "@/components/ui/Button";
import { Chip, Segmented } from "@/components/ui/Controls";
import { Badge, EmptyState } from "@/components/ui/Display";
import { detailUrl, type Gallery, type TriggerFilter } from "./useGallery";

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

export function useCopyComponent(icon: IconMetadata | null, variant: IconVariant, animation?: IconAnimationConfig) {
  const [copied, setCopied] = useState(false);
  const anim = animation?.variants[variant];
  const copy = () => {
    if (!icon || !anim || !icon.variants[variant]) return;
    navigator.clipboard.writeText(generateReactFramerComponent(icon, variant, anim));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };
  return { copy, copied, canCopy: Boolean(icon && anim && icon.variants[variant]) };
}

/* ------------------------------------------------------------ glyph */

/** Static or playing glyph for list rows and previews. */
export function Glyph({
  icon,
  variant,
  animation,
  size,
  play = false,
  paused = false,
  className,
}: {
  icon: IconMetadata;
  variant: IconVariant;
  animation?: IconAnimationConfig;
  size: number;
  play?: boolean;
  paused?: boolean;
  className?: string;
}) {
  const data = icon.variants[variant];
  if (!data) return <span className="text-xs text-fg-subtle">—</span>;
  return (
    <AnimatedIcon
      paths={data.paths}
      viewBox={data.viewBox}
      animation={animation?.variants[variant]}
      size={size}
      isStopped={paused}
      triggerOverride={play ? "always" : undefined}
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
    animation?: IconAnimationConfig;
    selected: boolean;
    onSelect: () => void;
    paused?: boolean;
    trailing?: React.ReactNode;
  }
>(function IconRow({ icon, variant, animation, selected, onSelect, paused, trailing }, ref) {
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
        <Glyph icon={icon} variant={variant} animation={animation} size={18} play={hover || selected} paused={paused} />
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
  const animation = icon ? g.animations[icon.id] : undefined;
  const { copy, copied, canCopy } = useCopyComponent(icon, g.variant, animation);

  useEffect(() => setReplay((r) => r + 1), [icon?.id, g.variant]);

  if (!icon) {
    return <p className="p-6 text-sm text-fg-muted">Select an icon to preview it.</p>;
  }

  const data = icon.variants[g.variant];
  const anim = animation?.variants[g.variant];
  const animatedPaths = new Set(anim?.pathAnimations.map((a) => a.pathId));

  return (
    <div className="flex flex-col gap-5">
      <div className={cn("canvas-dots relative flex items-center justify-center rounded-panel border border-line text-fg", stageClassName ?? "h-64")}>
        <div key={replay}>
          <Glyph icon={icon} variant={g.variant} animation={animation} size={compact ? 96 : 128} play paused={g.paused} />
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
            {anim && <> · plays on {anim.trigger}</>}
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

      {!compact && data && (
        <div>
          <p className="mb-2 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-fg-subtle">Paths</p>
          <ul className="flex flex-wrap gap-1.5">
            {data.paths.map((p) => (
              <li
                key={p.id}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-xs",
                  animatedPaths.has(p.id) ? "border-accent/30 bg-accent-subtle text-fg-accent" : "border-line text-fg-muted"
                )}
              >
                {animatedPaths.has(p.id) && <span className="h-1.5 w-1.5 rounded-full bg-accent" />}
                {p.label}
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
