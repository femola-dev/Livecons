export type IconVariant = "Lined" | "Filled";

export type AnimationTrigger = "hover" | "click" | "loop" | "always";

export type MotionType =
  | "rotate"
  | "translateX"
  | "translateY"
  | "scale"
  | "opacity"
  | "pathLength"
  | "wiggle"
  | "pulse";

export interface SemanticPath {
  id: string;
  label: string;
  confidence: number;
  d: string;
  strokeWidth?: number;
  fill?: string;
  stroke?: string;
  strokeLinecap?: "butt" | "round" | "square";
  strokeLinejoin?: "miter" | "round" | "bevel";
  fillRule?: "nonzero" | "evenodd";
  role?: "body" | "accent" | "detail" | "line" | "badge";
  bbox?: {
    x: number;
    y: number;
    width: number;
    height: number;
    area: number;
    cx?: number;
    cy?: number;
  };
}

export interface IconVariantData {
  svgPath: string;
  pathCount: number;
  viewBox: string;
  paths: SemanticPath[];
  rawSvg: string;
  normalizedSvg: string;
  hasStructureEquivalence?: boolean;
}

export interface IconMetadata {
  id: string; // e.g. "livecons/Interface/Home"
  name: string;
  category: string;
  library: string;
  variants: {
    Lined?: IconVariantData;
    Filled?: IconVariantData;
  };
  tags?: string[];
  updatedAt: string;
}

export interface PathAnimation {
  id: string;
  pathId: string;
  type: MotionType;
  duration: number; // in seconds
  delay: number; // in seconds
  ease: string;
  repeat: number | "Infinity";
  repeatType?: "loop" | "reverse" | "mirror";
  intensity: number; // -100 to 100
  from?: number;
  to?: number;
}

export interface ComponentAnimation {
  type: "none" | "spring-bounce" | "scale-press" | "subtle-float" | "shake" | "pulse";
  stiffness?: number;
  damping?: number;
  scale?: number;
}

export interface VariantAnimation {
  trigger: AnimationTrigger;
  componentAnimation?: ComponentAnimation;
  pathAnimations: PathAnimation[];
}

export interface IconAnimationConfig {
  iconId: string;
  library: string;
  category: string;
  name: string;
  updatedAt: string;
  variants: {
    Lined?: VariantAnimation;
    Filled?: VariantAnimation;
  };
}

export interface Library {
  id: string;
  name: string;
  description?: string;
  categories: string[];
  variants: IconVariant[];
  iconCount: number;
  createdAt: string;
  source?: "upload";
  /** Original folder slugs retained when an uploaded use case is renamed. */
  categoryAliases?: Record<string, string>;
  /** Motion skill the pack was last imported with (see lib/motion/skills.ts). */
  motionSkill?: string;
}

export interface IngestionSummary {
  library: string;
  totalProcessed: number;
  successCount: number;
  warningCount: number;
  errorCount: number;
  flaggedIcons: {
    id: string;
    variant: IconVariant;
    reason: string;
  }[];
  errors: {
    file: string;
    error: string;
  }[];
}
