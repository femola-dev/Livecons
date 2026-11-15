import fs from "node:fs";
import path from "node:path";
import { getAllIcons, getAllLibraries } from "../db";
import { slugify } from "../motion/store";
import { ImportError, validImportName } from "./packs";
import { writeImportFiles } from "./transaction";

/** Rename one uploaded use case, preserving artwork, all saved motion and future folder matching. */
export function renameUseCase(input: { libraryId: string; category: string; name: string }) {
  const libraries = getAllLibraries();
  const library = libraries.find((l) => l.id === input.libraryId && l.source === "upload");
  if (!library) throw new ImportError("Choose an imported pack.");
  if (!library.categories.includes(input.category)) throw new ImportError("This use case no longer exists. Refresh the library.", 409);
  if (!validImportName(input.name) || input.name.trim() === "All") throw new ImportError("Use 1–80 characters with letters or numbers and no slashes. “All” is reserved.");
  const name = input.name.trim();
  if (library.categories.some((c) => c !== input.category && slugify(c) === slugify(name)) ||
      (library.categoryAliases && Object.hasOwn(library.categoryAliases, slugify(name)) && library.categoryAliases[slugify(name)] !== input.category)) {
    throw new ImportError("Another use case already uses this name. Choose a different name.", 409);
  }
  const icons = getAllIcons();
  const idMap: Record<string, string> = {};
  const files = new Map<string, string | null>();
  const root = process.cwd();
  const merged = icons.map((icon) => {
    if (icon.library !== library.id || icon.category !== input.category) return icon;
    const id = `${library.id}/${name}/${icon.name}`;
    idMap[icon.id] = id;
    for (const variant of ["Lined", "Filled"] as const) {
      const before = path.join(root, "db/motion/libraries", library.id, variant, slugify(input.category), `${slugify(icon.name)}.json`);
      const after = path.join(root, "db/motion/libraries", library.id, variant, slugify(name), `${slugify(icon.name)}.json`);
      if (fs.existsSync(before)) {
        const spec = JSON.parse(fs.readFileSync(before, "utf8"));
        files.set(after, JSON.stringify({ ...spec, iconId: id }, null, 2) + "\n");
        if (before !== after) files.set(before, null);
      }
    }
    // SVG asset URLs stay stable; identity and saved motion follow the renamed use case.
    return { ...icon, id, category: name, tags: [...new Set([...(icon.tags ?? []).filter((tag) => tag !== input.category), name])], updatedAt: new Date().toISOString() };
  });
  const aliases = Object.fromEntries(Object.entries(library.categoryAliases ?? {}).map(([key, value]) => [key, value === input.category ? name : value]));
  const updated = { ...library, categories: library.categories.map((c) => c === input.category ? name : c).sort(), categoryAliases: { ...aliases, [slugify(input.category)]: name, [slugify(name)]: name } };
  files.set(path.join(root, "db/icons-registry.json"), JSON.stringify(merged, null, 2));
  files.set(path.join(root, "db/libraries.json"), JSON.stringify(libraries.map((l) => l.id === library.id ? updated : l), null, 2));
  writeImportFiles(files);
  return { library: updated, idMap };
}
