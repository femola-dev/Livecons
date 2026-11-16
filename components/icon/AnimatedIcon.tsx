"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { SemanticPath, VariantAnimation } from "@/lib/types";

export interface AnimatedIconProps {
  paths: SemanticPath[];
  viewBox?: string;
  animation?: VariantAnimation;
  size?: number | string;
  color?: string;
  strokeWidth?: number;
  highlightPathId?: string | null;
  triggerOverride?: "hover" | "click" | "loop" | "always" | "static";
  isStopped?: boolean; // Emergency stop all
  className?: string;
  onClick?: () => void;
}

export const AnimatedIcon: React.FC<AnimatedIconProps> = ({
  paths,
  viewBox = "0 0 24 24",
  animation,
  size = 24,
  color = "currentColor",
  strokeWidth,
  highlightPathId = null,
  triggerOverride,
  isStopped = false,
  className = "",
  onClick,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isClicked, setIsClicked] = useState(false);

  const effectiveTrigger = triggerOverride || animation?.trigger || "hover";
  const anims = animation?.pathAnimations || [];
  const compAnim = animation?.componentAnimation;

  // Active state determination
  const shouldAnimate =
    !isStopped &&
    effectiveTrigger !== "static" &&
    (effectiveTrigger === "loop" ||
      effectiveTrigger === "always" ||
      (effectiveTrigger === "hover" && isHovered) ||
      (effectiveTrigger === "click" && isClicked));

  // Build component wrapper props
  let wrapperMotionProps: any = {};
  if (!isStopped && compAnim && compAnim.type !== "none") {
    if (compAnim.type === "spring-bounce") {
      wrapperMotionProps = {
        whileHover: { scale: 1.08 },
        whileTap: { scale: 0.92 },
        transition: {
          type: "spring",
          stiffness: compAnim.stiffness || 380,
          damping: compAnim.damping || 14,
        },
      };
    } else if (compAnim.type === "scale-press") {
      wrapperMotionProps = {
        whileHover: { scale: compAnim.scale || 1.1 },
        whileTap: { scale: 0.9 },
      };
    } else if (compAnim.type === "shake" && (isHovered || shouldAnimate)) {
      wrapperMotionProps = {
        animate: { rotate: [-4, 4, -4, 4, 0] },
        transition: { duration: 0.35, ease: "easeInOut" },
      };
    } else if (compAnim.type === "subtle-float" && shouldAnimate) {
      wrapperMotionProps = {
        animate: { y: [0, -3, 0] },
        transition: { repeat: Infinity, duration: 2, ease: "easeInOut" },
      };
    } else if (compAnim.type === "pulse" && shouldAnimate) {
      wrapperMotionProps = {
        animate: { scale: [1, 1.06, 1] },
        transition: { repeat: Infinity, duration: 1.2, ease: "easeInOut" },
      };
    }
  }

  const handlePointerDown = () => {
    setIsClicked(true);
    setTimeout(() => setIsClicked(false), 400);
    onClick?.();
  };

  return (
    <motion.div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{
        width: typeof size === "number" ? `${size}px` : size,
        height: typeof size === "number" ? `${size}px` : size,
        color,
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setIsClicked(false);
      }}
      onPointerDown={handlePointerDown}
      {...wrapperMotionProps}
    >
      <svg
        viewBox={viewBox}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full overflow-visible"
      >
        {paths.map((p) => {
          const isHighlighted = highlightPathId === p.id;
          const pAnim = anims.find((a) => a.pathId === p.id);

          const defaultStrokeWidth = p.strokeWidth ?? (p.stroke ? 1.5 : undefined);
          const currentStrokeWidth =
            strokeWidth ?? (isHighlighted ? (defaultStrokeWidth || 1.5) + 0.8 : defaultStrokeWidth);

          // Path animation values
          let animateProps: any = {};
          let transitionProps: any = {
            duration: pAnim?.duration || 0.3,
            delay: pAnim?.delay || 0,
            ease: pAnim?.ease || "easeInOut",
          };

          if (pAnim && shouldAnimate) {
            const intensity = pAnim.intensity || 15;
            switch (pAnim.type) {
              case "rotate":
                animateProps.rotate = intensity;
                break;
              case "translateX":
                animateProps.x = intensity;
                break;
              case "translateY":
                animateProps.y = intensity;
                break;
              case "scale":
                animateProps.scale = 1 + intensity / 100;
                break;
              case "opacity":
                animateProps.opacity = Math.max(0, 1 + intensity / 100);
                break;
              case "pulse":
                animateProps.scale = [1, 1 + intensity / 100, 1];
                break;
              case "wiggle":
                animateProps.rotate = [0, -intensity, intensity, 0];
                break;
            }

            if (pAnim.repeat === "Infinity" || effectiveTrigger === "loop") {
              transitionProps.repeat = Infinity;
              transitionProps.repeatType = pAnim.repeatType || "reverse";
            } else if (typeof pAnim.repeat === "number" && pAnim.repeat > 0) {
              transitionProps.repeat = pAnim.repeat;
            }
          } else {
            // Static / reset state
            animateProps = {
              x: 0,
              y: 0,
              rotate: 0,
              scale: 1,
              opacity: 1,
            };
          }

          // Visual highlight style override if path is currently hovered in editor
          const effectiveStroke = isHighlighted ? "var(--live-highlight)" : p.stroke || (p.fill ? "none" : "currentColor");
          const effectiveFill = isHighlighted && p.fill && p.fill !== "none" ? "var(--live-highlight)" : p.fill || "none";

          return (
            <motion.path
              key={p.id}
              d={p.d}
              fill={effectiveFill}
              stroke={effectiveStroke}
              strokeWidth={currentStrokeWidth}
              strokeLinecap={p.strokeLinecap ?? "round"}
              strokeLinejoin={p.strokeLinejoin ?? "round"}
              fillRule={p.fillRule}
              animate={animateProps}
              transition={transitionProps}
              style={{
                transformOrigin: p.bbox
                  ? `${p.bbox.cx ?? p.bbox.x + p.bbox.width / 2}px ${p.bbox.cy ?? p.bbox.y + p.bbox.height / 2}px`
                  : "12px 12px",
                filter: isHighlighted ? "drop-shadow(0 0 4px rgba(6, 182, 212, 0.8))" : "none",
              }}
            />
          );
        })}
      </svg>
    </motion.div>
  );
};
