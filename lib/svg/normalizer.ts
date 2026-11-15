/**
 * SVG Normalizer
 * Standardizes SVG attributes, cleans up Figma export artifacts, and extracts path data.
 */

export interface RawExtractedPath {
  id: string;
  d: string;
  strokeWidth?: number;
  fill?: string;
  stroke?: string;
  strokeLinecap?: string;
  strokeLinejoin?: string;
  fillRule?: "nonzero" | "evenodd";
}

export interface NormalizedSvgResult {
  viewBox: string;
  normalizedSvg: string;
  paths: RawExtractedPath[];
  warnings: string[];
}

export function normalizeSvg(
  svgContent: string,
  variant: "Lined" | "Filled"
): NormalizedSvgResult {
  const warnings: string[] = [];

  // Basic validation
  if (!svgContent || !svgContent.includes("<svg")) {
    return {
      viewBox: "0 0 24 24",
      normalizedSvg: "",
      paths: [],
      warnings: ["Empty or invalid SVG markup"],
    };
  }

  // Extract viewBox or default to 0 0 24 24
  const viewBoxMatch = svgContent.match(/viewBox=["']([^"']+)["']/i);
  const viewBox = viewBoxMatch ? viewBoxMatch[1] : "0 0 24 24";

  // Clean attributes and replace colors with currentColor
  let cleaned = svgContent
    // Replace black or hex fills/strokes with currentColor
    // (#1xxxxx and #2xxxxx cover near-black Figma greys such as #231F20)
    .replace(/fill=["'](?:black|#000(?:000)?|#[12][0-9a-fA-F]{5})["']/gi, 'fill="currentColor"')
    .replace(/stroke=["'](?:black|#000(?:000)?|#[12][0-9a-fA-F]{5})["']/gi, 'stroke="currentColor"')
    // Remove figma metadata, comments, or ids
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/id=["'][^"']*["']/gi, "");

  // Extract all <path> tags
  const pathRegex = /<path\b([^>]*)\/?>/gi;
  const paths: RawExtractedPath[] = [];
  let match: RegExpExecArray | null;
  let pathIndex = 0;

  while ((match = pathRegex.exec(cleaned)) !== null) {
    const attrs = match[1];

    // Extract d attribute
    const dMatch = attrs.match(/\bd=["']([^"']+)["']/i);
    if (!dMatch || !dMatch[1].trim()) {
      continue;
    }
    const d = dMatch[1].trim();

    // Extract stroke-width
    const swMatch = attrs.match(/\bstroke-width=["']([^"']+)["']/i);
    const strokeWidth = swMatch ? parseFloat(swMatch[1]) : (variant === "Lined" ? 1.5 : undefined);

    // Extract fill
    const fillMatch = attrs.match(/\bfill=["']([^"']+)["']/i);
    let fill = fillMatch ? fillMatch[1] : undefined;

    // Extract stroke
    const strokeMatch = attrs.match(/\bstroke=["']([^"']+)["']/i);
    let stroke = strokeMatch ? strokeMatch[1] : undefined;

    // Set defaults according to variant if unspecified
    if (variant === "Lined") {
      if (!stroke && !fill) stroke = "currentColor";
      if (!fill) fill = "none";
    } else {
      if (!fill && !stroke) fill = "currentColor";
    }

    // Extract stroke linecap/join
    const lcMatch = attrs.match(/\bstroke-linecap=["']([^"']+)["']/i);
    const ljMatch = attrs.match(/\bstroke-linejoin=["']([^"']+)["']/i);

    paths.push({
      id: `path-${pathIndex}`,
      d,
      strokeWidth,
      fill,
      stroke,
      strokeLinecap: lcMatch ? lcMatch[1] : "round",
      strokeLinejoin: ljMatch ? ljMatch[1] : "round",
    });

    pathIndex++;
  }

  // Handle case where icon uses <circle>, <rect>, or <ellipse> instead of <path>
  const circleRegex = /<circle\b([^>]*)\/?>/gi;
  while ((match = circleRegex.exec(cleaned)) !== null) {
    const attrs = match[1];
    const cxMatch = attrs.match(/\bcx=["']([^"']+)["']/i);
    const cyMatch = attrs.match(/\bcy=["']([^"']+)["']/i);
    const rMatch = attrs.match(/\br=["']([^"']+)["']/i);
    if (cxMatch && cyMatch && rMatch) {
      const cx = parseFloat(cxMatch[1]);
      const cy = parseFloat(cyMatch[1]);
      const r = parseFloat(rMatch[1]);
      // Convert circle to SVG path data (2 arcs)
      const d = `M ${cx - r} ${cy} a ${r} ${r} 0 1 0 ${r * 2} 0 a ${r} ${r} 0 1 0 -${r * 2} 0`;
      paths.push({
        id: `path-${pathIndex++}`,
        d,
        strokeWidth: variant === "Lined" ? 1.5 : undefined,
        fill: variant === "Filled" ? "currentColor" : "none",
        stroke: variant === "Lined" ? "currentColor" : undefined,
      });
    }
  }

  if (paths.length === 0) {
    warnings.push("No drawable paths detected in SVG");
  }

  // Re-generate standard clean SVG string
  const cleanPathsXml = paths
    .map((p) => {
      const parts = [`<path id="${p.id}" d="${p.d}"`];
      if (p.fill) parts.push(`fill="${p.fill}"`);
      if (p.stroke) parts.push(`stroke="${p.stroke}"`);
      if (p.strokeWidth) parts.push(`stroke-width="${p.strokeWidth}"`);
      if (p.strokeLinecap) parts.push(`stroke-linecap="${p.strokeLinecap}"`);
      if (p.strokeLinejoin) parts.push(`stroke-linejoin="${p.strokeLinejoin}"`);
      parts.push("/>");
      return "  " + parts.join(" ");
    })
    .join("\n");

  const normalizedSvg = `<svg width="24" height="24" viewBox="${viewBox}" fill="none" xmlns="http://www.w3.org/2000/svg">\n${cleanPathsXml}\n</svg>`;

  return {
    viewBox,
    normalizedSvg,
    paths,
    warnings,
  };
}
