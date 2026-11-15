import { IMPORT_CATEGORIES, type ImportCategory } from "./types";

const words = (value: string) => value.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[^a-zA-Z0-9]+/g, " ").trim().toLowerCase();
const RULES: [ImportCategory, RegExp][] = [
  ["Weather", /\b(sun|sunny|rain|snow|cloud|weather|storm|wind|moon|temperature|thermometer)\b/],
  ["Finance", /\b(bank|wallet|credit|card|coin|cash|money|dollar|payment|invoice|receipt|bitcoin|currency)\b/],
  ["Ecommerce", /\b(shop|shopping|cart|basket|bag|store|delivery|package|barcode|coupon|checkout)\b/],
  ["Communication", /\b(chat|message|mail|email|inbox|send|conversation|comment|phone|call|megaphone)\b/],
  ["Users", /\b(user|users|person|people|profile|avatar|team|contact|account)\b/],
  ["Navigation", /\b(arrow|chevron|compass|direction|navigation|map|location|pin|route|gps)\b/],
  ["Devices", /\b(device|monitor|desktop|laptop|mobile|tablet|keyboard|mouse|printer|battery|wifi|wi fi|bluetooth|usb|server)\b/],
  ["Music", /\b(music|audio|headphone|headphones|speaker|volume|microphone|equalizer|playlist)\b/],
  ["Media", /\b(image|photo|picture|camera|video|film|play|pause|record|gallery)\b/],
  ["Health", /\b(heart|health|medical|hospital|pill|medicine|doctor|pulse|first aid)\b/],
  ["Food", /\b(food|burger|pizza|coffee|cup|drink|restaurant|apple|fruit|cake|bread|utensils)\b/],
  ["Sport", /\b(sport|ball|football|basketball|fitness|dumbbell|trophy|medal|tennis)\b/],
  ["Travel", /\b(travel|plane|flight|airport|car|bus|train|boat|ship|suitcase|passport|ticket|bicycle)\b/],
  ["Real Estate", /\b(house|building|property|estate|garage|apartment)\b/],
  ["Business", /\b(briefcase|business|chart|graph|report|presentation|analytics|meeting)\b/],
  ["Brand", /\b(logo|brand|github|google|apple logo|figma|facebook|instagram|twitter)\b/],
  ["Interface", /\b(home|search|settings|gear|bell|notification|menu|check|close|plus|minus|edit|pencil|trash|delete|copy|paste|file|folder|upload|download|lock|unlock|eye|filter|refresh|calendar|clock|star|bookmark|save|link|grid|list|toggle|slider|help|info|warning)\b/],
];

export function classifyIcon(filename: string, name: string, useCase: "auto" | ImportCategory) {
  // Recognized category folders are stronger evidence than a name or pack-wide fallback.
  const folders = filename.replace(/\\/g, "/").split("/").slice(0, -1).reverse();
  for (const folder of folders) {
    const category = IMPORT_CATEGORIES.find((c) => words(c) === words(folder));
    if (category) return { category, reason: `From the “${folder}” folder` };
  }
  const match = RULES.find(([, pattern]) => pattern.test(words(name)));
  if (match) return { category: match[0], reason: "Suggested from the icon name" };
  if (useCase !== "auto") return { category: useCase, reason: "From your pack’s default use case" };
  return { category: "Uncategorized" as const, reason: "No clear match. Choose a use case or keep Uncategorized." };
}

export function nameFromFile(filename: string) {
  return filename.replace(/\\/g, "/").split("/").pop()!.replace(/\.svg$/i, "")
    .replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").trim();
}
