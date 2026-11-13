"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { Copy, Check, Sliders, AlertCircle } from "lucide-react";
import { IconMetadata, IconAnimationConfig, IconVariant } from "@/lib/types";
import { AnimatedIcon } from "@/components/AnimatedIcon";
import { generateReactFramerComponent } from "@/lib/codegen";

interface IconCardProps {
  icon: IconMetadata;
  animation?: IconAnimationConfig | null;
  activeVariant: IconVariant;
  isGlobalStopped?: boolean;
}

export const IconCard: React.FC<IconCardProps> = ({
  icon,
  animation,
  activeVariant,
  isGlobalStopped = false,
}) => {
  const [copied, setCopied] = useState(false);
  const [isCardHovered, setIsCardHovered] = useState(false);

  const variantData = icon.variants[activeVariant];
  const variantAnim = animation?.variants[activeVariant];

  const handleCopyCode = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!variantData || !variantAnim) return;

    const code = generateReactFramerComponent(icon, activeVariant, variantAnim);
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (!variantData) {
    return (
      <div className="flex flex-col items-center justify-center p-4 rounded-2xl border border-white/[0.05] bg-slate-900/20 text-slate-500 text-xs">
        <span className="text-[11px]">No {activeVariant} variant</span>
      </div>
    );
  }

  const detailUrl = `/icon/${icon.library}/${encodeURIComponent(icon.category)}/${encodeURIComponent(icon.name)}`;

  return (
    <Link
      href={detailUrl}
      className="group relative flex flex-col justify-between p-3.5 rounded-2xl surface-card transition-colors duration-200"
      onMouseEnter={() => setIsCardHovered(true)}
      onMouseLeave={() => setIsCardHovered(false)}
    >
      {/* Top action bar */}
      <div className="flex items-center justify-between w-full mb-2">
        <span className="text-[10px] font-medium tracking-wider text-slate-400/80 uppercase">
          {icon.category}
        </span>

        {/* Action buttons with minimum 36px touch hit areas and contextual icon transitions */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={handleCopyCode}
            aria-label={`Copy ${icon.name} React Component`}
            className="flex items-center justify-center h-7 w-7 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 hover:text-white transition-colors duration-150"
          >
            <AnimatePresence mode="wait" initial={false}>
              {copied ? (
                <motion.div
                  key="check"
                  initial={{ opacity: 0, scale: 0.25, filter: "blur(4px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, scale: 0.25, filter: "blur(4px)" }}
                  transition={{ type: "spring", duration: 0.3, bounce: 0 }}
                >
                  <Check className="h-3.5 w-3.5 text-emerald-400 stroke-[2.2]" />
                </motion.div>
              ) : (
                <motion.div
                  key="copy"
                  initial={{ opacity: 0, scale: 0.25, filter: "blur(4px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, scale: 0.25, filter: "blur(4px)" }}
                  transition={{ type: "spring", duration: 0.3, bounce: 0 }}
                >
                  <Copy className="h-3.5 w-3.5 stroke-[1.75]" />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.button>

          <div
            className="flex items-center justify-center h-7 w-7 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 hover:text-cyan-300 transition-colors duration-150"
            title="Open in Motion Studio"
          >
            <Sliders className="h-3.5 w-3.5 stroke-[1.75]" />
          </div>
        </div>
      </div>

      {/* Center Icon Stage */}
      <div className="flex items-center justify-center py-6 min-h-[92px] text-slate-200 group-hover:text-cyan-300 transition-colors duration-200">
        <AnimatedIcon
          paths={variantData.paths}
          viewBox={variantData.viewBox}
          animation={variantAnim}
          size={36}
          isStopped={isGlobalStopped}
          triggerOverride={isCardHovered ? (variantAnim?.trigger === "loop" ? "loop" : "hover") : undefined}
        />
      </div>

      {/* Bottom Metadata Bar */}
      <div className="mt-2 pt-2.5 border-t border-white/[0.06] flex items-center justify-between">
        <span
          className="text-[12px] font-medium text-slate-200 truncate max-w-[125px] tracking-tight group-hover:text-white transition-colors duration-150"
          title={icon.name}
        >
          {icon.name}
        </span>

        <div className="flex items-center gap-1.5">
          {variantData.hasStructureEquivalence === false && (
            <span
              title="Different path structure from other variant"
              className="text-amber-400/90 flex items-center"
            >
              <AlertCircle className="h-3 w-3 stroke-[2]" />
            </span>
          )}
          <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.06] text-slate-400 font-mono tabular-nums">
            {variantData.pathCount}p
          </span>
        </div>
      </div>
    </Link>
  );
};
