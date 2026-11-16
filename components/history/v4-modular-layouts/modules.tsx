"use client";

/*
 * Modular kit for the gallery explorations (layouts 6–10).
 *
 * Two layers, so every layout is the same screen re-arranged:
 *  1. Surfaces — Panel / PanelHeader / PanelBody / PanelFooter, Section, Field, Toolbar.
 *     They only know about chrome (border, radius, scroll), never about icons.
 *  2. Function modules — Stage, MotionModule, ExportModule, AppearanceModule, CategoryNav,
 *     IconList, IconGrid, SearchModule. Each owns one job and reads the shared Gallery state,
 *     so a layout is just "which modules, in which surface, where".
 */

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Copy, RotateCw, SlidersHorizontal, type IconType } from "@/components/ui/brand-icons";
import { cn } from "@/lib/utils/cn";
import { LiveIcon, type LiveIconHandle } from "@/components/icon/LiveIcon";
import { RECIPES } from "@/lib/motion/recipes";
import type { IconMetadata } from "@/lib/types";
import { generateSpecComponent } from "@/lib/codegen/spec";
import { Button, buttonClass } from "@/components/ui/Button";
import { Segmented, Slider } from "@/components/ui/Controls";
import { SearchField } from "@/components/ui/Display";
import { IconRow, NoResults, specHolds, specSummary, useCopyComponent } from "./parts";
import { detailUrl, type Gallery } from "@/components/gallery/useGallery";

/* ================================================================ surfaces */

