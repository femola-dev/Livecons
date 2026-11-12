// Livecons motion system — data model.
// One MotionSpec per icon × variant drives the gallery, the tweak panel and code export.

export type IconStyle = "Lined" | "Filled";

export type AnimProp =
  | "x"
  | "y"
  | "rotate"
  | "scale"
  | "scaleX"
  | "scaleY"
  | "opacity"
  | "pathLength"
  | "pathOffset";

export type Keyframes = Partial<Record<AnimProp, number[]>>;

export type Bezier = [number, number, number, number];

/** Same shapes DialKit's transition control returns, so the panel binds directly. */
export type MotionTransition =
  | { type: "easing"; duration: number; ease: Bezier }
  | {
      type: "spring";
      visualDuration?: number;
      bounce?: number;
      stiffness?: number;
      damping?: number;
      mass?: number;
    };

/** A point in the icon's viewBox coordinates (0–24 for a 24px grid). */
export interface Point {
  x: number;
  y: number;
}

export type RecipeId =
  | "none"
  | "ring"
  | "spin"
  | "nudge"
  | "draw"
  | "pop"
  | "beat"
  | "lift"
  | "wiggle"
  | "tilt"
  | "shake"
  | "blink"
  | "float"
  | "drop"
  | "orbit"
  | "stretch"
  | "fade"
  | "burst"
  | "flip";

export type ParamValue = number | string | boolean;

/** One moving piece of an icon. `pathIds: "*"` means the whole SVG (root). */
export interface MotionPart {
  id: string;
  label: string;
  pathIds: string[] | "*";
  origin: Point;
  recipe: RecipeId;
  params: Record<string, ParamValue>;
  transition: MotionTransition;
  delay: number;
}

export type MotionTrigger = "hover" | "click" | "loop" | "mount";

export interface MotionSpec {
  version: 1;
  iconId: string;
  variant: IconStyle;
  trigger: MotionTrigger;
  /** Pause between loop iterations, seconds (loop trigger only). */
  loopDelay: number;
  parts: MotionPart[];
  status: "auto" | "reviewed" | "custom";
  /** What produced an auto spec, e.g. "rule:bell" or "fallback:Weather". */
  source?: string;
  /** Authored motion intent, shown to the owner during review. */
  intent?: string;
  updatedAt: string;
}

/** Both styles' specs for one icon, as the gallery receives them. */
export type IconMotion = Partial<Record<IconStyle, MotionSpec | null>>;
