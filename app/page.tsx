"use client";

import { IconWorkspace } from "@/components/workspace/IconWorkspace";
import { useGallery } from "@/components/gallery/useGallery";
import { HistoricalUi } from "@/components/history/HistoricalUi";
import { UiHistoryChip } from "@/components/history/UiHistoryChip";
import { useUiHistory } from "@/components/history/UiHistoryProvider";
import { SITE_HEADER_UI } from "@/components/history/registry";

export default function GalleryPage() {
  const { version } = useUiHistory();
  const g = useGallery({ filterByLibrary: version === "one-page" });
  return (
    <>
      {version === SITE_HEADER_UI ? <IconWorkspace g={g} /> : <HistoricalUi key={version} id={version} g={g} />}
      <UiHistoryChip />
    </>
  );
}
