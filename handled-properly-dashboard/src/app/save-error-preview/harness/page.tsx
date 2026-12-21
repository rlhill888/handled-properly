import { notFound } from "next/navigation";
import Harness from "./Harness";

// TEMPORARY Playwright harness — delete with the preview. 404s in production.
export default function SaveHarnessPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Harness />;
}
