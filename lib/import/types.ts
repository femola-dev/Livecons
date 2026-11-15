import type { IconVariant, Library } from "../types";
import type { MotionSpec } from "../motion/types";

export const IMPORT_LIMITS = { files: 500, fileBytes: 256 * 1024, totalBytes: 10 * 1024 * 1024 };
export const IMPORT_CATEGORIES = [
  "Interface", "Navigation", "Communication", "Users", "Devices", "Finance", "Ecommerce",
  "Business", "Media", "Music", "Food", "Health", "Real Estate", "Sport", "Travel", "Weather", "Brand", "Uncategorized",
] as const;
export type ImportCategory = typeof IMPORT_CATEGORIES[number];
export interface ImportFile {
  key: string;
  filename: string;
  svg: string;
  name?: string;
  variant?: IconVariant;
  category?: ImportCategory;
}
export interface ImportRequest {
  packName: string;
  libraryId?: string;
  style: IconVariant;
  useCase: "auto" | ImportCategory;
  files: ImportFile[];
}
export interface ImportPreviewFile {
  key: string;
  filename: string;
  name: string;
  variant: IconVariant;
  category: ImportCategory;
  categoryReason: string;
  normalizedSvg?: string;
  motion?: MotionSpec;
  error?: string;
}
export interface ImportPreview {
  libraryId: string;
  packName: string;
  files: ImportPreviewFile[];
  iconCount: number;
}
export interface ImportResult {
  library: Library;
  iconCount: number;
  variantCount: number;
  categories: string[];
  style: IconVariant;
}
