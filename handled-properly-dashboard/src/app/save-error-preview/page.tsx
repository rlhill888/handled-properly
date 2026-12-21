import { notFound } from "next/navigation";
import Preview from "./Preview";

// TEMPORARY screenshot route for the save-error popup — delete after sign-off.
// Lives outside the auth-guarded /portal tree, so it 404s in production.
export default function SaveErrorPreviewPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Preview />;
}
