import { redirect } from "next/navigation";

// Old /ingest links redirect to the one-page studio's Import view.
export default function ImportPage() {
  redirect("/?view=import");
}
