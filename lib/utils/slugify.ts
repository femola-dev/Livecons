/** Shared client/server storage identity, including distinct plus/minus numeric names. */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/\+\s*(?=\d)/g, " plus ")
    .replace(/(^|\s|\()-\s*(?=\d)/g, "$1 minus ")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
