import type { IconAnimationConfig } from "@/lib/types";

let cache: Promise<Record<string, IconAnimationConfig>> | null = null;

/** Legacy animation configs used by the pre-motion-spec gallery UIs (fetched once per session). */
export function fetchLegacyAnimations(): Promise<Record<string, IconAnimationConfig>> {
  cache ??= fetch("/api/animations")
    .then((res) => (res.ok ? res.json() : { animations: {} }))
    .then((data) => (data?.animations ?? {}) as Record<string, IconAnimationConfig>)
    .catch(() => {
      cache = null;
      return {};
    });
  return cache;
}
