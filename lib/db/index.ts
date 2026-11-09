import fs from "fs";
import path from "path";
import { IconMetadata, IconAnimationConfig, Library } from "../types";

const DB_DIR = path.join(process.cwd(), "db");
const ICONS_REGISTRY_PATH = path.join(DB_DIR, "icons-registry.json");
const ANIMATIONS_REGISTRY_PATH = path.join(DB_DIR, "animations-registry.json");
const LIBRARIES_PATH = path.join(DB_DIR, "libraries.json");

export function ensureDbDirs() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
}

export function getAllLibraries(): Library[] {
  ensureDbDirs();
  if (!fs.existsSync(LIBRARIES_PATH)) {
    return [];
  }
  try {
    return JSON.parse(fs.readFileSync(LIBRARIES_PATH, "utf-8"));
  } catch {
    return [];
  }
}

export function saveLibraries(libraries: Library[]): void {
  ensureDbDirs();
  fs.writeFileSync(LIBRARIES_PATH, JSON.stringify(libraries, null, 2), "utf-8");
}

export function getAllIcons(): IconMetadata[] {
  ensureDbDirs();
  if (!fs.existsSync(ICONS_REGISTRY_PATH)) {
    return [];
  }
  try {
    return JSON.parse(fs.readFileSync(ICONS_REGISTRY_PATH, "utf-8"));
  } catch {
    return [];
  }
}

export function saveAllIcons(icons: IconMetadata[]): void {
  ensureDbDirs();
  fs.writeFileSync(ICONS_REGISTRY_PATH, JSON.stringify(icons, null, 2), "utf-8");
}

export function getAllAnimations(): Record<string, IconAnimationConfig> {
  ensureDbDirs();
  if (!fs.existsSync(ANIMATIONS_REGISTRY_PATH)) {
    return {};
  }
  try {
    return JSON.parse(fs.readFileSync(ANIMATIONS_REGISTRY_PATH, "utf-8"));
  } catch {
    return {};
  }
}

export function saveAllAnimations(animations: Record<string, IconAnimationConfig>): void {
  ensureDbDirs();
  fs.writeFileSync(ANIMATIONS_REGISTRY_PATH, JSON.stringify(animations, null, 2), "utf-8");
}

export function saveSingleAnimation(config: IconAnimationConfig): void {
  const all = getAllAnimations();
  all[config.iconId] = config;
  saveAllAnimations(all);
}

export function getIconById(id: string): { icon: IconMetadata | null; animation: IconAnimationConfig | null } {
  const icons = getAllIcons();
  const icon = icons.find((i) => i.id === id) || null;
  const animations = getAllAnimations();
  const animation = animations[id] || null;
  return { icon, animation };
}
