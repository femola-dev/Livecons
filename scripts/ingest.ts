import fs from "fs";
import path from "path";
import { normalizeSvg } from "../lib/svg/normalizer";
import { labelPaths } from "../lib/svg/labeler";
import { createDefaultVariantAnimation } from "../lib/animation/presets";
import {
  IconMetadata,
  IconAnimationConfig,
  Library,
  IconVariantData,
  IngestionSummary,
} from "../lib/types";
import { getAllLibraries, getAllIcons, getAllAnimations, saveLibraries, saveAllIcons, saveAllAnimations } from "../lib/db";

const WORKSPACE_ROOT = process.cwd();
const PUBLIC_ICONS_DIR = path.join(WORKSPACE_ROOT, "public", "icons");

function ensureDirectoryExists(dirPath: string) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

// Find all SVG files recursively in a directory
function getSvgFiles(dir: string, baseDir: string = dir): { relativePath: string; absolutePath: string }[] {
  let results: { relativePath: string; absolutePath: string }[] = [];
  if (!fs.existsSync(dir)) return results;

  const list = fs.readdirSync(dir);
  for (const file of list) {
    if (file.startsWith(".")) continue;
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat && stat.isDirectory()) {
      results = results.concat(getSvgFiles(fullPath, baseDir));
    } else if (file.toLowerCase().endsWith(".svg")) {
      results.push({
        relativePath: path.relative(baseDir, fullPath),
        absolutePath: fullPath,
      });
    }
  }
  return results;
}

