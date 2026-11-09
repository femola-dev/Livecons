import { RawExtractedPath } from "./normalizer";
import { calculatePathBounds, PathBounds } from "./analyzer";
import { SemanticPath } from "../types";

export interface AnalyzedPathWithBounds extends RawExtractedPath {
  bounds: PathBounds;
}

/**
 * Assigns semantic labels and confidence ratings to SVG paths based on geometric heuristics.
 */
export function labelPaths(
  rawPaths: RawExtractedPath[],
  iconName: string,
  variant: "Lined" | "Filled"
): { paths: SemanticPath[]; lowConfidence: boolean } {
  if (rawPaths.length === 0) {
    return { paths: [], lowConfidence: true };
  }

  // 1. Compute bounds for all paths
  const analyzed: AnalyzedPathWithBounds[] = rawPaths.map((p) => ({
    ...p,
    bounds: calculatePathBounds(p.d),
  }));

  // Total area of icon
  const totalArea = analyzed.reduce((acc, p) => acc + p.bounds.area, 0) || 1;

  // Single path icon -> straightforward "body"
  if (analyzed.length === 1) {
    return {
      paths: [
        {
          id: analyzed[0].id,
          label: "body",
          role: "body",
          confidence: 0.98,
          d: analyzed[0].d,
          strokeWidth: analyzed[0].strokeWidth,
          fill: analyzed[0].fill,
          stroke: analyzed[0].stroke,
          bbox: {
            x: analyzed[0].bounds.minX,
            y: analyzed[0].bounds.minY,
            width: analyzed[0].bounds.width,
            height: analyzed[0].bounds.height,
            area: analyzed[0].bounds.area,
          },
        },
      ],
      lowConfidence: false,
    };
  }

  // 2-path icon -> larger is body, smaller is accent/handle/line/detail
  if (analyzed.length === 2) {
    const [p1, p2] = analyzed;
    const isP1Larger = p1.bounds.area >= p2.bounds.area;
    const body = isP1Larger ? p1 : p2;
    const second = isP1Larger ? p2 : p1;

    let secondLabel = "accent";
    let secondRole: SemanticPath["role"] = "accent";

    // Position heuristics for second path
    if (second.bounds.cy < body.bounds.minY + 4) {
      secondLabel = "top-accent";
    } else if (second.bounds.cy > body.bounds.maxY - 4) {
      secondLabel = "bottom-accent";
    } else if (second.bounds.height < 3 && second.bounds.width > 5) {
      secondLabel = "line";
      secondRole = "line";
    } else if (second.bounds.area < 15) {
      secondLabel = "dot";
      secondRole = "detail";
    }

    const ratio = Math.min(p1.bounds.area, p2.bounds.area) / Math.max(p1.bounds.area, p2.bounds.area);
    const confidence = ratio < 0.8 ? 0.92 : 0.82;

    const resultPaths: SemanticPath[] = [
      {
        id: body.id,
        label: "body",
        role: "body",
        confidence: 0.95,
        d: body.d,
        strokeWidth: body.strokeWidth,
        fill: body.fill,
        stroke: body.stroke,
        bbox: {
          x: body.bounds.minX,
          y: body.bounds.minY,
          width: body.bounds.width,
          height: body.bounds.height,
          area: body.bounds.area,
        },
      },
      {
        id: second.id,
        label: secondLabel,
        role: secondRole,
        confidence,
        d: second.d,
        strokeWidth: second.strokeWidth,
        fill: second.fill,
        stroke: second.stroke,
        bbox: {
          x: second.bounds.minX,
          y: second.bounds.minY,
          width: second.bounds.width,
          height: second.bounds.height,
          area: second.bounds.area,
        },
      },
    ];

    // Maintain original path order by ID
    resultPaths.sort((a, b) => a.id.localeCompare(b.id));

    return {
      paths: resultPaths,
      lowConfidence: confidence < 0.75,
    };
  }

  // 3+ paths: multi-element choreography
  // Sort paths by area descending to find the primary structural body
  const sortedByArea = [...analyzed].sort((a, b) => b.bounds.area - a.bounds.area);
  const primaryBody = sortedByArea[0];

  let hasLowConfidence = false;

  const resultPaths: SemanticPath[] = analyzed.map((p, idx) => {
    let label = `element-${idx + 1}`;
    let role: SemanticPath["role"] = "detail";
    let confidence = 0.85;

    if (p.id === primaryBody.id) {
      label = "body";
      role = "body";
      confidence = 0.94;
    } else {
      // Geometric heuristics
      const isTop = p.bounds.cy < 8;
      const isBottom = p.bounds.cy > 16;
      const isHorizontalLine = p.bounds.height <= 2.5 && p.bounds.width >= 5;
      const isVerticalLine = p.bounds.width <= 2.5 && p.bounds.height >= 5;
      const isSmallDot = p.bounds.area < 12;

      if (isHorizontalLine) {
        if (isTop) label = "line-top";
        else if (isBottom) label = "line-bottom";
        else label = `line-${idx}`;
        role = "line";
        confidence = 0.88;
      } else if (isVerticalLine) {
        label = `bar-${idx}`;
        role = "accent";
        confidence = 0.85;
      } else if (isSmallDot) {
        label = isTop ? "accent-dot" : `detail-dot-${idx}`;
        role = "detail";
        confidence = 0.86;
      } else if (isTop) {
        label = "top-accent";
        role = "accent";
        confidence = 0.82;
      } else if (isBottom) {
        label = "bottom-accent";
        role = "accent";
        confidence = 0.82;
      } else {
        label = `accent-${idx}`;
        role = "accent";
        confidence = 0.74; // marginally lower
      }
    }

    if (confidence < 0.75) {
      hasLowConfidence = true;
    }

    return {
      id: p.id,
      label,
      role,
      confidence: Math.round(confidence * 100) / 100,
      d: p.d,
      strokeWidth: p.strokeWidth,
      fill: p.fill,
      stroke: p.stroke,
      bbox: {
        x: p.bounds.minX,
        y: p.bounds.minY,
        width: p.bounds.width,
        height: p.bounds.height,
        area: p.bounds.area,
      },
    };
  });

  return {
    paths: resultPaths,
    lowConfidence: hasLowConfidence,
  };
}
