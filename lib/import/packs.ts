import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { getAllIcons, getAllLibraries } from "../db";
import { labelPaths } from "../svg/labeler";
import { autoSpec } from "../motion/assign";
import { paceSpec } from "../motion/expressive";
import { slugify } from "../motion/store";
import type { IconMetadata, IconVariant, Library, SemanticPath } from "../types";
import type { MotionSpec } from "../motion/types";
import { normalizeUpload } from "./normalize";
import { classifyIcon, nameFromFile } from "./classify";
import { IMPORT_CATEGORIES, IMPORT_LIMITS, type ImportRequest, type ImportPreview, type ImportResult } from "./types";

export class ImportError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}
const validStyle = (v: unknown): v is IconVariant => v === "Lined" || v === "Filled";
const validCategory = (v: unknown) => IMPORT_CATEGORIES.includes(v as typeof IMPORT_CATEGORIES[number]);
const validName = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0 && v.trim().length <= 80 && !/[\x00-\x1f/\\]/.test(v) && !!slugify(v);

function validateRequest(input: ImportRequest, libraries: Library[]) {
  if (!input || !validName(input.packName)) throw new ImportError("Enter a pack name of 1–80 characters, including at least one letter or number.");
  if (!validStyle(input.style)) throw new ImportError("Choose Lined or Filled as the icon style.");
  if (input.useCase !== "auto" && !validCategory(input.useCase)) throw new ImportError("Choose a valid default use case.");
  const libraryId = input.libraryId || slugify(input.packName);
  const existing = libraries.find((l) => l.id === libraryId);
  if (input.libraryId) {
    if (!existing || existing.source !== "upload") throw new ImportError("Choose an imported pack to add icons to.");
  } else if (existing || libraryId === "livecons") {
    throw new ImportError("A pack with this name already exists. Add to that pack or choose a different name.", 409);
  }
  if (!/^[a-z0-9-]+$/.test(libraryId)) throw new ImportError("Invalid pack identifier.");
  if (!Array.isArray(input.files) || input.files.length === 0 || input.files.length > IMPORT_LIMITS.files) throw new ImportError(`Choose between 1 and ${IMPORT_LIMITS.files} SVG files.`);
  let bytes = 0;
  const keys = new Set<string>();
  for (const file of input.files) {
    if (!file || typeof file.key !== "string" || keys.has(file.key)) throw new ImportError("Each upload must have a unique file key.");
    keys.add(file.key);
    if (typeof file.svg !== "string") throw new ImportError("SVG file content is missing.");
    bytes += Buffer.byteLength(file.svg);
  }
  if (bytes > IMPORT_LIMITS.totalBytes) throw new ImportError("Import up to 10 MB of SVG files at a time.", 413);
  return { libraryId, existing, packName: existing?.name ?? input.packName.trim() };
}

export function prepareImport(input: ImportRequest) {
  const libraries = getAllLibraries(), existingIcons = getAllIcons();
  const { libraryId, existing, packName } = validateRequest(input, libraries);
  const preview: ImportPreview = { libraryId, packName, files: [], iconCount: 0 };
  const additions = new Map<string, IconMetadata>();
  const specs: MotionSpec[] = [];
  const used = new Set<string>();
  const existingByStorage = new Map(existingIcons.filter((i) => i.library === libraryId).map((i) => [`${slugify(i.category)}/${slugify(i.name)}`, i]));
  for (const file of input.files) {
    const name = typeof file.name === "string" ? file.name.trim() : typeof file.filename === "string" ? nameFromFile(file.filename) : "";
    const variant = file.variant ?? input.style;
    let category = "Uncategorized" as typeof IMPORT_CATEGORIES[number];
    let categoryReason = "";
    try {
      if (typeof file.filename !== "string" || file.filename.length > 500 || !/\.svg$/i.test(file.filename) || /[\x00-\x1f]/.test(file.filename) || file.filename.replace(/\\/g, "/").split("/").some((p) => p === "..")) throw new Error("Choose an SVG file with a valid filename.");
      if (Buffer.byteLength(file.svg) > IMPORT_LIMITS.fileBytes) throw new Error("This file exceeds 256 KB.");
      if (!validName(name)) throw new Error("Use an icon name of 1–80 characters with letters or numbers and no slashes.");
      if (!validStyle(variant)) throw new Error("Choose Lined or Filled.");
      if (file.category !== undefined && !validCategory(file.category)) throw new Error("Choose a valid use case.");
      const classified = classifyIcon(file.filename, name, input.useCase);
      category = file.category ?? classified.category;
      categoryReason = file.category ? "Chosen by you" : classified.reason;
      const storageKey = `${slugify(category)}/${slugify(name)}`;
      const found = existingByStorage.get(storageKey);
      const pending = additions.get(storageKey);
      if ((found && (found.name !== name || found.category !== category)) || (pending && pending.name !== name)) throw new Error("This name conflicts with another icon’s filename. Rename it before importing.");
      if (found?.variants[variant] || used.has(`${storageKey}/${variant}`)) throw new Error("This icon and style already exist in the pack or upload. Rename it or remove the duplicate.");
      const normalized = normalizeUpload(file.svg);
      const labeled = labelPaths(normalized.paths, name, variant);
      const paths: SemanticPath[] = labeled.paths.map((p) => {
        const raw = normalized.paths.find((raw) => raw.id === p.id)!;
        return { ...p, strokeLinecap: raw.strokeLinecap as SemanticPath["strokeLinecap"], strokeLinejoin: raw.strokeLinejoin as SemanticPath["strokeLinejoin"], fillRule: raw.fillRule };
      });
      const id = `${libraryId}/${category}/${name}`;
      const icon: IconMetadata = pending ?? (found ? structuredClone(found) : { id, name, category, library: libraryId, variants: {}, tags: [], updatedAt: "" });
      icon.variants[variant] = {
        svgPath: `/icons/libraries/${libraryId}/${variant}/${slugify(category)}/${slugify(name)}.svg`,
        pathCount: paths.length, paths, rawSvg: file.svg, normalizedSvg: normalized.normalizedSvg, viewBox: normalized.viewBox,
      };
      icon.updatedAt = new Date().toISOString();
      icon.tags = Array.from(new Set([...(icon.tags ?? []), packName, category, ...name.toLowerCase().split(/\s+/)]));
      // The shared name/geometry assignment picks a per-icon gesture; it is then paced to the same
      // expressive tempo as the curated Livecons pack, so imported icons do not move at half speed.
      const motion = paceSpec(autoSpec({ id, name, category, variant, paths }));
      motion.intent = `Suggested motion for ${name}. Check path grouping and the final pose in Review before approving.`;
      motion.source = `import:${motion.source}`;
      specs.push(motion);
      used.add(`${storageKey}/${variant}`);
      additions.set(storageKey, icon);
      preview.files.push({ key: file.key, filename: file.filename, name, variant, category, categoryReason, normalizedSvg: normalized.normalizedSvg, motion });
    } catch (error) {
      preview.files.push({ key: file.key, filename: file.filename, name, variant, category, categoryReason, error: error instanceof Error ? error.message : "Could not read this SVG." });
    }
  }
  preview.iconCount = additions.size;
  return { preview, additions: [...additions.values()], specs, libraries, existingIcons, existing };
}