export function Panel({
  as: Tag = "section",
  floating = false,
  className,
  children,
  ...rest
}: React.HTMLAttributes<HTMLElement> & { as?: "section" | "aside" | "nav" | "div"; floating?: boolean }) {
  return (
    <Tag
      className={cn(
        "flex min-h-0 flex-col overflow-hidden rounded-panel border border-line bg-raised",
        floating ? "shadow-raised" : "shadow-xs",
        className
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export function PanelHeader({
  title,
  icon: Icon,
  actions,
  className,
  children,
}: {
  title?: React.ReactNode;
  icon?: IconType;
  actions?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={cn("flex shrink-0 flex-col gap-3 border-b border-line px-4 py-3", className)}>
      {(title || actions) && (
        <div className="flex min-h-7 items-center justify-between gap-3">
          {title && (
            <h2 className="flex min-w-0 items-center gap-2 truncate text-sm font-semibold text-fg">
              {Icon && <Icon className="h-4 w-4 shrink-0 text-fg-muted" />}
              {title}
            </h2>
          )}
          {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

export function PanelBody({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("min-h-0 flex-1 overflow-y-auto", className)}>{children}</div>;
}

export function PanelFooter({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("flex shrink-0 items-center gap-2 border-t border-line p-3", className)}>{children}</div>;
}

/** Labelled group inside a panel (Theme › Colors, Inspector › Material). */
export function Section({
  title,
  icon: Icon,
  aside,
  className,
  children,
}: {
  title: string;
  icon?: IconType;
  aside?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("border-b border-line px-4 py-4 last:border-b-0", className)}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-[13px] font-semibold text-fg">
          {Icon && <Icon className="h-3.5 w-3.5 text-fg-muted" />}
          {title}
        </h3>
        {aside}
      </div>
      {children}
    </div>
  );
}

/** Inspector row: label on the left, value or control on the right. */
export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-8 items-center justify-between gap-3 text-[13px]">
      <span className="shrink-0 text-fg-muted">{label}</span>
      <div className="min-w-0 truncate text-right text-fg">{children}</div>
    </div>
  );
}

export const Eyebrow = ({ children }: { children: React.ReactNode }) => (
  <p className="mb-2 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-fg-subtle">{children}</p>
);

/** Floating tool pill (canvas top bar). */
export function Toolbar({ className, children, label }: { className?: string; children: React.ReactNode; label: string }) {
  return (
    <div
      role="toolbar"
      aria-label={label}
      className={cn("flex items-center gap-1 rounded-panel border border-line-control bg-raised p-1 shadow-raised", className)}
    >
      {children}
    </div>
  );
}

export const ToolbarDivider = () => <span aria-hidden className="mx-1 h-5 w-px bg-line" />;

export function ToolButton({
  active,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      title={props["aria-label"]}
      className={cn(
        "press flex h-8 min-w-8 items-center justify-center gap-1.5 rounded-lg px-2 text-[13px] font-medium",
        "focus-visible:outline-none focus-visible:ring-2",
        active ? "bg-accent text-fg-on-accent" : "text-fg-muted hover:bg-track hover:text-fg",
        className
      )}
      {...props}
    />
  );
}

/** Full-height work area under the site header, clear of the layout switcher. */
export function Shell({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("relative mx-auto w-full max-w-[1600px] lg:h-[calc(100vh-4rem-1px)]", className)}>{children}</div>;
}

/* ================================================================ appearance state */

export const COLORS = [
  { value: "currentColor", label: "Theme text", swatch: "var(--lc-text-primary)" },
  { value: "#741de2", label: "Purple", swatch: "#741de2" },
  { value: "#4778f5", label: "Blue", swatch: "#4778f5" },
  { value: "#26bd6c", label: "Green", swatch: "#26bd6c" },
  { value: "#f48e2f", label: "Orange", swatch: "#f48e2f" },
  { value: "#e6483d", label: "Red", swatch: "#e6483d" },
];

export interface Appearance {
  size: number;
  stroke: number;
  color: string;
}

export const DEFAULT_APPEARANCE: Appearance = { size: 32, stroke: 1.5, color: "currentColor" };

export function useAppearance(initial: Partial<Appearance> = {}) {
  const [a, setA] = useState<Appearance>({ ...DEFAULT_APPEARANCE, ...initial });
  const set = useCallback((patch: Partial<Appearance>) => setA((prev) => ({ ...prev, ...patch })), []);
  const reset = useCallback(() => setA({ ...DEFAULT_APPEARANCE, ...initial }), [initial]);
  return { appearance: a, set, reset };
}

export const colorStyle = (color: string): React.CSSProperties | undefined =>
  color === "currentColor" ? undefined : { color };

/* ================================================================ function modules */

export function SearchModule({
  g,
  searchRef,
  className,
}: {
  g: Gallery;
  searchRef: React.RefObject<HTMLInputElement>;
  className?: string;
}) {
  return (
    <SearchField
      ref={searchRef}
      wrapperClassName={className}
      placeholder={g.loading ? "Search icons" : `Search ${g.icons.length.toLocaleString()} icons`}
      aria-label="Search icons"
      value={g.query}
      onChange={(e) => g.setQuery(e.target.value)}
      onClear={() => g.setQuery("")}
      shortcut="⌘K"
    />
  );
}

/** Category list with counts (sidebar / layers panel). */
export function CategoryNav({ g, dense = false }: { g: Gallery; dense?: boolean }) {
  return (
    <ul className="space-y-0.5" aria-label="Categories">
      {g.categories.map(({ name, count }) => {
        const active = g.category === name;
        return (
          <li key={name}>
            <button
              type="button"
              aria-current={active ? "true" : undefined}
              onClick={() => g.setCategory(name)}
              className={cn(
                "flex w-full items-center justify-between rounded-lg px-3 text-sm transition-colors duration-150",
                "focus-visible:outline-none focus-visible:ring-2",
                dense ? "h-8" : "h-9",
                active ? "bg-accent-subtle font-medium text-fg-accent" : "text-fg-muted hover:bg-tile hover:text-fg"
              )}
            >
              {name}
              <span className={cn("font-mono text-xs tabular-nums", active ? "text-fg-accent" : "text-fg-subtle")}>{count}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Scrollable result rows; keeps the selected row in view. */
export function IconList({ g, limit, trailing }: { g: Gallery; limit?: number; trailing?: (i: IconMetadata) => React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const selectedId = g.selected?.id;
  useEffect(() => {
    ref.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  if (!g.loading && g.filtered.length === 0) return <NoResults g={g} />;
  const items = limit ? g.filtered.slice(0, limit) : g.filtered;
  return (
    <div ref={ref} className="p-2">
      {items.map((i) => (
        <IconRow
          key={i.id}
          icon={i}
          variant={g.variant}
          motion={g.motion[i.id]}
          selected={i.id === selectedId}
          onSelect={() => g.setSelectedId(i.id)}
          paused={g.paused}
          trailing={trailing?.(i)}
        />
      ))}
    </div>
  );
}

/**
 * The big preview. Plays once when the icon or style changes, on hover, and on Replay;
 * hold recipes let go after a beat. Hovering a part chip elsewhere highlights it here.
 */
export function Stage({
  g,
  icon,
  size = 144,
  appearance,
  highlightPartId = null,
  dots = true,
  className,
  children,
}: {
  g: Gallery;
  icon: IconMetadata | null;
  size?: number;
  appearance?: Appearance;
  highlightPartId?: string | null;
  dots?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  const ref = useRef<LiveIconHandle>(null);
  const data = icon?.variants[g.variant];
  const spec = icon ? g.motion[icon.id]?.[g.variant] ?? null : null;

  const play = useCallback(() => {
    if (g.paused || !spec) return;
    ref.current?.replay();
    if (specHolds(spec) && spec.trigger !== "loop") {
      window.setTimeout(() => ref.current?.stopAnimation(), 1100);
    }
  }, [g.paused, spec]);

  useEffect(() => {
    if (!spec || spec.trigger === "loop") return;
    const t = window.setTimeout(play, 160);
    return () => window.clearTimeout(t);
  }, [icon?.id, g.variant, spec, play]);

  useEffect(() => {
    if (g.paused) ref.current?.stopAnimation();
    else if (spec?.trigger === "loop") ref.current?.startAnimation();
  }, [g.paused, spec]);

  return (
    <div
      className={cn("relative flex items-center justify-center text-fg", dots && "canvas-dots", className)}
      onMouseEnter={play}
    >
      {data ? (
        <LiveIcon
          ref={ref}
          paths={data.paths}
          viewBox={data.viewBox}
          spec={spec}
          size={size}
          strokeWidth={g.variant === "Lined" ? appearance?.stroke : undefined}
          highlightPartId={highlightPartId}
          showOrigin={highlightPartId !== null}
          style={colorStyle(appearance?.color ?? "currentColor")}
        />
      ) : (
        <span className="text-sm text-fg-subtle">{icon ? `No ${g.variant} version` : "Select an icon"}</span>
      )}
      {data && (
        <Button variant="secondary" size="sm" iconOnly aria-label="Replay" onClick={play} className="absolute bottom-3 right-3">
          <RotateCw className="h-3.5 w-3.5" />
        </Button>
      )}
      {children}
    </div>
  );
}

/** What moves and how: trigger, recipe summary and one chip per part. */
export function MotionModule({
  g,
  icon,
  onHoverPart,
}: {
  g: Gallery;
  icon: IconMetadata | null;
  onHoverPart?: (id: string | null) => void;
}) {
  const spec = icon ? g.motion[icon.id]?.[g.variant] ?? null : null;
  if (!spec) return <p className="text-[13px] text-fg-muted">No motion for this style yet.</p>;
  return (
    <div className="space-y-3">
      <Field label="Plays on">
        <span className="capitalize">{spec.trigger}</span>
      </Field>
      <Field label="Motion">{specSummary(spec)}</Field>
      <Field label="Status">
        <span className="capitalize">{spec.status}</span>
      </Field>
      <ul className="flex flex-wrap gap-1.5 pt-1">
        {spec.parts.map((p) => (
          <li key={p.id}>
            <span
              onMouseEnter={() => onHoverPart?.(p.id)}
              onMouseLeave={() => onHoverPart?.(null)}
              className={cn(
                "inline-flex h-7 cursor-default items-center gap-1.5 rounded-md border px-2 text-xs",
                p.recipe === "none" ? "border-line text-fg-muted" : "border-accent/30 bg-accent-subtle text-fg-accent hover:border-line-selected"
              )}
            >
              {p.recipe !== "none" && <span className="h-1.5 w-1.5 rounded-full bg-accent" />}
              {p.label}
              <span className="text-fg-subtle">{RECIPES[p.recipe].label}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Copy the component, open the Studio, optionally peek at the code. */
export function ExportModule({
  g,
  icon,
  showCode = false,
  appearance,
  className,
}: {
  g: Gallery;
  icon: IconMetadata | null;
  showCode?: boolean;
  appearance?: Appearance;
  className?: string;
}) {
  const motion = icon ? g.motion[icon.id] : undefined;
  const { copy, copied, canCopy } = useCopyComponent(icon, g.variant, motion);
  const spec = motion?.[g.variant];
  const code =
    showCode && icon && spec && icon.variants[g.variant]
      ? generateSpecComponent(icon, g.variant, spec, {
          size: appearance?.size ?? 24,
          strokeWidth: g.variant === "Lined" ? appearance?.stroke : undefined,
        })
      : "";
  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex gap-2">
        <Button variant="primary" className="flex-1" onClick={copy} disabled={!canCopy}>
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copied" : "Copy component"}
        </Button>
        {icon && (
          <Link href={detailUrl(icon)} className={buttonClass({ variant: "secondary", iconOnly: true })} aria-label="Open in Motion Studio" title="Open in Motion Studio">
            <SlidersHorizontal className="h-4 w-4" />
          </Link>
        )}
      </div>
      {code && (
        <pre className="max-h-72 overflow-auto rounded-lg border border-line bg-tile p-3 font-mono text-[11px] leading-relaxed text-fg-muted">
          {code}
        </pre>
      )}
    </div>
  );
}

/** Size, stroke and color controls; drives Stage / grids that take an Appearance. */
export function AppearanceModule({
  appearance,
  set,
  sizes = [16, 64],
  showSize = true,
  showStroke = true,
}: {
  appearance: Appearance;
  set: (p: Partial<Appearance>) => void;
  sizes?: [number, number];
  showSize?: boolean;
  showStroke?: boolean;
}) {
  return (
    <div className="space-y-4">
      <div>
        <Eyebrow>Color</Eyebrow>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Icon color">
          {COLORS.map((c) => (
            <button
              key={c.value}
              type="button"
              role="radio"
              aria-checked={appearance.color === c.value}
              aria-label={c.label}
              title={c.label}
              onClick={() => set({ color: c.value })}
              className={cn(
                "h-7 w-7 rounded-full border border-line-control ring-offset-2 ring-offset-raised transition-shadow duration-150",
                "focus-visible:outline-none focus-visible:ring-2",
                appearance.color === c.value && "ring-2"
              )}
              style={{ backgroundColor: c.swatch }}
            />
          ))}
        </div>
      </div>
      {showSize && <Slider label="Size" value={appearance.size} min={sizes[0]} max={sizes[1]} step={2} onChange={(size) => set({ size })} format={(v) => `${v}px`} />}
      {showStroke && (
        <Slider label="Stroke" value={appearance.stroke} min={0.75} max={3} step={0.25} onChange={(stroke) => set({ stroke })} format={(v) => `${v}px`} />
      )}
    </div>
  );
}

export function StyleToggle({ g, className }: { g: Gallery; className?: string }) {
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

