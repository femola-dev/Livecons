import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

/** All contents are prepared first; a failed write restores every changed file. */
export function writeImportFiles(files: Map<string, string | null>) {
  const backups = new Map<string, Buffer | null>();
  const written: string[] = [];
  const transaction = randomUUID();
  try {
    for (const [file, contents] of files) {
      backups.set(file, fs.existsSync(file) ? fs.readFileSync(file) : null);
      if (contents === null) { fs.rmSync(file, { force: true }); written.push(file); continue; }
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
}
