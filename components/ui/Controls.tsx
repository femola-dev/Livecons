"use client";

import React from "react";
import { Slider as DialSlider } from "dialkit";
import { useTheme } from "./Theme";
import { cn } from "@/lib/utils/cn";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-app";

/* ------------------------------------------------------------ Segmented */

export interface Option<T extends string> {
  value: T;
  label: React.ReactNode;
  disabled?: boolean;
}

/**
 * Blank_2.7 › Tab Menu · Type Segmented. A neutral thumb on a 4% track:
 * the current choice reads from contrast, so purple stays free for actions.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  size = "md",
  label,
  className,
}: {
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
  size?: "sm" | "md";
  label: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("inline-flex rounded-[10px] bg-track p-0.5", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={o.disabled}
            onClick={() => onChange(o.value)}
            className={cn(
              "press flex-1 whitespace-nowrap rounded-lg border font-medium capitalize disabled:opacity-40",
              focusRing,
              size === "sm" ? "h-7 px-3 text-[13px]" : "h-9 px-4 text-sm",
              active
                ? "border-line-control bg-app text-fg shadow-thumb"
                : "border-transparent text-fg-muted hover:text-fg"
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------ Chip */

/** Blank_2.7 › Chip · Pill · md. One selected chip at a time; the label carries the accent. */
export function Chip({
  selected,
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "press inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-[13px] font-medium",
        focusRing,
        selected
          ? "border-line-selected bg-accent-subtle text-fg-accent"
          : "border-line-control bg-app text-fg hover:border-line-hover hover:bg-tile",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------ Tabs (line) */

/**
 * Blank_2.7 › Tab Menu · Type Line. Purple underline marks the active tab;
 * idle tabs reserve the 2px border so nothing shifts.
 */
export function Tabs<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: {
  options: (Option<T> & { icon?: React.ReactNode; count?: number })[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="tablist" aria-label={label} className={cn("flex items-center gap-6 border-b border-line", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "-mb-px flex h-10 items-center gap-2 border-b-2 text-sm font-medium transition-colors duration-150",
              focusRing,
              "focus-visible:ring-offset-0 rounded-t-md",
              active ? "border-accent text-fg" : "border-transparent text-fg-muted hover:text-fg"
            )}
          >
            {o.icon}
            {o.label}
            {o.count !== undefined && (
              <span className="rounded-md bg-track px-1.5 font-mono text-xs tabular-nums text-fg-muted">{o.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------ Toggle */

/** Blank_2.7 › Toggle Label · md. */
export function Toggle({
  checked,
  onChange,
  label,
  size = "md",
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  size?: "sm" | "md";
}) {
  return (
    <label className="inline-flex cursor-pointer select-none items-center gap-2.5 text-sm text-fg">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative shrink-0 rounded-full transition-colors duration-150",
          focusRing,
          size === "sm" ? "h-4 w-7" : "h-5 w-9",
          checked ? "bg-accent hover:bg-accent-hover" : "bg-line-control hover:bg-line-hover"
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 rounded-full bg-white shadow-thumb transition-transform duration-150",
            size === "sm" ? "left-0.5 h-3 w-3" : "left-0.5 h-4 w-4",
            checked && (size === "sm" ? "translate-x-3" : "translate-x-4")
          )}
        />
      </button>
      <span>{label}</span>
    </label>
  );
}

/* ------------------------------------------------------------ Slider */

/** DialKit's real slider, themed by Livecons; existing px/s formatters retain their units. */
export function Slider({ label, value, min, max, step = 1, onChange, format }: {
  label: string; value: number; min: number; max: number; step?: number;
  onChange: (value: number) => void; format?: (value: number) => string;
}) {
  const { theme } = useTheme();
  const unit = format?.(value).replace(/^-?[\d.,]+/, "").trim();
  return <div className="dialkit-root lc-slider min-w-0" data-theme={theme}
    style={{ "--lc-slider-unit": JSON.stringify(unit ? " " + unit : "") } as React.CSSProperties}
    onKeyDown={(event) => { if (!event.metaKey && !event.ctrlKey && event.key !== "Escape") event.stopPropagation(); }}>
    <DialSlider label={label} value={value} min={min} max={max} step={step} unit={unit} onChange={onChange} />
  </div>;
}
