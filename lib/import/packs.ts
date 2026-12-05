import path from "node:path";
import { writeImportFiles } from "./transaction";
import { getAllIcons, getAllLibraries } from "../db";
import { labelPaths } from "../svg/labeler";
import { autoSpec } from "../motion/assign";
import { DEFAULT_MOTION_SKILL, MOTION_SKILLS, isMotionSkill } from "../motion/skills";
import { slugify } from "../motion/store";
import type { IconMetadata, IconVariant, Library, SemanticPath } from "../types";
import type { MotionSpec } from "../motion/types";
import { normalizeUpload } from "./normalize";
import { classifyIcon, nameFromFile } from "./classify";
import { IMPORT_LIMITS, type ImportRequest, type ImportPreview, type ImportResult } from "./types";

export class ImportError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}
const validStyle = (v: unknown): v is IconVariant => v === "Lined" || v === "Filled";
export const validImportName = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0 && v.trim().length <= 80 && !/[\x00-\x1f/\\]/.test(v) && !!slugify(v);

function validateRequest(input: ImportRequest, libraries: Library[]) {
  if (!input || !validImportName(input.packName)) throw new ImportError("Enter a pack name of 1–80 characters, including at least one letter or number.");
  if (!validStyle(input.style)) throw new ImportError("Choose Lined or Filled as the icon style.");
  const libraryId = input.libraryId || slugify(input.packName);
  const existing = libraries.find((l) => l.id === libraryId);
  if (input.libraryId) {
    if (!existing || existing.source !== "upload") throw new ImportError("Choose an imported pack to add icons to.");
  } else if ((existing && existing.source !== "upload") || libraryId === "livecons") {
    throw new ImportError("This name belongs to the built-in library. Choose a different pack name.", 409);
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
  if (input.motionSkill !== undefined && !isMotionSkill(input.motionSkill)) throw new ImportError("Choose a motion skill.");
  return { libraryId, existing, packName: existing?.name ?? input.packName.trim(), skill: MOTION_SKILLS[input.motionSkill ?? DEFAULT_MOTION_SKILL] };
}

export function prepareImport(input: ImportRequest) {
  const libraries = getAllLibraries(), existingIcons = getAllIcons();
  const { libraryId, existing, packName, skill } = validateRequest(input, libraries);
  const preview: ImportPreview = { libraryId, packName, files: [], iconCount: 0, existingPack: !!existing, existingCategories: existing?.categories ?? [], skippedCount: 0 };
  const additions = new Map<string, IconMetadata>();
  const specs: MotionSpec[] = [];
  const used = new Set<string>();
  const existingByStorage = new Map(existingIcons.filter((i) => i.library === libraryId).map((i) => [`${slugify(i.category)}/${slugify(i.name)}`, i]));
  for (const file of input.files) {
    const name = typeof file.name === "string" ? file.name.trim() : typeof file.filename === "string" ? nameFromFile(file.filename) : "";
    const variant = file.variant ?? input.style;
    let category = "Uncategorized";
    let categoryReason = "";
    try {
      if (typeof file.filename !== "string" || file.filename.length > 500 || !/\.svg$/i.test(file.filename) || /[\x00-\x1f]/.test(file.filename) || file.filename.replace(/\\/g, "/").split("/").some((p) => p === "..")) throw new Error("Choose an SVG file with a valid filename.");
      if (Buffer.byteLength(file.svg) > IMPORT_LIMITS.fileBytes) throw new Error("This file exceeds 256 KB.");
      if (!validImportName(name)) throw new Error("Use an icon name of 1–80 characters with letters or numbers and no slashes.");
      if (!validStyle(variant)) throw new Error("Choose Lined or Filled.");
      if (file.category !== undefined && !validImportName(file.category)) throw new Error("Use a use-case name of 1–80 characters with letters or numbers and no slashes.");
      const classified = classifyIcon(file.filename);
      const requestedCategory = (file.category ?? classified.category).trim();
      if (!validImportName(requestedCategory) || requestedCategory === "All") throw new Error("Use a use-case name of 1–80 characters with letters or numbers and no slashes. “All” is reserved.");
      // Preserve existing spelling and any user rename on subsequent folder imports.
      const categorySlug = slugify(requestedCategory);
      category = (existing?.categoryAliases && Object.hasOwn(existing.categoryAliases, categorySlug) ? existing.categoryAliases[categorySlug] : undefined)
        ?? existing?.categories.find((c) => slugify(c) === categorySlug)
        ?? [...additions.values()].find((i) => slugify(i.category) === categorySlug)?.category
        ?? requestedCategory;
      categoryReason = file.category ? "Chosen by you" : classified.reason;
      const storageKey = `${slugify(category)}/${slugify(name)}`;
      const found = existingByStorage.get(storageKey);
      const pending = additions.get(storageKey);
      if ((found && (found.name !== name || found.category !== category)) || (pending && pending.name !== name)) throw new Error("This name conflicts with another icon’s filename. Rename it before importing.");
      if (found?.variants[variant] || used.has(`${storageKey}/${variant}`)) {
        preview.files.push({ key: file.key, filename: file.filename, name, variant, category, categoryReason,
          skipped: true, normalizedSvg: (found?.variants[variant] ?? pending?.variants[variant])?.normalizedSvg });
        preview.skippedCount++;
        continue;
      }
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
      // The chosen motion skill shapes the rule-based gesture (expressive pacing, or quiet classic motion).
      const motion = skill.apply(autoSpec({ id, name, category, variant, paths }));
      motion.intent = `${skill.name} motion for ${name}. Check path grouping and the final pose in Review before approving.`;
      motion.source = `import:${skill.id}:${motion.source}`;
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
  const categoryAliases = { ...prepared.existing?.categoryAliases };
  const folderTargets = new Map<string, Set<string>>();
  for (const file of prepared.preview.files) {
    const folder = classifyIcon(file.filename).category;
    if (folder === "Uncategorized") continue;
    const targets = folderTargets.get(slugify(folder)) ?? new Set<string>();
    targets.add(file.category); folderTargets.set(slugify(folder), targets);
  }
  for (const [folder, targets] of folderTargets) if (targets.size === 1 && !Object.hasOwn(categoryAliases, folder)) categoryAliases[folder] = [...targets][0];
  const library: Library = { ...prepared.existing, id: libraryId, name: packName, source: "upload", categoryAliases, motionSkill: input.motionSkill ?? DEFAULT_MOTION_SKILL, categories: [...new Set(packIcons.map((i) => i.category))].sort(), variants, iconCount: packIcons.length, createdAt: prepared.existing?.createdAt ?? new Date().toISOString() };
  const root = process.cwd();
  const files = new Map<string, string | null>();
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
  if (prepared.additions.length) writeImportFiles(files);
  return { library, iconCount: prepared.additions.length, variantCount: prepared.specs.length, categories: [...new Set(prepared.additions.map((i) => i.category))].sort(), style: prepared.preview.files[0].variant, existingPack: !!prepared.existing, skippedCount: prepared.preview.skippedCount };
}
