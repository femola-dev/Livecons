"use client";

import { IconWorkspace } from "@/components/workspace/IconWorkspace";
import { useGallery } from "@/components/gallery/useGallery";
import { HistoricalUi } from "@/components/layouts/history/HistoricalUi";
import { UiHistoryChip } from "@/components/layouts/history/UiHistoryChip";
import { useUiHistory } from "@/components/layouts/history/UiHistoryProvider";
import { SITE_HEADER_UI } from "@/components/layouts/history/registry";

export default function GalleryPage() {
  const g = useGallery();
  const { version } = useUiHistory();
  return (
    <>
      {version === SITE_HEADER_UI ? <IconWorkspace g={g} /> : <HistoricalUi key={version} id={version} g={g} />}
      <UiHistoryChip />
    </>
  );
}
