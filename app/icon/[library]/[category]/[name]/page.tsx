import { notFound } from "next/navigation";
import { getIconById } from "@/lib/db";
import { loadIconMotion } from "@/lib/motion/store";
import { MotionStudio } from "@/components/studio/MotionStudio";

export const dynamic = "force-dynamic";

interface PageProps {
  params: { library: string; category: string; name: string };
}

export default function IconStudioPage({ params }: PageProps) {
  const id = `${params.library}/${decodeURIComponent(params.category)}/${decodeURIComponent(params.name)}`;
  const { icon } = getIconById(id);
  if (!icon) notFound();

  return (
    <MotionStudio
      key={id}
      icon={icon}
      motion={loadIconMotion(id)}
      ownerMode={process.env.NODE_ENV === "development"}
    />
  );
}
