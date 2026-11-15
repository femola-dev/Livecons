import { optimize } from "svgo/lib/svgo";
import type { XastElement } from "svgo/lib/types";
import type { RawExtractedPath } from "../svg/normalizer";

const TAGS = new Set(["svg", "g", "path", "circle", "ellipse", "rect", "line", "polygon", "polyline", "title", "desc"]);
const ATTRS = new Set(["xmlns", "version", "id", "class", "viewBox", "width", "height", "x", "y", "cx", "cy", "r", "rx", "ry", "x1", "x2", "y1", "y2", "d", "points", "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "fill-rule", "clip-rule", "transform", "opacity", "fill-opacity", "stroke-opacity", "stroke-miterlimit", "preserveAspectRatio"]);
const INHERITED = ["fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "fill-rule"];
const escape = (value: string) => value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]!));

function validatePath(d: string) {
  const counts: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
  const number = /[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:[eE][-+]?\d+)?/y;
  let cursor = 0, command = "", groups = 0, drawable = false, started = false;
  while (cursor < d.length) {
    while (/\s/.test(d[cursor] ?? "") && cursor < d.length) cursor++;
    if (cursor === d.length) break;
    if (/[a-z]/i.test(d[cursor])) {
      if (command && counts[command] && groups === 0) throw new Error("Incomplete SVG path command.");
      command = d[cursor++].toUpperCase();
      if (!(command in counts) || (!started && command !== "M")) throw new Error("Invalid SVG path command.");
      started = true;
      groups = 0;
      if (command === "Z") continue;
    }
    if (!command || command === "Z") throw new Error("Invalid SVG path coordinates.");
    for (let arg = 0; arg < counts[command]; arg++) {
      while (cursor < d.length && /[\s,]/.test(d[cursor])) cursor++;
      if (command === "A" && (arg === 3 || arg === 4)) {
        if (!/[01]/.test(d[cursor] ?? "")) throw new Error("Invalid SVG arc flag.");
        cursor++;
      } else {
        number.lastIndex = cursor;
        const value = number.exec(d);
        if (!value || !Number.isFinite(Number(value[0])) || Math.abs(Number(value[0])) > 1e6) throw new Error("Invalid or excessive SVG path coordinates.");
        cursor = number.lastIndex;
      }
    }
    if (command !== "M" || groups > 0) drawable = true;
    groups++;
  }
  if (!drawable || (counts[command] && !groups)) throw new Error("No complete drawable SVG path data.");
}

