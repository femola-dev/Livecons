"use client";

import React, { useId } from "react";
import { cn } from "@/lib/cn";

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

/** Blank_2.7 › Slider · Show Label / Value. Native range input, accent-filled. */
export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format = (v) => String(v),
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  const id = useId();
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[13px]">
        <label htmlFor={id} className="font-medium text-fg">
          {label}
        </label>
        <span className="rounded-md border border-line-control bg-field px-2 py-0.5 font-mono text-xs tabular-nums text-fg">
          {format(value)}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={cn("h-1.5 w-full cursor-pointer accent-accent", focusRing)}
      />
    </div>
  );
}
