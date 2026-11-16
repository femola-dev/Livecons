"use client";

import { AnimatePresence, motion, type HTMLMotionProps } from "motion/react";
import React, { forwardRef, useId, useRef } from "react";
import { cn } from "@/lib/utils/cn";
import { useRubberScroll, useSprings } from "./physics";
import type { IconType } from "@/components/ui/brand-icons";

const ring = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

/* ------------------------------------------------------------------ Pressable */

type PressableProps = Omit<HTMLMotionProps<"button">, "children"> & {
  tone?: "plain" | "ghost" | "outline" | "primary" | "soft";
  size?: "sm" | "md" | "lg";
  iconOnly?: boolean;
  children?: React.ReactNode;
};

const TONES = {
  plain: "",
  ghost: "text-fg-muted hover:bg-track hover:text-fg",
  outline: "border border-line-control bg-app text-fg shadow-xs hover:border-line-hover hover:bg-tile",
  primary: "bg-accent text-fg-on-accent hover:bg-accent-hover",
  soft: "bg-accent-subtle text-fg-accent hover:brightness-[0.97] dark:hover:brightness-125",
};
// Controls 44px tall share the 12px radius of the search field; smaller ones use 10px.
const SIZES = { sm: "h-8 px-2.5 text-xs", md: "h-10 px-3.5 text-[13px]", lg: "h-11 rounded-xl px-4 text-[13px]" };
const ICON_SIZES = { sm: "h-8 w-8", md: "h-10 w-10", lg: "h-11 w-11 rounded-xl" };

/**
 * A button that squashes under the pointer and springs back. Every control in the UI uses it.
 * `op-press` widens the hit area while it is held, so a press on the very edge still lands
 * even though the button has shrunk away from the pointer.
 */
export const Pressable = forwardRef<HTMLButtonElement, PressableProps>(function Pressable(
  { tone = "ghost", size = "md", iconOnly, className, type = "button", title, children, ...props },
  ref
) {
  const { tap } = useSprings();
  return (
    <motion.button
      ref={ref}
      type={type}
      title={title ?? (iconOnly ? (props["aria-label"] as string | undefined) : undefined)}
      whileTap={props.disabled ? undefined : { scale: 0.96 }}
      transition={tap}
      className={cn(
        "op-press relative inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-[10px] font-medium",
        "transition-[color,background-color,border-color,filter] duration-150 disabled:pointer-events-none disabled:opacity-45",
        ring,
        TONES[tone],
        tone !== "plain" && (iconOnly ? ICON_SIZES[size] : SIZES[size]),
        className
      )}
      {...props}
    >
      {children}
    </motion.button>
  );
});

/* ------------------------------------------------------------------ Swap */

