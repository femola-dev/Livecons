import type { IconVariant, Library } from "../types";
import type { MotionSkillId } from "../motion/skills";
import type { MotionSpec } from "../motion/types";

export const IMPORT_LIMITS = { files: 500, fileBytes: 256 * 1024, totalBytes: 10 * 1024 * 1024 };
export interface ImportFile {
  key: string;
  filename: string;
  svg: string;
  name?: string;
  variant?: IconVariant;
  category?: string;
}
export interface ImportRequest {
  packName: string;
  libraryId?: string;
  style: IconVariant;
  /** Which motion skill writes each icon's first-pass motion; defaults to expressive. */
  motionSkill?: MotionSkillId;
  files: ImportFile[];
}
export interface ImportPreviewFile {
  key: string;
  filename: string;
  name: string;
  variant: IconVariant;
  category: string;
  categoryReason: string;
  normalizedSvg?: string;
  motion?: MotionSpec;
  error?: string;
  skipped?: boolean;
}
export interface ImportPreview {
  libraryId: string;
  packName: string;
  files: ImportPreviewFile[];
  iconCount: number;
  existingPack: boolean;
  existingCategories: string[];
  skippedCount: number;
}
export interface ImportResult {
  library: Library;
  iconCount: number;
  variantCount: number;
  categories: string[];
  style: IconVariant;
  existingPack: boolean;
  skippedCount: number;
}