/** Validate everything first; failed writes restore the original files. */
export function commitImport(input: ImportRequest): ImportResult {
  const prepared = prepareImport(input);
  const errors = prepared.preview.files.filter((f) => f.error);
  if (errors.length) throw new ImportError(`Resolve or remove ${errors.length} file ${errors.length === 1 ? "issue" : "issues"} before importing. ${errors[0].name}: ${errors[0].error}`, 409);
  const { libraryId, packName } = prepared.preview;
  const addedIds = new Set(prepared.additions.map((i) => i.id));
  const merged = [...prepared.existingIcons.filter((i) => !addedIds.has(i.id)), ...prepared.additions];
  const packIcons = merged.filter((i) => i.library === libraryId);
  const variants = (["Lined", "Filled"] as const).filter((v) => packIcons.some((i) => i.variants[v]));
  const library: Library = { id: libraryId, name: packName, source: "upload", categories: [...new Set(packIcons.map((i) => i.category))].sort(), variants, iconCount: packIcons.length, createdAt: prepared.existing?.createdAt ?? new Date().toISOString() };
  const root = process.cwd();
  const files = new Map<string, string>();
  files.set(path.join(root, "db/icons-registry.json"), JSON.stringify(merged, null, 2));
  files.set(path.join(root, "db/libraries.json"), JSON.stringify([...prepared.libraries.filter((l) => l.id !== libraryId), library], null, 2));
  for (const icon of prepared.additions) for (const variant of ["Lined", "Filled"] as const) {
    const data = icon.variants[variant];
    if (!data || !prepared.specs.some((s) => s.iconId === icon.id && s.variant === variant)) continue;
    files.set(path.join(root, "public", data.svgPath), data.normalizedSvg);
  }
  for (const spec of prepared.specs) {
    const [, category, name] = spec.iconId.split("/");
    files.set(path.join(root, "db/motion/libraries", libraryId, spec.variant, slugify(category), `${slugify(name)}.json`), JSON.stringify(spec, null, 2) + "\n");
  }
  const backups = new Map<string, Buffer | null>();
  const written: string[] = [];
  const transaction = randomUUID();
  try {
    for (const [file, contents] of files) {
      backups.set(file, fs.existsSync(file) ? fs.readFileSync(file) : null);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const temp = `${file}.${transaction}.tmp`;
      try { fs.writeFileSync(temp, contents); fs.renameSync(temp, file); written.push(file); }
      finally { fs.rmSync(temp, { force: true }); }
    }
  } catch (error) {
    for (const file of written.reverse()) {
      const backup = backups.get(file);
      if (backup) fs.writeFileSync(file, backup);
      else fs.rmSync(file, { force: true });
    }
    throw error;
  }
  return { library, iconCount: prepared.additions.length, variantCount: prepared.specs.length, categories: [...new Set(prepared.additions.map((i) => i.category))].sort(), style: prepared.preview.files[0].variant };
}
