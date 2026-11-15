// Compiles a MotionSpec into a standalone, lucide-animated-shaped React component:
// forwardRef + useImperativeHandle({ startAnimation, stopAnimation }), one useAnimation()
// shared by every part, and `normal` / `animate` variants per part.

import { compilePart } from "@/lib/motion/compile";
import { RECIPES } from "@/lib/motion/recipes";
import type { MotionPart, MotionSpec } from "@/lib/motion/types";
import type { IconMetadata, IconVariant, SemanticPath } from "@/lib/types";

export interface SpecCodeOptions {
  size?: number;
  strokeWidth?: number;
  color?: string;
  componentName?: string;
  syntax?: "motion" | "framer-motion";
}

const INF = "__INFINITY__";

/** JSON as a JS object literal (bare keys, Infinity kept), indented to sit inside the file. */
function literal(value: unknown, indent = 0): string {
  return JSON.stringify(value, (_k, v) => (v === Infinity ? INF : v), 2)
    .replace(new RegExp(`"${INF}"`, "g"), "Infinity")
    .replace(/"([a-zA-Z_$][\w$]*)":/g, "$1:")
    // Keep keyframe and easing arrays on one line: [0, -12, 10, 0].
    .replace(/\[\s*([-\d.e,\s]+?|Infinity)\s*\]/g, (_m, inner: string) => `[${inner.split(/\s*,\s*/).map((x) => x.trim()).join(", ")}]`)
    .split("\n")
    .join("\n" + " ".repeat(indent));
}

const constName = (id: string) =>
  `${id.replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_|_$/g, "").toUpperCase() || "PART"}_VARIANTS`;

const originStyle = (part: MotionPart) =>
  `{ transformBox: "view-box", originX: "${part.origin.x}px", originY: "${part.origin.y}px" }`;

