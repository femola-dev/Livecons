"use client";

import { IconWorkspace } from "@/components/workspace/IconWorkspace";
import { useGallery } from "@/components/gallery/useGallery";

export default function GalleryPage() {
  return <IconWorkspace g={useGallery()} />;
}
