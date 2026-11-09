import { IconMetadata, VariantAnimation, IconVariant } from "../types";

export interface CodeGenOptions {
  size?: number;
  color?: string;
  strokeWidth?: number;
  componentName?: string;
  className?: string;
  syntax?: "motion" | "framer-motion";
}

export function generateReactFramerComponent(
  icon: IconMetadata,
  variant: IconVariant,
  animation: VariantAnimation,
  options: CodeGenOptions = {}
): string {
  const variantData = icon.variants[variant];
  if (!variantData) {
    return "// Error: Variant data not found for " + variant;
  }

  const rawName = icon.name.replace(/[^a-zA-Z0-9]/g, "");
  const baseName = rawName.charAt(0).toUpperCase() + rawName.slice(1);
  const compName = options.componentName || `${baseName}${variant}Icon`;
  const defaultSize = options.size || 24;
  const defaultStrokeWidth = options.strokeWidth || (variant === "Lined" ? 1.5 : undefined);
  const syntax = options.syntax || "motion";
  const importPackage = syntax === "motion" ? "motion/react" : "framer-motion";

  const paths = variantData.paths;
  const anims = animation.pathAnimations || [];
  const compAnim = animation.componentAnimation;
  const trigger = animation.trigger || "hover";

  // Build motion variants per path
  const pathVariantsCode = paths
    .map((p) => {
      const pAnim = anims.find((a) => a.pathId === p.id);
      if (!pAnim) {
        return `  // Path: ${p.label} (static)\n  const ${p.id}Variants = {};`;
      }

      let animateProps: Record<string, any> = {};
      let initialProps: Record<string, any> = {};

      switch (pAnim.type) {
        case "rotate":
          initialProps.rotate = 0;
          animateProps.rotate = pAnim.intensity || 15;
          break;
        case "translateX":
          initialProps.x = 0;
          animateProps.x = pAnim.intensity || 4;
          break;
        case "translateY":
          initialProps.y = 0;
          animateProps.y = pAnim.intensity || -4;
          break;
        case "scale":
          initialProps.scale = 1;
          animateProps.scale = 1 + (pAnim.intensity || 15) / 100;
          break;
        case "opacity":
          initialProps.opacity = 1;
          animateProps.opacity = Math.max(0, 1 + (pAnim.intensity || -50) / 100);
          break;
        case "pulse":
          initialProps.scale = 1;
          animateProps.scale = [1, 1 + (pAnim.intensity || 10) / 100, 1];
          break;
        case "wiggle":
          initialProps.rotate = 0;
          animateProps.rotate = [0, -(pAnim.intensity || 12), pAnim.intensity || 12, 0];
          break;
        default:
          animateProps.opacity = 1;
      }

      const repeatVal =
        pAnim.repeat === "Infinity"
          ? "Infinity"
          : typeof pAnim.repeat === "number"
          ? pAnim.repeat
          : 0;

      const transitionObj = `{
      duration: ${pAnim.duration || 0.3},
      delay: ${pAnim.delay || 0},
      ease: "${pAnim.ease || "easeInOut"}",
      ${repeatVal ? `repeat: ${repeatVal},` : ""}
      ${pAnim.repeatType ? `repeatType: "${pAnim.repeatType}",` : ""}
    }`;

      return `  // Path: ${p.label} (${pAnim.type})
  const ${p.id}Variants = {
    initial: ${JSON.stringify(initialProps)},
    animate: ${JSON.stringify(animateProps)},
    transition: ${transitionObj},
  };`;
    })
    .join("\n\n");

  // Component-level motion wrapper
  let wrapperMotionProps = "";
  if (compAnim && compAnim.type !== "none") {
    if (compAnim.type === "spring-bounce") {
      wrapperMotionProps = `whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.94 }} transition={{ type: "spring", stiffness: ${compAnim.stiffness || 400}, damping: ${compAnim.damping || 15} }}`;
    } else if (compAnim.type === "scale-press") {
      wrapperMotionProps = `whileHover={{ scale: ${compAnim.scale || 1.08} }} whileTap={{ scale: 0.92 }}`;
    } else if (compAnim.type === "shake") {
      wrapperMotionProps = `whileHover={{ rotate: [-3, 3, -3, 3, 0], transition: { duration: 0.4 } }}`;
    } else if (compAnim.type === "subtle-float") {
      wrapperMotionProps = `animate={{ y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}`;
    }
  }

  // Determine trigger props
  const isLoop = trigger === "loop" || trigger === "always";
  const isHover = trigger === "hover";
  const isClick = trigger === "click";

  const pathElementsCode = paths
    .map((p) => {
      const hasAnim = anims.some((a) => a.pathId === p.id);
      const strokeAttr = p.stroke ? `stroke="${p.stroke}"` : "";
      const fillAttr = p.fill ? `fill="${p.fill}"` : "";
      const swAttr = p.strokeWidth ? `strokeWidth={strokeWidth ?? ${p.strokeWidth}}` : "";

      if (!hasAnim) {
        return `        <path
          d="${p.d}"
          ${fillAttr}
          ${strokeAttr}
          ${swAttr}
          strokeLinecap="round"
          strokeLinejoin="round"
        />`;
      }

      let animBinding = "";
      if (isLoop) {
        animBinding = `initial="initial" animate="animate" variants={${p.id}Variants} transition={${p.id}Variants.transition}`;
      } else if (isHover) {
        animBinding = `variants={{ initial: ${p.id}Variants.initial, hover: ${p.id}Variants.animate }} transition={${p.id}Variants.transition}`;
      } else if (isClick) {
        animBinding = `variants={{ initial: ${p.id}Variants.initial, tap: ${p.id}Variants.animate }} transition={${p.id}Variants.transition}`;
      }

      return `        <motion.path
          d="${p.d}"
          ${fillAttr}
          ${strokeAttr}
          ${swAttr}
          strokeLinecap="round"
          strokeLinejoin="round"
          ${animBinding}
        />`;
    })
    .join("\n");

  const svgTriggerAttrs = isHover
    ? 'initial="initial" whileHover="hover"'
    : isClick
    ? 'initial="initial" whileTap="tap"'
    : "";

  return `import React from "react";
import { motion, HTMLMotionProps } from "${importPackage}";

export interface ${compName}Props extends HTMLMotionProps<"div"> {
  size?: number | string;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

/**
 * ${compName}
 * Icon: ${icon.name} (${icon.category})
 * Style: ${variant}
 * Trigger: ${trigger}
 * Package: ${importPackage}
 */
export const ${compName}: React.FC<${compName}Props> = ({
  size = ${defaultSize},
  color = "currentColor",
  strokeWidth = ${defaultStrokeWidth || 1.5},
  className = "",
  ...props
}) => {
${pathVariantsCode}

  return (
    <motion.div
      className={\`inline-flex items-center justify-center \${className}\`}
      style={{ width: size, height: size, color }}
      ${wrapperMotionProps}
      {...props}
    >
      <motion.svg
        width={size}
        height={size}
        viewBox="${variantData.viewBox}"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        ${svgTriggerAttrs}
        className="w-full h-full"
      >
${pathElementsCode}
      </motion.svg>
    </motion.div>
  );
};

export default ${compName};
`;
}