export function runIngestion(): IngestionSummary {
  console.log("🚀 Starting Livecons SVG Ingestion Pipeline...");

  ensureDirectoryExists(PUBLIC_ICONS_DIR);

  const linedDir = path.join(WORKSPACE_ROOT, "source-icons", "Lined");
  const filledDir = path.join(WORKSPACE_ROOT, "source-icons", "Filled");

  const linedFiles = getSvgFiles(linedDir);
  const filledFiles = getSvgFiles(filledDir);

  console.log(`Found ${linedFiles.length} Lined SVGs and ${filledFiles.length} Filled SVGs.`);

  // Map icons by Category -> Name
  // Note: some files might be in subfolders like Devices/Icon/..., we can normalize category
  const iconMap: Map<string, { category: string; name: string; linedFile?: string; filledFile?: string }> = new Map();

  function registerFile(file: { relativePath: string; absolutePath: string }, variant: "Lined" | "Filled") {
    const parts = file.relativePath.split(path.sep);
    let category = parts[0];
    let name = path.basename(file.relativePath, ".svg");

    // Handle Devices/Icon/... nested structure
    if (parts.length > 2 && parts[1] === "Icon") {
      category = parts[0];
      name = path.basename(file.relativePath, ".svg");
    }

    const key = `${category}:::${name}`;
    if (!iconMap.has(key)) {
      iconMap.set(key, { category, name });
    }

    const entry = iconMap.get(key)!;
    if (variant === "Lined") entry.linedFile = file.absolutePath;
    else entry.filledFile = file.absolutePath;
  }

  linedFiles.forEach((f) => registerFile(f, "Lined"));
  filledFiles.forEach((f) => registerFile(f, "Filled"));

  const icons: IconMetadata[] = [];
  const animations: Record<string, IconAnimationConfig> = {};
  const categoriesSet = new Set<string>();

  const summary: IngestionSummary = {
    library: "livecons",
    totalProcessed: 0,
    successCount: 0,
    warningCount: 0,
    errorCount: 0,
    flaggedIcons: [],
    errors: [],
  };

  const now = new Date().toISOString();

  for (const [key, entry] of Array.from(iconMap.entries())) {
    summary.totalProcessed++;
    const { category, name, linedFile, filledFile } = entry;
    categoriesSet.add(category);

    const iconId = `livecons/${category}/${name}`;
    const variantsData: IconMetadata["variants"] = {};
    const animVariants: IconAnimationConfig["variants"] = {};

    let linedPathCount = 0;
    let filledPathCount = 0;

    // Process Lined variant
    if (linedFile) {
      try {
        const rawContent = fs.readFileSync(linedFile, "utf-8");
        const normalized = normalizeSvg(rawContent, "Lined");
        const { paths, lowConfidence } = labelPaths(normalized.paths, name, "Lined");

        linedPathCount = paths.length;

        // Copy clean SVG to public
        const publicLinedDir = path.join(PUBLIC_ICONS_DIR, "Lined", category);
        ensureDirectoryExists(publicLinedDir);
        fs.writeFileSync(path.join(publicLinedDir, `${name}.svg`), normalized.normalizedSvg, "utf-8");

        variantsData.Lined = {
          svgPath: `/icons/Lined/${encodeURIComponent(category)}/${encodeURIComponent(name)}.svg`,
          pathCount: paths.length,
          viewBox: normalized.viewBox,
          paths,
          rawSvg: rawContent,
          normalizedSvg: normalized.normalizedSvg,
        };

        if (lowConfidence) {
          summary.warningCount++;
          summary.flaggedIcons.push({
            id: iconId,
            variant: "Lined",
            reason: "Low confidence geometric path labeling",
          });
        }

        // Generate default animation
        animVariants.Lined = createDefaultVariantAnimation(category, paths);
      } catch (err: any) {
        summary.errorCount++;
        summary.errors.push({ file: linedFile, error: err.message });
      }
    }

    // Process Filled variant
    if (filledFile) {
      try {
        const rawContent = fs.readFileSync(filledFile, "utf-8");
        const normalized = normalizeSvg(rawContent, "Filled");
        const { paths, lowConfidence } = labelPaths(normalized.paths, name, "Filled");

        filledPathCount = paths.length;

        // Copy clean SVG to public
        const publicFilledDir = path.join(PUBLIC_ICONS_DIR, "Filled", category);
        ensureDirectoryExists(publicFilledDir);
        fs.writeFileSync(path.join(publicFilledDir, `${name}.svg`), normalized.normalizedSvg, "utf-8");

        variantsData.Filled = {
          svgPath: `/icons/Filled/${encodeURIComponent(category)}/${encodeURIComponent(name)}.svg`,
          pathCount: paths.length,
          viewBox: normalized.viewBox,
          paths,
          rawSvg: rawContent,
          normalizedSvg: normalized.normalizedSvg,
        };

        if (lowConfidence) {
          summary.warningCount++;
          summary.flaggedIcons.push({
            id: iconId,
            variant: "Filled",
            reason: "Low confidence geometric path labeling",
          });
        }

        // Generate default animation
        animVariants.Filled = createDefaultVariantAnimation(category, paths);
      } catch (err: any) {
        summary.errorCount++;
        summary.errors.push({ file: filledFile, error: err.message });
      }
    }

    // Check parity between Lined and Filled
    const hasParity = linedFile && filledFile ? linedPathCount === filledPathCount : false;
    if (variantsData.Lined) variantsData.Lined.hasStructureEquivalence = hasParity;
    if (variantsData.Filled) variantsData.Filled.hasStructureEquivalence = hasParity;

    icons.push({
      id: iconId,
      name,
      category,
      library: "livecons",
      variants: variantsData,
      updatedAt: now,
    });

    animations[iconId] = {
      iconId,
      library: "livecons",
      category,
      name,
      updatedAt: now,
      variants: animVariants,
    };

    summary.successCount++;
  }

  // Create Library record
  const libraryRecord: Library = {
    id: "livecons",
    name: "Universal Icons",
    description: "Production animated icon library with Lined & Filled motion styles",
    categories: Array.from(categoriesSet).sort(),
    variants: ["Lined", "Filled"],
    iconCount: icons.length,
    createdAt: now,
  };

  saveLibraries([...getAllLibraries().filter((library) => library.id !== "livecons"), libraryRecord]);
  saveAllIcons([...getAllIcons().filter((icon) => icon.library !== "livecons"), ...icons]);
  saveAllAnimations({ ...Object.fromEntries(Object.entries(getAllAnimations()).filter(([id]) => !id.startsWith("livecons/"))), ...animations });

  // Write summary report
  const summaryPath = path.join(WORKSPACE_ROOT, "db", "last-ingestion-summary.json");
  fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2), "utf-8");

  console.log("✅ Ingestion Completed Successfully!");
  console.log(`   - Total Processed Icons: ${summary.totalProcessed}`);
  console.log(`   - Categories: ${libraryRecord.categories.length} (${libraryRecord.categories.join(", ")})`);
  console.log(`   - Flagged for Review: ${summary.flaggedIcons.length}`);
  console.log(`   - Errors: ${summary.errorCount}`);

  return summary;
}

// Run if called directly
if (require.main === module || process.argv[1]?.endsWith("ingest.ts")) {
  runIngestion();
}