/** Cross-fades between two glyphs (copy → check, play → pause) with a small scale and blur. */
export function Swap({ id, children }: { id: string; children: React.ReactNode }) {
  const { reduced } = useSprings();
  return (
    <span className="relative inline-flex items-center justify-center">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={id}
          className="inline-flex"
          initial={reduced ? false : { opacity: 0, scale: 0.25, filter: "blur(4px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.25, filter: "blur(4px)" }}
          transition={{ type: "spring", duration: 0.3, bounce: 0 }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/* ------------------------------------------------------------------ Ticker */

/** A number that rolls to its new value instead of snapping. */
export function Ticker({ value, className }: { value: number | string; className?: string }) {
  const { reduced, glide } = useSprings();
  const previous = useRef(value);
  const up = typeof value === "number" && typeof previous.current === "number" ? value >= previous.current : true;
  previous.current = value;
  return (
    <span className={cn("relative inline-flex overflow-hidden tabular-nums", className)} aria-live="polite">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={String(value)}
          initial={reduced ? false : { y: up ? "70%" : "-70%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduced ? { opacity: 0 } : { y: up ? "-70%" : "70%", opacity: 0 }}
          transition={glide}
        >
          {typeof value === "number" ? value.toLocaleString() : value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/* ------------------------------------------------------------------ Segmented */

export type SegOption<T extends string> = { value: T; label: React.ReactNode; icon?: IconType; disabled?: boolean; title?: string };

/**
 * Segmented control whose thumb travels between options on a spring.
 * `variant="underline"` draws the same control as tabs.
 */
export function Segmented<T extends string>({
  options, value, onChange, label, size = "md", variant = "pill", className, iconOnlyBelow,
}: {
  options: SegOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  size?: "sm" | "md" | "lg";
  variant?: "pill" | "underline";
  className?: string;
  /** Hide labels below this Tailwind breakpoint, leaving icons. */
  iconOnlyBelow?: "sm" | "md" | "lg";
}) {
  const group = useId();
  const { glide, tap } = useSprings();
  // Concentric with the track: track radius minus its 3px padding. With the padding, a pill is
  // 44px tall at lg and 40px at md, the same as the fields and buttons it sits beside.
  const thumbRadius = size === "lg" ? "rounded-[9px]" : "rounded-[7px]";
  const hideLabel = iconOnlyBelow === "sm" ? "hidden sm:inline" : iconOnlyBelow === "md" ? "hidden md:inline" : iconOnlyBelow === "lg" ? "hidden lg:inline" : "";
  const onKey = (e: React.KeyboardEvent) => {
    const enabled = options.filter((o) => !o.disabled);
    const at = enabled.findIndex((o) => o.value === value);
    const next = e.key === "ArrowRight" || e.key === "ArrowDown" ? enabled[(at + 1) % enabled.length]
      : e.key === "ArrowLeft" || e.key === "ArrowUp" ? enabled[(at - 1 + enabled.length) % enabled.length]
      : e.key === "Home" ? enabled[0] : e.key === "End" ? enabled[enabled.length - 1] : null;
    if (!next) return;
    e.preventDefault();
    onChange(next.value);
    (e.currentTarget.querySelector(`[data-value="${next.value}"]`) as HTMLElement | null)?.focus();
  };
  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKey}
      className={cn(variant === "pill" ? cn("inline-flex bg-track p-[3px]", size === "lg" ? "rounded-xl" : "rounded-[10px]") : "flex border-b border-line", className)}
    >
      {options.map((o) => {
        const active = o.value === value;
        const OptionIcon = o.icon;
        return (
          <motion.button
            key={o.value}
            type="button"
            role="radio"
            data-value={o.value}
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            disabled={o.disabled}
            title={o.title}
            onClick={() => onChange(o.value)}
            whileTap={{ scale: 0.96 }}
            transition={tap}
            className={cn(
              "op-press relative flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap font-medium transition-colors duration-150 disabled:opacity-40",
              ring,
              variant === "pill" ? thumbRadius : "-mb-px rounded-t-md",
              size === "sm" ? "h-8 px-2.5 text-xs" : size === "lg" ? "h-[38px] px-3.5 text-[13px]" : variant === "pill" ? "h-[34px] px-3 text-xs" : "h-9 px-3 text-xs",
              active ? (variant === "pill" ? "text-fg" : "text-fg-accent") : "text-fg-muted hover:text-fg"
            )}
          >
            {active && (
              <motion.span
                layoutId={`${group}-thumb`}
                transition={glide}
                className={cn(
                  "absolute",
                  variant === "pill" ? cn("inset-0 bg-app shadow-thumb", thumbRadius) : "inset-x-2 -bottom-px h-0.5 rounded-full bg-accent"
                )}
              />
            )}
            <span className="relative z-[1] flex items-center gap-1.5">
              {OptionIcon && <OptionIcon size={14} />}
              <span className={OptionIcon ? hideLabel : undefined}>{o.label}</span>
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ ScrollArea */

/** A scroller with elastic ends. Content stretches against the edge and springs back. */
export const ScrollArea = forwardRef<
  HTMLDivElement,
  Omit<HTMLMotionProps<"div">, "children"> & { axis?: "x" | "y"; contentClassName?: string; children?: React.ReactNode }
>(function ScrollArea({ axis = "y", className, contentClassName, children, ...props }, forwarded) {
  const local = useRef<HTMLDivElement | null>(null);
  const offset = useRubberScroll(local, { axis });
  return (
    <motion.div
      layoutScroll
      ref={(node) => {
        local.current = node;
        if (typeof forwarded === "function") forwarded(node);
        else if (forwarded) forwarded.current = node;
      }}
      className={cn(axis === "y" ? "overflow-y-auto overflow-x-hidden" : "overflow-x-auto overflow-y-hidden", "overscroll-contain", className)}
      {...props}
    >
      <motion.div style={axis === "y" ? { y: offset } : { x: offset }} className={contentClassName}>
        {children}
      </motion.div>
    </motion.div>
  );
});

/* ------------------------------------------------------------------ small pieces */

type GlyphPath = Pick<import("@/lib/types").SemanticPath, "id" | "d" | "fill" | "stroke" | "strokeWidth" | "strokeLinecap" | "strokeLinejoin" | "fillRule">;

/** A library icon drawn as plain SVG, with no motion machinery. For long lists of thumbnails. */
export function StaticGlyph({ paths, viewBox = "0 0 24 24", size }: { paths: GlyphPath[]; viewBox?: string; size: number }) {
  return (
    <svg viewBox={viewBox} width={size} height={size} fill="none" aria-hidden>
      {paths.map((p) => (
        <path key={p.id} d={p.d} fill={p.fill || "none"} stroke={p.stroke || (p.fill && p.fill !== "none" ? "none" : "currentColor")}
          strokeWidth={p.strokeWidth ?? (p.stroke ? 1.5 : undefined)} strokeLinecap={p.strokeLinecap ?? "round"} strokeLinejoin={p.strokeLinejoin ?? "round"} fillRule={p.fillRule} />
      ))}
    </svg>
  );
}

export const Kbd = ({ children }: { children: React.ReactNode }) => (
  <kbd className="inline-flex h-[19px] min-w-[19px] items-center justify-center rounded-[5px] border border-line-control bg-app px-1 font-mono text-[10px] text-fg-muted">
    {children}
  </kbd>
);

export const Label = ({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) => (
  <div className="mb-2 flex items-center justify-between text-[13px] font-medium">
    <span>{children}</span>
    {aside && <span className="font-mono text-[10px] font-normal text-fg-muted">{aside}</span>}
  </div>
);

const STATUS = {
  auto: { dot: "bg-fg-subtle", label: "Auto" },
  reviewed: { dot: "bg-success", label: "Reviewed" },
  custom: { dot: "bg-accent", label: "Custom" },
  modified: { dot: "bg-warning", label: "Modified" },
} as const;
export type StatusKey = keyof typeof STATUS;
export const statusMeta = (key: StatusKey) => STATUS[key];

export function StatusPill({ status }: { status: StatusKey }) {
  const { band } = useSprings();
  return (
    <span className="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-md bg-track px-2 text-[11px] font-medium text-fg-muted">
      <motion.span key={status} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={band} className={cn("h-1.5 w-1.5 rounded-full", STATUS[status].dot)} />
      {STATUS[status].label}
    </span>
  );
}

/* ------------------------------------------------------------------ Toasts */

export type Toast = { id: number; message: string; tone?: "ok" | "warn" };

export function Toasts({ items }: { items: Toast[] }) {
  const { band, reduced } = useSprings();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[80] flex flex-col items-center gap-2" role="status" aria-live="polite">
      <AnimatePresence initial={false}>
        {items.map((t) => (
          <motion.div
            key={t.id}
            layout={!reduced}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.94 }}
            transition={band}
            className="flex h-10 items-center gap-2.5 rounded-full bg-inverted pl-3 pr-4 text-[13px] font-medium text-fg-inverted shadow-raised"
          >
            <span className={cn("h-2 w-2 rounded-full", t.tone === "warn" ? "bg-warning" : "bg-success")} />
            {t.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
