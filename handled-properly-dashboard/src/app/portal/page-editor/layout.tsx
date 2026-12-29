import { redirect } from "next/navigation";
import { getCurrentActor } from "@/lib/auth/get-current-actor";

// The page editor needs the whole viewport (blocks panel, canvas, fields
// panel), so it lives beside /portal/admin rather than inside it, away from
// the admin sidebar shell. It keeps the same role gate as
// portal/admin/layout.tsx. Saving is guarded separately: every server
// action the editor calls checks the role again.
export default async function PageEditorLayout({ children }: { children: React.ReactNode }) {
  const actor = await getCurrentActor();
  if (!actor) redirect("/portal/signin");
  if (actor.role !== "admin") redirect("/portal");
  return <>{children}</>;
}