export function generateSpecComponent(
  icon: IconMetadata,
  variant: IconVariant,
  spec: MotionSpec,
  options: SpecCodeOptions = {}
): string {
  const data = icon.variants[variant];
  if (!data) return `// No ${variant} version of ${icon.name}`;

  const base = icon.name.replace(/[^a-zA-Z0-9]/g, "");
  const requestedName = options.componentName || `${base.charAt(0).toUpperCase()}${base.slice(1)}${variant}Icon`;
  const name = /^\d/.test(requestedName) ? `Icon${requestedName}` : requestedName;
  const pkg = options.syntax === "framer-motion" ? "framer-motion" : "motion/react";
  const size = options.size ?? 24;
  const strokeWidth = options.strokeWidth ?? 1.5;
  const trigger = spec.trigger;
  const loop = trigger === "loop";

  const compiled = new Map<string, string>(); // part id → const name
  const decls: string[] = [];
  for (const part of spec.parts) {
    const v = compilePart(part, { loop, loopDelay: spec.loopDelay });
    if (!v) continue;
    let c = constName(part.id);
    while ([...compiled.values()].includes(c)) c = c.replace(/_VARIANTS$/, "_2_VARIANTS");
    compiled.set(part.id, c);
    decls.push(`const ${c}: Variants = ${literal(v)};`);
  }

  const movingPart = spec.parts.find((part) => part.recipe !== "none");
  const reducedVariants = movingPart ? compilePart(movingPart, { reducedMotion: true }) : null;
  if (reducedVariants) decls.push(`const REDUCED_MOTION_VARIANTS: Variants = ${literal(reducedVariants)};`);

  const usesStroke = data.paths.some((p) => p.stroke || !p.fill || p.fill === "none");

  const pathTag = (p: SemanticPath, part: MotionPart | null, pad: string) => {
    const fill = p.fill || "none";
    const stroke = p.stroke || (p.fill && p.fill !== "none" ? "none" : "currentColor");
    const attrs = [`d="${p.d}"`, `fill="${fill}"`, `stroke="${stroke}"`];
    if (stroke !== "none") {
      attrs.push(variant === "Filled" && p.strokeWidth !== undefined ? `strokeWidth={${p.strokeWidth}}` : `strokeWidth={strokeWidth}`);
      attrs.push(`strokeLinecap="${p.strokeLinecap ?? "round"}"`, `strokeLinejoin="${p.strokeLinejoin ?? "round"}"`);
    }
    if (p.fillRule) attrs.push(`fillRule="${p.fillRule}"`);
    const c = part && RECIPES[part.recipe].pathLevel ? compiled.get(part.id) : undefined;
    if (c && part) {
      return `${pad}<motion.path ${attrs.join(" ")} variants={reducedMotion ? REDUCED_MOTION_VARIANTS : ${c}} initial="normal" animate={controls} style={${originStyle(part)}} />`;
    }
    return `${pad}<path ${attrs.join(" ")} />`;
  };

  const root = spec.parts.find((p) => p.pathIds === "*") ?? null;
  const rootPathLevel = root ? RECIPES[root.recipe].pathLevel === true : false;
  const groups = spec.parts.filter((p) => p.pathIds !== "*");
  const claimed = new Set(groups.flatMap((g) => g.pathIds as string[]));
  const byId = new Map(data.paths.map((p) => [p.id, p]));

  const body: string[] = [];
  const pad = " ".repeat(10);
  for (const part of groups) {
    const ids = (part.pathIds as string[]).filter((id) => byId.has(id));
    if (!ids.length) continue;
    const c = RECIPES[part.recipe].pathLevel ? undefined : compiled.get(part.id);
    body.push(
      c
        ? `${pad}<motion.g variants={reducedMotion ? REDUCED_MOTION_VARIANTS : ${c}} initial="normal" animate={controls} style={${originStyle(part)}}>`
        : `${pad}<g>`
    );
    for (const id of ids) body.push(pathTag(byId.get(id)!, part, pad + "  "));
    body.push(c ? `${pad}</motion.g>` : `${pad}</g>`);
  }
  for (const p of data.paths) if (!claimed.has(p.id)) body.push(pathTag(p, rootPathLevel ? root : null, pad));

  const rootConst = root && !rootPathLevel ? compiled.get(root.id) : undefined;
  const rootOpen = rootConst
    ? `<motion.g variants={reducedMotion ? REDUCED_MOTION_VARIANTS : ${rootConst}} initial="normal" animate={controls} style={${originStyle(root!)}}>`
    : `<motion.g initial="normal" animate={controls}>`;

  const replay = `cancelReplay();\n      controls.set("normal");\n      replayFrame.current = requestAnimationFrame(() => {\n        replayFrame.current = null;\n        controls.start("animate");\n      });`;

  const handlers =
    trigger === "hover"
      ? `
    const handleMouseEnter = useCallback(
      (e: MouseEvent<HTMLDivElement>) => {
        if (isControlledRef.current) onMouseEnter?.(e);
        else controls.start("animate");
      },
      [controls, onMouseEnter]
    );

    const handleMouseLeave = useCallback(
      (e: MouseEvent<HTMLDivElement>) => {
        if (isControlledRef.current) onMouseLeave?.(e);
        else controls.start("normal");
      },
      [controls, onMouseLeave]
    );
`
      : trigger === "click"
        ? `
    const handleClick = useCallback(
      (e: MouseEvent<HTMLDivElement>) => {
        if (!isControlledRef.current) {
          ${replay.replace(/\n {6}/, "\n          ")}
        }
        onClick?.(e);
      },
      [controls, onClick, cancelReplay]
    );
`
        : `
    useEffect(() => {
      controls.start("animate");
    }, [controls]);
`;

  const destructured =
    trigger === "hover" ? "onMouseEnter, onMouseLeave, " : trigger === "click" ? "onClick, " : "";
  const divHandlers =
    trigger === "hover"
      ? ` onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}`
      : trigger === "click"
        ? ` onClick={handleClick}`
        : "";
  const reactImports = ["forwardRef", "useCallback", "useEffect", "useImperativeHandle", "useRef"];

  return `"use client";

import type { HTMLAttributes${trigger === "hover" || trigger === "click" ? ", MouseEvent" : ""} } from "react";
import { ${reactImports.sort().join(", ")} } from "react";
import type { Variants } from "${pkg}";
import { motion, useAnimation, useReducedMotion } from "${pkg}";

export interface ${name}Handle {
  startAnimation: () => void;
  stopAnimation: () => void;
}

interface ${name}Props extends HTMLAttributes<HTMLDivElement> {
  size?: number;${usesStroke ? "\n  strokeWidth?: number;" : ""}
}

${decls.join("\n\n")}

const ${name} = forwardRef<${name}Handle, ${name}Props>(
  ({ ${destructured}className, size = ${size},${usesStroke ? ` strokeWidth = ${strokeWidth},` : ""} ...props }, ref) => {
    const controls = useAnimation();
    const reducedMotion = useReducedMotion();
    const isControlledRef = useRef(false);
    const replayFrame = useRef<number | null>(null);
    const cancelReplay = useCallback(() => {
      if (replayFrame.current !== null) cancelAnimationFrame(replayFrame.current);
      replayFrame.current = null;
    }, []);
    useEffect(() => cancelReplay, [cancelReplay]);

    useImperativeHandle(ref, () => {
      isControlledRef.current = true;
      return {
        startAnimation: () => { cancelReplay(); controls.start("animate"); },
        stopAnimation: () => { cancelReplay(); controls.start("normal"); },
      };
    });
${handlers}
    return (
      <div className={className}${options.color && options.color !== "currentColor" ? ` style={{ color: ${JSON.stringify(options.color)} }}` : ""}${divHandlers} {...props}>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width={size}
          height={size}
          viewBox="${data.viewBox}"
          fill="none"
          style={{ overflow: "visible" }}
        >
        ${rootOpen}
${body.join("\n")}
        </motion.g>
        </svg>
      </div>
    );
  }
);

${name}.displayName = "${name}";

export { ${name} };
`;
}
