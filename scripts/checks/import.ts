import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import ts from "typescript";
import type { ImportRequest } from "../../lib/import/types";

async function main() {
  const originalCwd = process.cwd();
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "livecons-import-check-"));
  process.chdir(sandbox);
  try {
    const { prepareImport, commitImport } = await import("../../lib/import/packs");
    const { loadSpec, saveSpec } = await import("../../lib/motion/store");
    const { getAllIcons, getAllLibraries } = await import("../../lib/db");
    const { generateSpecComponent } = await import("../../lib/codegen/spec");
    const { generateStaticSvg } = await import("../../lib/codegen/svg");
    const { normalizeUpload } = await import("../../lib/import/normalize");
    const lined = '<svg viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="square"><path d="M5 17V9a7 7 0 0 1 14 0v8Z"/><path d="M10 21h4"/></svg>';
    const filled = '<svg viewBox="0 0 32 32" fill="black" fill-rule="evenodd"><g transform="translate(2 2)"><rect width="28" height="28" rx="4"/></g></svg>';
    const canonical = { id: "livecons/Interface/Bell", name: "Bell", category: "Interface", library: "livecons", variants: {}, updatedAt: "original" };
    const originalLibrary = { id: "livecons", name: "Livecons", categories: ["Interface"], variants: ["Lined"], iconCount: 1, createdAt: "original" };
    fs.mkdirSync("db/motion/Lined/Interface", { recursive: true });
    fs.writeFileSync("db/icons-registry.json", JSON.stringify([canonical]));
    fs.writeFileSync("db/libraries.json", JSON.stringify([originalLibrary]));
    fs.writeFileSync("db/animations-registry.json", '{"preserve":true}');
    const legacy = '{"iconId":"livecons/Interface/Bell","status":"custom","marker":"original"}';
    fs.writeFileSync("db/motion/Lined/Interface/bell.json", legacy);
    const input: ImportRequest = { packName: "Orbit Icons", style: "Lined", files: [
      { key: "a", filename: "Interface/bell.svg", svg: lined },
      { key: "b", filename: "credit-card.svg", svg: filled, variant: "Filled" },
      { key: "c", filename: "glyph-001.svg", svg: filled },
    ] };
    const prepared = prepareImport(input);
    assert.equal(prepared.preview.files.filter((f) => f.error).length, 0, JSON.stringify(prepared.preview.files));
    assert.deepEqual(prepared.preview.files.map((f) => f.category), ["Interface", "Uncategorized", "Uncategorized"]);
    assert.equal(getAllIcons().length, 1, "Preview must not persist anything");
    assert.ok(prepared.specs.every((s) => s.status === "auto" && s.source?.startsWith("import:")));
    assert.ok(!prepared.specs[1].source?.includes("rule:edit"), "Credit cards must not match the edit rule");
    assert.ok(Math.abs(prepared.specs[0].parts[0].origin.y - 2) < 0.01, "Bell pivot includes the arch’s arc extrema");
    const result = commitImport(input);
    assert.equal(result.iconCount, 3);
    assert.equal(result.variantCount, 3);
    assert.equal(getAllLibraries().length, 2);
    assert.deepEqual(getAllIcons().find((i) => i.id === canonical.id), canonical);
    assert.equal(fs.readFileSync("db/motion/Lined/Interface/bell.json", "utf8"), legacy);
    const bell = getAllIcons().find((i) => i.id === "orbit-icons/Interface/bell")!;
    assert.ok(bell, "New pack uses a distinct namespace");
    assert.ok(fs.existsSync(path.join(sandbox, "public", bell.variants.Lined!.svgPath)));
    const spec = loadSpec(bell.id, "Lined")!;
    assert.equal(spec.iconId, bell.id);
    assert.ok(spec.parts.every((p) => p.recipe !== "draw" || p.pathIds === "*" || p.pathIds.every((id) => bell.variants.Lined!.paths.some((path) => path.id === id))));
    saveSpec({ ...spec, status: "custom", intent: "owner edit" });
    const custom = fs.readFileSync("db/motion/libraries/orbit-icons/Lined/interface/bell.json", "utf8");
    const addStyle: ImportRequest = { ...input, libraryId: "orbit-icons", files: [{ key: "filled", filename: "Interface/bell.svg", svg: filled, variant: "Filled" }] };
    assert.equal(commitImport(addStyle).library.iconCount, 3);
    assert.equal(fs.readFileSync("db/motion/libraries/orbit-icons/Lined/interface/bell.json", "utf8"), custom, "Adding a style preserves owner-edited motion");
    assert.ok(getAllIcons().find((i) => i.id === bell.id)!.variants.Filled);
    const second: ImportRequest = { ...input, packName: "Second Pack", files: [input.files[0]] };
    commitImport(second);
    assert.equal(loadSpec("second-pack/Interface/bell", "Lined")!.iconId, "second-pack/Interface/bell");
    assert.equal(loadSpec(bell.id, "Lined")!.intent, "owner edit", "Same-name icons in packs stay independent");
    assert.equal(fs.readFileSync("db/motion/Lined/Interface/bell.json", "utf8"), legacy);
    const before = fs.readFileSync("db/icons-registry.json", "utf8");
    const librariesSnapshot = fs.readFileSync("db/libraries.json", "utf8");
    assert.equal(commitImport(input).skippedCount, 3);
    assert.equal(commitImport(addStyle).skippedCount, 1);
    assert.equal(fs.readFileSync("db/icons-registry.json", "utf8"), before);
    const duplicate = prepareImport({ ...input, packName: "Duplicates", files: [input.files[0], { ...input.files[0], key: "dup" }] });
    assert.equal(duplicate.preview.files[1].skipped, true);
    const collision = prepareImport({ ...input, packName: "Collisions", files: [{ ...input.files[0], name: "bell!" }, { ...input.files[0], key: "dup", name: "bell?" }] });
    assert.ok(collision.preview.files[1].error?.includes("conflicts"));
    const paired = prepareImport({ ...input, packName: "Paired", files: [input.files[0], { ...input.files[0], key: "fill", variant: "Filled" }] });
    assert.equal(paired.preview.iconCount, 1);
    assert.equal(paired.preview.files.filter((f) => f.error).length, 0);
    const fallback = prepareImport({ ...input, packName: "Folders", files: [{ ...input.files[2], filename: "Basic Icons/Lined/Customer Support/glyph-001.svg" }] });
    assert.equal(fallback.preview.files[0].category, "Customer Support", "Use cases inherit custom folder names and ignore style wrappers");
    assert.equal(prepareImport({ ...input, files: [{ ...input.files[0], filename: "Lined/credit-card.svg" }] }).preview.files[0].category, "Uncategorized", "Loose files do not get guessed categories");
    assert.ok(prepareImport({ ...input, files: [{ ...input.files[0], category: "../bad" }] }).preview.files[0].error);
    assert.ok(prepareImport({ ...input, files: [{ ...input.files[0], category: "All" }] }).preview.files[0].error);
    assert.throws(() => prepareImport({ ...input, packName: "Livecons" }), /built-in/);
    const { renameUseCase } = await import("../../lib/import/categories");
    const merge = commitImport({ ...input, packName: "ORBIT ICONS", files: [input.files[0], { ...input.files[0], key: "new", filename: "Communication/message.svg" }] });
    assert.equal(merge.existingPack, true);
    assert.equal(merge.library.id, "orbit-icons");
    assert.equal(merge.library.iconCount, 4);
    assert.equal(merge.skippedCount, 1);
    assert.equal(merge.variantCount, 1);
    assert.equal(getAllLibraries().filter((l) => l.id === "orbit-icons").length, 1);
    const rename = renameUseCase({ libraryId: "orbit-icons", category: "Interface", name: "Essentials" });
    assert.equal(rename.idMap[bell.id], "orbit-icons/Essentials/bell");
    assert.equal(loadSpec("orbit-icons/Essentials/bell", "Lined")!.intent, "owner edit");
    assert.equal(loadSpec("orbit-icons/Essentials/bell", "Lined")!.status, "custom");
    assert.ok(loadSpec("orbit-icons/Essentials/bell", "Filled"));
    assert.equal(loadSpec(bell.id, "Lined"), null);
    assert.ok(fs.existsSync(path.join(sandbox, "public", getAllIcons().find((i) => i.id === "orbit-icons/Essentials/bell")!.variants.Lined!.svgPath)));
    assert.throws(() => renameUseCase({ libraryId: "orbit-icons", category: "Essentials", name: "Communication" }), /already uses/);
    assert.equal(prepareImport(input).preview.files[0].category, "Essentials", "Reimports respect renamed use cases");
    assert.equal(prepareImport(input).preview.files[0].skipped, true);
    renameUseCase({ libraryId: "orbit-icons", category: "Essentials", name: "Interface" });
    // A rename must roll back motion moves as well as registry changes.
    const registryBeforeRename = fs.readFileSync("db/icons-registry.json", "utf8");
    const motionBeforeRename = fs.readFileSync("db/motion/libraries/orbit-icons/Lined/interface/bell.json", "utf8");
    const renameWrite = fs.writeFileSync;
    let renameFailed = false;
    fs.writeFileSync = ((file: fs.PathOrFileDescriptor, ...args: unknown[]) => {
      if (!renameFailed && String(file).includes("libraries.json.")) { renameFailed = true; throw new Error("rename disk fixture"); }
      return (renameWrite as (...params: unknown[]) => void)(file, ...args);
    }) as typeof fs.writeFileSync;
    try { assert.throws(() => renameUseCase({ libraryId: "orbit-icons", category: "Interface", name: "Rollback use case" }), /rename disk fixture/); }
    finally { fs.writeFileSync = renameWrite; }
    assert.equal(fs.readFileSync("db/icons-registry.json", "utf8"), registryBeforeRename);
    assert.equal(fs.readFileSync("db/motion/libraries/orbit-icons/Lined/interface/bell.json", "utf8"), motionBeforeRename);
    assert.equal(loadSpec("orbit-icons/Rollback use case/bell", "Lined"), null);
    const preNamed = { ...second, packName: "Custom Categories", files: [{ ...input.files[0], category: "Essentials" }] };
    commitImport(preNamed);
    assert.equal(prepareImport({ ...preNamed, files: [input.files[0]] }).preview.files[0].category, "Essentials", "Pre-import folder renames survive reimport");
    // Return the fixture to its original registry snapshots for export and rollback checks.
    fs.writeFileSync("db/icons-registry.json", before);
    fs.writeFileSync("db/libraries.json", librariesSnapshot);

    const arbitrary = prepareImport({ ...input, packName: "Arbitrary Names", files: [
      { ...input.files[0], filename: "constructor/glyph.svg" },
      { ...input.files[0], key: "proto", filename: "toString/glyph.svg" },
    ] });
    assert.ok(arbitrary.preview.files.every((f) => !f.error), "Custom use cases can use JavaScript property names");
    commitImport({ ...input, packName: "Property Names", files: [{ ...input.files[0], filename: "constructor/glyph.svg" }] });
    assert.equal(prepareImport({ ...input, packName: "Property Names", files: [{ ...input.files[0], filename: "constructor/glyph.svg" }] }).preview.files[0].skipped, true);
    // Restore only the registries for the existing export/rollback fixture.
    fs.writeFileSync("db/icons-registry.json", before);
    fs.writeFileSync("db/libraries.json", librariesSnapshot);
    const filledAsLined = prepareImport({ ...input, packName: "Paint", files: [{ key: "check", filename: "check.svg", svg: filled }] });
    assert.ok(filledAsLined.specs[0].parts.every((part) => part.recipe !== "draw"), "Solid paths never receive stroke drawing, including in a Lined pack");
    for (const svg of ['<svg><script>alert(1)</script></svg>', '<svg onload="run()"><path d="M0 0h5"/></svg>', '<svg><use href="https://example.com/icon"/></svg>', '<svg><path d="M0 0h5" fill="url(#x)"/></svg>', '<svg><text>Hello</text></svg>', '<svg><path/></svg>', '<svg><path d="M0 0"/></svg>', '<svg><path d="M0 0L2 2"></svg>']) {
      const invalid = prepareImport({ ...input, packName: "Invalid", files: [{ ...input.files[0], svg }] });
      assert.ok(invalid.preview.files[0].error, `Must reject unsupported artwork: ${svg}`);
    }
    assert.equal(loadSpec("orbit-icons/../bell", "Lined"), null);
    const normalized = normalizeUpload(filled);
    assert.equal(normalized.viewBox, "0 0 24 24");
    assert.equal(normalized.paths[0].fillRule, "evenodd");
    assert.equal(normalized.paths[0].fill, "currentColor");
    assert.ok(!normalized.normalizedSvg.includes("transform="));
    const newBell = getAllIcons().find((i) => i.id === bell.id)!;
    for (const variant of ["Lined", "Filled"] as const) {
      const saved = loadSpec(bell.id, variant)!;
      const code = generateSpecComponent(newBell, variant, saved);
      assert.equal(ts.transpileModule(code, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX }, reportDiagnostics: true }).diagnostics?.length, 0);
      assert.match(code, /useReducedMotion/);
      assert.match(code, variant === "Lined" ? /strokeLinecap="square"/ : /fillRule="evenodd"/);
      const exported = generateStaticSvg(newBell, variant, 24, 2, "currentColor");
      assert.match(exported, variant === "Lined" ? /stroke-linecap="square"/ : /fill-rule="evenodd"/);
    }
    // Simulate a filesystem failure after registries were written. Existing work must survive.
    const librariesBefore = fs.readFileSync("db/libraries.json", "utf8");
    const write = fs.writeFileSync;
    let failed = false;
    fs.writeFileSync = ((file: fs.PathOrFileDescriptor, ...args: unknown[]) => {
      if (!failed && String(file).includes(".svg.")) { failed = true; throw new Error("disk full fixture"); }
      return (write as (...params: unknown[]) => void)(file, ...args);
    }) as typeof fs.writeFileSync;
    try { assert.throws(() => commitImport({ ...second, packName: "Rollback" }), /disk full fixture/); }
    finally { fs.writeFileSync = write; }
    assert.equal(fs.readFileSync("db/icons-registry.json", "utf8"), before);
    assert.equal(fs.readFileSync("db/libraries.json", "utf8"), librariesBefore);
    assert.equal(fs.readFileSync("db/animations-registry.json", "utf8"), '{"preserve":true}');
    const { droppedFiles } = await import("../../lib/import/files");
    const fileEntry = (name: string) => ({ name, isFile: true, isDirectory: false, file: (ok: (file: File) => void) => ok({ name, webkitRelativePath: "" } as File) });
    const directory = (name: string, children: unknown[]) => ({ name, isFile: false, isDirectory: true, createReader: () => {
      let offset = 0;
      return { readEntries: (ok: (entries: unknown[]) => void) => { const batch = children.slice(offset, offset + 100); offset += 100; ok(batch); } };
    } });
    const transfer = (entries: unknown[]) => ({ items: entries.map((entry) => ({ webkitGetAsEntry: () => entry })) }) as unknown as DataTransfer;
    const multipleFolders = await droppedFiles(transfer([
      directory("Communication", [fileEntry("message.svg"), fileEntry("readme.txt")]),
      directory("Navigation", Array.from({ length: 101 }, (_, i) => fileEntry(`arrow-${i}.svg`))),
      directory("Pack", [directory("Customer Support", [fileEntry("headset.svg")])]),
    ]));
    assert.equal(multipleFolders.length, 103, "Every directory batch is read and non-SVG files are ignored");
    assert.equal(multipleFolders[0].filename, "Communication/message.svg");
    assert.equal(multipleFolders.at(-1)!.filename, "Pack/Customer Support/headset.svg");
    await assert.rejects(() => droppedFiles(transfer([directory("Large", Array.from({ length: 501 }, (_, i) => fileEntry(`${i}.svg`)))])), /500/);
    console.log("PASS: import preview, folder inheritance, same-name pack merges, idempotent reimports, use-case renaming, validation, duplicate and slug collisions, mixed styles, library isolation, saved-motion round trips, preserved owner edits, export parity, and write rollback.");
  } finally {
    process.chdir(originalCwd);
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
