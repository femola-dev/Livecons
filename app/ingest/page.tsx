import { redirect } from "next/navigation";

// Importing lives in the one-page studio now. Old links to /ingest land on its Import view.
export default function ImportPage() {
  redirect("/?view=import");
}