/** Upload boundary: parse XML, reject unsupported artwork, bake transforms, retain path identity. */
export function normalizeUpload(svg: string) {
  if (/<!DOCTYPE|<!ENTITY/i.test(svg)) throw new Error("Export SVG without a DOCTYPE or XML entities.");
  const paths: RawExtractedPath[] = [];
  let roots = 0;
  const inherited = new Map<XastElement, Record<string, string>>();
  optimize(svg, {
    floatPrecision: 5,
    plugins: [
      "convertStyleToAttrs",
      { name: "validate-upload", fn: () => ({ element: { enter(node, parent) {
        if (!TAGS.has(node.name)) throw new Error(`Unsupported <${node.name}>. Export as paths without text, masks, gradients, or embedded images.`);
        if (node.name === "svg" && (parent.type !== "root" || ++roots > 1)) throw new Error("Use one SVG canvas per file.");
        for (const [key, value] of Object.entries(node.attributes)) {
          if (!ATTRS.has(key)) throw new Error(`Unsupported ${key} attribute. Export a plain SVG with presentation attributes.`);
          if (/url\s*\(|javascript:|[<>]/i.test(value)) throw new Error("SVG references and active content are not supported.");
          if (["opacity", "fill-opacity", "stroke-opacity"].includes(key) && Number(value) !== 1) throw new Error("Transparent artwork is not supported yet. Export opaque paths.");
          if (key === "stroke-miterlimit" && Number(value) !== 4) throw new Error("Custom miter limits are not supported. Outline strokes before importing.");
        }
        delete node.attributes.id;
        delete node.attributes.class;
        if (node.name === "path") validatePath(node.attributes.d ?? "");
        if (node.name === "rect" && (node.attributes.rx || node.attributes.ry)) {
          const a = node.attributes;
          const x = Number(a.x || 0), y = Number(a.y || 0), w = Number(a.width), h = Number(a.height);
          const rx = Math.min(Number(a.rx ?? a.ry), w / 2), ry = Math.min(Number(a.ry ?? a.rx), h / 2);
          if (![x, y, w, h, rx, ry].every(Number.isFinite) || w <= 0 || h <= 0 || rx < 0 || ry < 0) throw new Error("Invalid rounded rectangle geometry.");
          node.name = "path";
          node.attributes.d = `M${x + rx} ${y}H${x + w - rx}A${rx} ${ry} 0 0 1 ${x + w} ${y + ry}V${y + h - ry}A${rx} ${ry} 0 0 1 ${x + w - rx} ${y + h}H${x + rx}A${rx} ${ry} 0 0 1 ${x} ${y + h - ry}V${y + ry}A${rx} ${ry} 0 0 1 ${x + rx} ${y}Z`;
          for (const key of ["x", "y", "width", "height", "rx", "ry"]) delete node.attributes[key];
        }
      } } }) },
      "removeComments", "removeTitle", "removeDesc",
      { name: "normalize-grid", fn: () => ({ element: { enter(node) {
        if (node.name !== "svg") return;
        const a = node.attributes;
        const box = a.viewBox ? a.viewBox.trim().split(/[\s,]+/).map(Number) : [0, 0, Number(a.width ?? 24), Number(a.height ?? 24)];
        if (box.length !== 4 || !box.every(Number.isFinite) || box[2] <= 0 || box[3] <= 0) throw new Error("SVG needs a valid viewBox or numeric width and height.");
        const [x, y, w, h] = box, scale = 24 / Math.max(w, h);
        const attrs: Record<string, string> = { fill: "currentColor", ...Object.fromEntries(Object.entries(a).filter(([key]) => INHERITED.includes(key))) };
        attrs.transform = `matrix(${scale} 0 0 ${scale} ${(24 - w * scale) / 2 - x * scale} ${(24 - h * scale) / 2 - y * scale})${a.transform ? ` ${a.transform}` : ""}`;
        node.children = [{ type: "element", name: "g", attributes: attrs, children: node.children }];
        node.attributes = { xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", width: "24", height: "24" };
      } } }) },
      { name: "convertShapeToPath", params: { convertArcs: true } },
      "convertTransform", "moveGroupAttrsToElems", "collapseGroups", "moveGroupAttrsToElems",
      // Resolve presentation inheritance before baking transforms (stroke widths must scale too).
      { name: "inherit-paint", fn: () => ({ element: { enter(node, parent) {
        const attrs = { ...(parent.type === "element" ? inherited.get(parent) : {}) };
        for (const key of INHERITED) if (node.attributes[key] !== undefined) attrs[key] = node.attributes[key];
        inherited.set(node, attrs);
        if (node.name === "path") Object.assign(node.attributes, attrs);
      } } }) },
      { name: "convertPathData", params: { applyTransforms: true, applyTransformsStroked: true } },
      { name: "collect-paths", fn: () => ({ element: { enter(node) {
        if (node.name === "g" && node.attributes.transform) throw new Error("Could not flatten a group transform. Outline transforms and export again.");
        if (node.name !== "path" && node.name !== "g" && node.name !== "svg") throw new Error(`Could not convert <${node.name}> to paths.`);
        if (node.name !== "path") return;
        const a = node.attributes;
        if (a.transform) throw new Error("Could not flatten a path transform. Outline transforms and export again.");
        validatePath(a.d ?? "");
        const paint = (v: string | undefined, fallback: string) => {
          const value = v ?? fallback;
          if (!/^(?:none|currentColor|[a-z]+|#[\da-f]{3,8}|rgba?\([\d.,%\s]+\))$/i.test(value)) throw new Error("Unsupported paint. Use solid SVG fills and strokes.");
          return /^(?:black|#000|#000000)$/i.test(value) ? "currentColor" : value;
        };
        const fill = paint(a.fill, "currentColor"), stroke = paint(a.stroke, "none");
        const strokeWidth = a["stroke-width"] === undefined ? (stroke !== "none" ? 1 : undefined) : Number(a["stroke-width"]);
        if (strokeWidth !== undefined && (!Number.isFinite(strokeWidth) || strokeWidth < 0)) throw new Error("Invalid stroke width.");
        if (a["stroke-linecap"] && !["butt", "round", "square"].includes(a["stroke-linecap"])) throw new Error("Invalid stroke linecap.");
        if (a["stroke-linejoin"] && !["miter", "round", "bevel"].includes(a["stroke-linejoin"])) throw new Error("Invalid stroke linejoin.");
        if (a["fill-rule"] && !["nonzero", "evenodd"].includes(a["fill-rule"])) throw new Error("Invalid fill rule.");
        if (a["stroke-miterlimit"] && Number(a["stroke-miterlimit"]) !== 4) throw new Error("Custom miter limits are not supported. Outline strokes before importing.");
        paths.push({ id: `path-${paths.length}`, d: a.d, fill, stroke, strokeWidth,
          strokeLinecap: a["stroke-linecap"] ?? "butt", strokeLinejoin: a["stroke-linejoin"] ?? "miter",
          fillRule: (a["fill-rule"] ?? "nonzero") as "nonzero" | "evenodd" });
      } } }) },
    ],
  });
  if (roots !== 1 || !paths.length) throw new Error("No drawable paths found in this SVG.");
  if (paths.length > 200) throw new Error("Use icons with 200 paths or fewer.");
  const normalizedSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">${paths.map((p) => `<path id="${p.id}" d="${escape(p.d)}" fill="${escape(p.fill!)}" stroke="${escape(p.stroke!)}"${p.strokeWidth !== undefined ? ` stroke-width="${p.strokeWidth}"` : ""} stroke-linecap="${p.strokeLinecap}" stroke-linejoin="${p.strokeLinejoin}" fill-rule="${p.fillRule}"/>`).join("")}</svg>`;
  return { paths, normalizedSvg, viewBox: "0 0 24 24" };
}
