"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { Copy, Check, SlidersHorizontal, AlertCircle } from "@/components/ui/brand-icons";
import { IconMetadata, IconAnimationConfig, IconVariant } from "@/lib/types";
import { AnimatedIcon } from "@/components/icon/AnimatedIcon";
import { generateReactFramerComponent } from "@/lib/codegen";
import { cn } from "@/lib/utils/cn";

interface IconCardProps {
  icon: IconMetadata;
  animation?: IconAnimationConfig | null;
  activeVariant: IconVariant;
  isGlobalStopped?: boolean;
}

const swap = {
  initial: { opacity: 0, scale: 0.25, filter: "blur(4px)" },
  animate: { opacity: 1, scale: 1, filter: "blur(0px)" },
  exit: { opacity: 0, scale: 0.25, filter: "blur(4px)" },
  transition: { type: "spring" as const, duration: 0.3, bounce: 0 },
};

/** Small action button: 28px visual, 36px hit area via ::before. */
const actionClass =
  "relative flex h-7 w-7 items-center justify-center rounded-md border border-line-control bg-raised text-fg-muted " +
  "transition-colors duration-150 hover:text-fg hover:border-line-hover before:absolute before:-inset-1 before:content-[''] " +
  "focus-visible:outline-none focus-visible:ring-2";

/**
 * LC / Icon Tile. Quiet at rest (name only). Hover or keyboard focus reveals
 * copy/open actions and the path count, and plays the icon's motion.
 * The tile itself is a stretched link, so the action buttons are siblings, not nested.
 */
export const IconCard: React.FC<IconCardProps> = ({ icon, animation, activeVariant, isGlobalStopped = false }) => {
  const [copied, setCopied] = useState(false);
  const [active, setActive] = useState(false);

  const variantData = icon.variants[activeVariant];
  const variantAnim = animation?.variants[activeVariant];

  if (!variantData) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-tile border border-dashed border-line text-xs text-fg-subtle">
        No {activeVariant} variant
      </div>
    );
  }

  const detailUrl = `/icon/${icon.library}/${encodeURIComponent(icon.category)}/${encodeURIComponent(icon.name)}`;

  const handleCopy = () => {
    if (!variantAnim) return;
    navigator.clipboard.writeText(generateReactFramerComponent(icon, activeVariant, variantAnim));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className={cn(
        "group relative flex aspect-square flex-col rounded-tile border bg-tile p-3 transition-colors duration-150",
        "border-line hover:border-line-hover hover:bg-tile-hover focus-within:border-line-selected focus-within:bg-accent-subtle"
      )}
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setActive(false);
      }}
    >
      <Link
        href={detailUrl}
        aria-label={`Open ${icon.name} in Motion Studio`}
        className="absolute inset-0 z-0 rounded-tile focus-visible:outline-none"
      />

      {/* Actions: hidden at rest, shown on hover or focus within */}
      <div className="relative z-10 flex h-7 items-center justify-end gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? "Copied" : `Copy ${icon.name} React component`}
          title="Copy React component"
          className={actionClass}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={copied ? "check" : "copy"} {...swap}>
              {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
            </motion.span>
          </AnimatePresence>
        </button>
        <Link href={detailUrl} aria-label={`Tune ${icon.name} motion`} title="Open in Motion Studio" className={actionClass}>
          <SlidersHorizontal className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Glyph */}
      <div className="pointer-events-none flex flex-1 items-center justify-center text-fg transition-colors duration-150 group-focus-within:text-fg-accent">
        <AnimatedIcon
          paths={variantData.paths}
          viewBox={variantData.viewBox}
          animation={variantAnim}
          size={36}
          isStopped={isGlobalStopped}
          triggerOverride={active ? (variantAnim?.trigger === "loop" ? "loop" : "hover") : undefined}
        />
      </div>

      {/* Footer */}
      <div className="pointer-events-none flex items-center justify-between gap-2">
        <span className="truncate text-[13px] font-medium text-fg" title={icon.name}>
          {icon.name}
        </span>
        <span className="flex shrink-0 items-center gap-1 font-mono text-xs tabular-nums text-fg-subtle opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
          {variantData.hasStructureEquivalence === false && (
            <AlertCircle className="h-3 w-3 text-warning" aria-label="Path structure differs between styles" />
          )}
          {variantData.pathCount} {variantData.pathCount === 1 ? "path" : "paths"}
        </span>
      </div>
    </div>
  );
};
