import { VariantAnimation, PathAnimation, ComponentAnimation, SemanticPath } from "../types";

export interface CategoryPresetRule {
  trigger: "hover" | "click" | "loop" | "always";
  componentAnimation?: ComponentAnimation;
  pathAnimationRule?: (
    path: SemanticPath,
    index: number,
    total: number
  ) => PathAnimation | null;
}

export const CATEGORY_PRESET_RULES: Record<string, CategoryPresetRule> = {
  Interface: {
    trigger: "hover",
    componentAnimation: { type: "none" },
    pathAnimationRule: (path) => {
      if (path.role === "body" || path.label === "body") {
        return {
          id: `anim-${path.id}`,
          pathId: path.id,
          type: "translateY",
          duration: 0.28,
          delay: 0,
          ease: "easeOut",
          repeat: 0,
          intensity: -3,
        };
      }
      return null;
    },
  },
  Music: {
    trigger: "loop",
    componentAnimation: { type: "none" },
    pathAnimationRule: (path, index) => {
      if (path.role === "accent" || path.label.includes("accent") || path.role === "line") {
        return {
          id: `anim-${path.id}`,
          pathId: path.id,
          type: "translateY",
          duration: 0.6,
          delay: index * 0.15,
          ease: "easeInOut",
          repeat: "Infinity",
          repeatType: "reverse",
          intensity: -4,
        };
      }
      return {
        id: `anim-${path.id}`,
        pathId: path.id,
        type: "pulse",
        duration: 1.2,
        delay: 0,
        ease: "easeInOut",
        repeat: "Infinity",
        repeatType: "reverse",
        intensity: 8,
      };
    },
  },
  Weather: {
    trigger: "loop",
    componentAnimation: { type: "none" },
    pathAnimationRule: (path, index) => {
      if (path.label.includes("accent") || path.role === "detail" || path.role === "line") {
        return {
          id: `anim-${path.id}`,
          pathId: path.id,
          type: "translateY",
          duration: 0.8,
          delay: index * 0.18,
          ease: "easeInOut",
          repeat: "Infinity",
          repeatType: "reverse",
          intensity: 4,
        };
      }
      return null;
    },
  },
  Finance: {
    trigger: "hover",
    componentAnimation: { type: "scale-press", scale: 1.08 },
    pathAnimationRule: (path) => {
      if (path.role === "accent" || path.role === "detail") {
        return {
          id: `anim-${path.id}`,
          pathId: path.id,
          type: "rotate",
          duration: 0.4,
          delay: 0.05,
          ease: "easeOut",
          repeat: 0,
          intensity: 15,
        };
      }
      return null;
    },
  },
  Ecommerce: {
    trigger: "click",
    componentAnimation: { type: "spring-bounce", stiffness: 380, damping: 12 },
    pathAnimationRule: (path) => {
      if (path.role === "accent" || path.label.includes("accent")) {
        return {
          id: `anim-${path.id}`,
          pathId: path.id,
          type: "scale",
          duration: 0.35,
          delay: 0.08,
          ease: "backOut",
          repeat: 0,
          intensity: 20,
        };
      }
      return null;
    },
  },
  Health: {
    trigger: "loop",
    componentAnimation: { type: "pulse" },
    pathAnimationRule: (path) => {
      return {
        id: `anim-${path.id}`,
        pathId: path.id,
        type: "scale",
        duration: 1.0,
        delay: 0,
        ease: "easeInOut",
        repeat: "Infinity",
        repeatType: "reverse",
        intensity: 8,
      };
    },
  },
  Sport: {
    trigger: "hover",
    componentAnimation: { type: "none" },
    pathAnimationRule: (path) => {
      return {
        id: `anim-${path.id}`,
        pathId: path.id,
        type: "rotate",
        duration: 0.5,
        delay: 0,
        ease: "easeInOut",
        repeat: 0,
        intensity: 25,
      };
    },
  },
  Travel: {
    trigger: "hover",
    componentAnimation: { type: "none" },
    pathAnimationRule: (path) => {
      return {
        id: `anim-${path.id}`,
        pathId: path.id,
        type: "translateX",
        duration: 0.35,
        delay: 0,
        ease: "easeOut",
        repeat: 0,
        intensity: 4,
      };
    },
  },
  Brand: {
    trigger: "hover",
    componentAnimation: { type: "spring-bounce", stiffness: 350, damping: 15 },
    pathAnimationRule: () => null,
  },
  Devices: {
    trigger: "hover",
    componentAnimation: { type: "subtle-float" },
    pathAnimationRule: (path) => {
      if (path.role === "accent" || path.label.includes("accent")) {
        return {
          id: `anim-${path.id}`,
          pathId: path.id,
          type: "opacity",
          duration: 0.4,
          delay: 0,
          ease: "easeInOut",
          repeat: 0,
          intensity: -50,
        };
      }
      return null;
    },
  },
  Food: {
    trigger: "hover",
    componentAnimation: { type: "shake" },
    pathAnimationRule: () => null,
  },
  "Real Estate": {
    trigger: "hover",
    componentAnimation: { type: "none" },
    pathAnimationRule: (path) => {
      if (path.role === "body" || path.label === "body") {
        return {
          id: `anim-${path.id}`,
          pathId: path.id,
          type: "translateY",
          duration: 0.25,
          delay: 0,
          ease: "easeOut",
          repeat: 0,
          intensity: -3,
        };
      }
      return null;
    },
  },
};

/**
 * Creates a default animation configuration for an icon based on its category and paths.
 */
export function createDefaultVariantAnimation(
  category: string,
  paths: SemanticPath[]
): VariantAnimation {
  const rule = CATEGORY_PRESET_RULES[category] || CATEGORY_PRESET_RULES.Interface;
  const pathAnimations: PathAnimation[] = [];

  if (rule.pathAnimationRule) {
    paths.forEach((p, idx) => {
      const anim = rule.pathAnimationRule!(p, idx, paths.length);
      if (anim) {
        pathAnimations.push(anim);
      }
    });
  }

  // Fallback if no path animation was generated and no component animation
  if (pathAnimations.length === 0 && (!rule.componentAnimation || rule.componentAnimation.type === "none")) {
    const primary = paths.find((p) => p.role === "body") || paths[0];
    if (primary) {
      pathAnimations.push({
        id: `anim-${primary.id}`,
        pathId: primary.id,
        type: "scale",
        duration: 0.25,
        delay: 0,
        ease: "easeOut",
        repeat: 0,
        intensity: 10,
      });
    }
  }

  return {
    trigger: rule.trigger,
    componentAnimation: rule.componentAnimation || { type: "none" },
    pathAnimations,
  };
}
