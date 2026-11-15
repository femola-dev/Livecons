// Use the nearest category folder verbatim; style wrappers are not use cases.
export function classifyIcon(filename: string) {
  const folders = filename.replace(/\\/g, "/").split("/").slice(0, -1).reverse();
  const folder = folders.find((part) => !/^(lined|outline|filled|solid)$/i.test(part));
  return folder
    ? { category: folder.trim(), reason: `Inherited from the “${folder}” folder` }
    : { category: "Uncategorized", reason: "No folder supplied. Give this icon a use case before or after importing." };
}

export function nameFromFile(filename: string) {
  return filename.replace(/\\/g, "/").split("/").pop()!.replace(/\.svg$/i, "")
    .replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").trim();
}
