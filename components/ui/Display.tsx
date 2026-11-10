"use client";

import React from "react";
import { AlertTriangle, Info, Search, X } from "lucide-react";
import { cn } from "@/lib/cn";

/* ------------------------------------------------------------ Badge */

/** Blank_2.7 › Badge · sm. Fixed meanings: gray = count, purple = animated, green = approved, orange = flagged. */
export type BadgeTone = "gray" | "purple" | "green" | "orange" | "blue";

const tones: Record<BadgeTone, string> = {
  gray: "bg-track text-fg-muted",
  purple: "bg-accent-subtle text-fg-accent",
  green: "bg-track text-fg",
  orange: "bg-track text-fg",
  blue: "bg-track text-fg",
};

const dots: Partial<Record<BadgeTone, string>> = {
  green: "bg-success",
  orange: "bg-warning",
  blue: "bg-info",
};

export function Badge({
  tone = "gray",
  mono,
  className,
  children,
}: {
  tone?: BadgeTone;
  mono?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-md px-2 text-xs font-medium",
        tones[tone],
        mono && "font-mono tabular-nums",
        className
      )}
    >
      {dots[tone] && <span className={cn("h-1.5 w-1.5 rounded-full", dots[tone])} />}
      {children}
    </span>
  );
}

/** Blank_2.7 › Badge Group · Purple (the hero eyebrow). */
export function Eyebrow({ value, children }: { value: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="inline-flex h-7 items-center gap-2 rounded-full border border-accent/30 bg-accent-subtle py-0.5 pl-0.5 pr-3 text-[13px] font-medium text-fg-accent">
      <span className="rounded-full bg-app px-2 py-0.5 font-mono text-xs tabular-nums text-fg">{value}</span>
      {children}
    </span>
  );
}

/* ------------------------------------------------------------ Search field */

/** Blank_2.7 › Input · Lead icon (search). Optional shortcut hint on the right. */
export const SearchField = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { onClear?: () => void; shortcut?: string; wrapperClassName?: string }
>(function SearchField({ onClear, shortcut, wrapperClassName, className, value, ...props }, ref) {
  return (
    <div className={cn("relative", wrapperClassName)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
      <input
        ref={ref}
        type="search"
        value={value}
        className={cn(
          "h-10 w-full rounded-lg border border-line-control bg-field pl-9 pr-16 text-sm text-fg shadow-xs",
          "placeholder:text-fg-subtle hover:border-line-hover",
          "focus:border-line-selected focus:outline-none focus:ring-4 focus:ring-accent/15",
          "[&::-webkit-search-cancel-button]:hidden",
          className
        )}
        {...props}
      />
      <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
        {value && onClear ? (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear search"
            className="flex h-6 w-6 items-center justify-center rounded-md text-fg-subtle hover:bg-track hover:text-fg"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : (
          shortcut && (
            <kbd className="rounded-md border border-line-control bg-tile px-1.5 font-mono text-[11px] leading-5 text-fg-muted">
              {shortcut}
            </kbd>
          )
        )}
      </div>
    </div>
  );
});

/** Native select styled as a Blank_2.7 Input. */
export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "h-8 rounded-lg border border-line-control bg-field px-2.5 text-[13px] text-fg shadow-xs",
        "hover:border-line-hover focus:border-line-selected focus:outline-none focus:ring-4 focus:ring-accent/15",
        className
      )}
      {...props}
    />
  );
}

/* ------------------------------------------------------------ Notice */

/** Blank_2.7 › Notification · md · Warning / Info. Inline, dismissible. */
export function Notice({
  tone = "info",
  title,
  children,
  onDismiss,
  className,
}: {
  tone?: "info" | "warning";
  title: string;
  children?: React.ReactNode;
  onDismiss?: () => void;
  className?: string;
}) {
  const Icon = tone === "warning" ? AlertTriangle : Info;
  return (
    <div
      role="status"
      className={cn("flex items-start gap-3 rounded-panel border border-line bg-raised p-4 shadow-raised", className)}
    >
      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", tone === "warning" ? "text-warning" : "text-info")} />
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-medium text-fg">{title}</p>
        {children && <div className="mt-0.5 text-fg-muted">{children}</div>}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="-m-1 flex h-7 w-7 items-center justify-center rounded-md text-fg-subtle hover:bg-track hover:text-fg"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ Stat tile */

/** LC / Stat Tile (Livecons-only). Neutral tile, tone dot, mono tabular value. */
export function StatTile({
  label,
  value,
  caption,
  tone = "neutral",
}: {
  label: string;
  value: React.ReactNode;
  caption?: React.ReactNode;
  tone?: "neutral" | "success" | "warning" | "accent";
}) {
  const dot = { neutral: "bg-fg-subtle", success: "bg-success", warning: "bg-warning", accent: "bg-accent" }[tone];
  return (
    <div className="rounded-panel border border-line bg-tile p-5">
      <div className="flex items-center gap-2 text-xs font-medium text-fg-muted">
        <span className={cn("h-2 w-2 rounded-full", dot)} />
        {label}
      </div>
      <div className="mt-2 font-mono text-[28px] font-medium leading-[34px] tracking-tight tabular-nums text-fg">
        {value}
      </div>
      {caption && <div className="mt-1 text-xs text-fg-muted">{caption}</div>}
    </div>
  );
}

/* ------------------------------------------------------------ Empty state */

/** Blank_2.7 › Empty State · Icon. */
export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-panel border border-dashed border-line-control px-6 py-16 text-center">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-tile border border-line bg-tile text-fg-muted">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-fg">{title}</h3>
      {children && <p className="mt-1 max-w-sm text-sm text-fg-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
