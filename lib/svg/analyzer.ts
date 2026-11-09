/**
 * SVG Path Geometry Analyzer
 * Computes bounding boxes, centers, and relative dimensions from SVG path `d` strings.
 */

export interface PathBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
  area: number;
}

/**
 * Parses SVG path `d` coordinate points to calculate an approximate bounding box.
 */
export function calculatePathBounds(d: string): PathBounds {
  // Extract all numbers following command letters or standalone
  const numRegex = /[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?/g;
  const numbers: number[] = [];
  let match: RegExpExecArray | null;

  while ((match = numRegex.exec(d)) !== null) {
    numbers.push(parseFloat(match[0]));
  }

  if (numbers.length < 2) {
    return {
      minX: 0,
      minY: 0,
      maxX: 24,
      maxY: 24,
      width: 24,
      height: 24,
      cx: 12,
      cy: 12,
      area: 576,
    };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  // Approximate coordinate pairs (even indices = X, odd indices = Y)
  for (let i = 0; i < numbers.length - 1; i += 2) {
    const x = numbers[i];
    const y = numbers[i + 1];

    if (!isNaN(x) && x >= -50 && x <= 100) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
    }
    if (!isNaN(y) && y >= -50 && y <= 100) {
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  if (!isFinite(minX) || !isFinite(maxX)) {
    minX = 0;
    maxX = 24;
  }
  if (!isFinite(minY) || !isFinite(maxY)) {
    minY = 0;
    maxY = 24;
  }

  const width = Math.max(0.1, maxX - minX);
  const height = Math.max(0.1, maxY - minY);
  const cx = minX + width / 2;
  const cy = minY + height / 2;
  const area = width * height;

  return {
    minX: Math.round(minX * 100) / 100,
    minY: Math.round(minY * 100) / 100,
    maxX: Math.round(maxX * 100) / 100,
    maxY: Math.round(maxY * 100) / 100,
    width: Math.round(width * 100) / 100,
    height: Math.round(height * 100) / 100,
    cx: Math.round(cx * 100) / 100,
    cy: Math.round(cy * 100) / 100,
    area: Math.round(area * 100) / 100,
  };
}
