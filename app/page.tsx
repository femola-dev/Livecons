"use client";

import { useGallery } from "@/components/gallery/useGallery";
import { OnePageApp } from "@/components/onepage/OnePageApp";

/** Livecons is the one-page studio: Library, Studio, Review and Import over one workspace. */
export default function HomePage() {
  const g = useGallery({ filterByLibrary: true });
  return (
    <div className="bg-app font-sans text-fg">
      <OnePageApp g={g} />
    </div>
  );
}
