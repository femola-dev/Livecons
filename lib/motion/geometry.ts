// Path geometry for auto-assignment: bounds, length and endpoints.
// Handles the commands the Livecons export uses (M L H V C Z, absolute and relative,
// plus S/Q/T approximated through their control points).

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  area: number;
}

export interface PathGeometry {
  id: string;
  bounds: Bounds;
  length: number;
  start: [number, number];
  end: [number, number];
  closed: boolean;
}

const TOKEN = /([MmLlHhVvCcSsQqTtZzAa])|(-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/g;

function cubicAt(p0: number, p1: number, p2: number, p3: number, t: number) {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
}

export function measurePath(id: string, d: string): PathGeometry {
  const tokens: (string | number)[] = [];
  for (const m of d.matchAll(TOKEN)) tokens.push(m[1] ?? Number(m[2]));

  const pts: [number, number][] = [];
  let length = 0;
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  let cmd = "M";
  let i = 0;
  let closed = false;
  let start: [number, number] | null = null;

  const lineTo = (nx: number, ny: number) => {
    length += Math.hypot(nx - x, ny - y);
    x = nx;
    y = ny;
    pts.push([x, y]);
  };
  const next = () => Number(tokens[i++]);

  while (i < tokens.length) {
    if (typeof tokens[i] === "string") cmd = tokens[i++] as string;
    const rel = cmd === cmd.toLowerCase();
    const C = cmd.toUpperCase();
    const ox = rel ? x : 0;
    const oy = rel ? y : 0;

    if (C === "Z") {
      lineTo(sx, sy);
      closed = true;
      continue;
    }
    if (C === "M") {
      x = next() + ox;
      y = next() + oy;
      sx = x;
      sy = y;
      pts.push([x, y]);
      if (!start) start = [x, y];
      cmd = rel ? "l" : "L"; // implicit lineto after the first pair
    } else if (C === "L" || C === "T") {
      lineTo(next() + ox, next() + oy);
    } else if (C === "H") {
      lineTo(next() + ox, y);
    } else if (C === "V") {
      lineTo(x, next() + oy);
    } else if (C === "C" || C === "S" || C === "Q") {
      const n = C === "C" ? 3 : 2;
      const coords: [number, number][] = [];
      for (let k = 0; k < n; k++) coords.push([next() + ox, next() + oy]);
      const [c1, c2, e] =
        C === "C" ? coords : [coords[0], coords[0], coords[1]];
      let px = x;
      let py = y;
      for (let s = 1; s <= 12; s++) {
        const t = s / 12;
        const qx = cubicAt(x, c1[0], c2[0], e[0], t);
        const qy = cubicAt(y, c1[1], c2[1], e[1], t);
        length += Math.hypot(qx - px, qy - py);
        pts.push([qx, qy]);
        px = qx;
        py = qy;
      }
      x = e[0];
      y = e[1];
    } else if (C === "A") {
      // SVG endpoint-to-center conversion. Arcs need their extrema, not just their
      // endpoints: a bell's arch or a circle can otherwise get a pivot at its base.
      let rx = Math.abs(next()), ry = Math.abs(next());
      const phi = next() * Math.PI / 180, large = next(), sweep = next();
      const ex = next() + ox, ey = next() + oy;
      if (!rx || !ry || (x === ex && y === ey)) { lineTo(ex, ey); continue; }
      const cos = Math.cos(phi), sin = Math.sin(phi);
      const xp = cos * (x - ex) / 2 + sin * (y - ey) / 2;
      const yp = -sin * (x - ex) / 2 + cos * (y - ey) / 2;
      const radiusScale = Math.sqrt(xp * xp / (rx * rx) + yp * yp / (ry * ry));
      if (radiusScale > 1) { rx *= radiusScale; ry *= radiusScale; }
      const numerator = rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp;
      const denominator = rx * rx * yp * yp + ry * ry * xp * xp;
      const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, numerator / denominator));
      const cxp = k * rx * yp / ry, cyp = -k * ry * xp / rx;
      const cx = cos * cxp - sin * cyp + (x + ex) / 2;
      const cy = sin * cxp + cos * cyp + (y + ey) / 2;
      const theta = Math.atan2((yp - cyp) / ry, (xp - cxp) / rx);
      let delta = Math.atan2((-yp - cyp) / ry, (-xp - cxp) / rx) - theta;
      if (sweep && delta < 0) delta += 2 * Math.PI;
      if (!sweep && delta > 0) delta -= 2 * Math.PI;
      const steps = Math.max(2, Math.ceil(Math.abs(delta) * 24 / Math.PI));
      const fractions = Array.from({ length: steps }, (_, n) => (n + 1) / steps);
      // Include exact X/Y extrema, even on rotated ellipses.
      for (const angle of [Math.atan2(-ry * sin, rx * cos), Math.atan2(ry * cos, rx * sin)]) {
        for (const candidate of [angle, angle + Math.PI]) {
          let offset = ((candidate - theta) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
          if (delta < 0 && offset > 0) offset -= 2 * Math.PI;
          const fraction = offset / delta;
          if (fraction > 0 && fraction < 1) fractions.push(fraction);
        }
      }
      for (const fraction of fractions.sort((a, b) => a - b)) {
        const angle = theta + delta * fraction;
        lineTo(cx + rx * cos * Math.cos(angle) - ry * sin * Math.sin(angle), cy + rx * sin * Math.cos(angle) + ry * cos * Math.sin(angle));
      }
      x = ex; y = ey;
    } else {
      i++; // unknown token; skip
    }
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [px, py] of pts) {
    if (px < minX) minX = px;
    if (py < minY) minY = py;
    if (px > maxX) maxX = px;
    if (py > maxY) maxY = py;
  }
  if (!pts.length) minX = minY = maxX = maxY = 0;
  const w = maxX - minX;
  const h = maxY - minY;
  return {
    id,
    bounds: { minX, minY, maxX, maxY, w, h, cx: minX + w / 2, cy: minY + h / 2, area: Math.max(w, 0.5) * Math.max(h, 0.5) },
    length,
    start: start ?? [0, 0],
    end: [x, y],
    closed,
  };
}

export function unionBounds(list: Bounds[]): Bounds {
  const minX = Math.min(...list.map((b) => b.minX));
  const minY = Math.min(...list.map((b) => b.minY));
  const maxX = Math.max(...list.map((b) => b.maxX));
  const maxY = Math.max(...list.map((b) => b.maxY));
  const w = maxX - minX;
  const h = maxY - minY;
  return { minX, minY, maxX, maxY, w, h, cx: minX + w / 2, cy: minY + h / 2, area: w * h };
}

export function contains(outer: Bounds, inner: Bounds, tolerance = 0.6): boolean {
  return (
    inner.minX >= outer.minX - tolerance &&
    inner.minY >= outer.minY - tolerance &&
    inner.maxX <= outer.maxX + tolerance &&
    inner.maxY <= outer.maxY + tolerance
  );
}
