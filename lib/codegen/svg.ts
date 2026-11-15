import type { IconMetadata, IconVariant } from "@/lib/types";

const xml = (value: string) => value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]!));

export function generateStaticSvg(icon: IconMetadata, variant: IconVariant, size: number, stroke: number, color: string) {
  const data = icon.variants[variant];
  if (!data) return "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${xml(data.viewBox)}" fill="none" color="${xml(color)}">\n${data.paths.map((p) => `  <path d="${xml(p.d)}" fill="${xml(p.fill || "none")}" stroke="${xml(p.stroke || (p.fill && p.fill !== "none" ? "none" : "currentColor"))}" stroke-width="${variant === "Lined" ? stroke : p.strokeWidth ?? 1.5}" stroke-linecap="${p.strokeLinecap ?? "round"}" stroke-linejoin="${p.strokeLinejoin ?? "round"}"${p.fillRule ? ` fill-rule="${p.fillRule}"` : ""} />`).join("\n")}\n</svg>`;
}

