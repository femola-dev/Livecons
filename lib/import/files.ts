import { IMPORT_LIMITS } from "./types";

export interface PickedSvg { file: File; filename: string }
export const pickedFiles = (files: File[]): PickedSvg[] => files.map((file) => ({ file, filename: file.webkitRelativePath || file.name }));

interface DropEntry {
  name: string;
  isFile: boolean;
  isDirectory: boolean;
  file: (ok: (file: File) => void, fail: (error: DOMException) => void) => void;
  createReader: () => { readEntries: (ok: (entries: DropEntry[]) => void, fail: (error: DOMException) => void) => void };
}

/** Capture entries during drop, before the browser clears the DataTransfer store. */
export async function droppedFiles(transfer: DataTransfer): Promise<PickedSvg[]> {
  const entries = Array.from(transfer.items).map((item) => item.webkitGetAsEntry?.() as DropEntry | null);
  if (!entries.some(Boolean)) return pickedFiles(Array.from(transfer.files));
  const found: PickedSvg[] = [];
  let visited = 0;
  async function visit(entry: DropEntry, parent = "", depth = 0): Promise<void> {
    if (++visited > 10000 || depth > 32) throw new Error("These folders are too large. Choose the use-case folders individually.");
    const filename = `${parent}${entry.name}`;
    if (entry.isFile) {
      if (!/\.svg$/i.test(entry.name)) return;
      const file = await new Promise<File>((resolve, reject) => entry.file(resolve, reject));
      found.push({ file, filename });
      if (found.length > IMPORT_LIMITS.files) throw new Error("Import up to 500 SVG files at a time.");
    } else if (entry.isDirectory) {
      const reader = entry.createReader();
      // Chromium returns directories in batches, often 100 entries at a time.
      while (true) {
        const batch = await new Promise<DropEntry[]>((resolve, reject) => reader.readEntries(resolve, reject));
        if (!batch.length) break;
        for (const child of batch) await visit(child, `${filename}/`, depth + 1);
      }
    }
  }
  for (const entry of entries) if (entry) await visit(entry);
  return found;
}
