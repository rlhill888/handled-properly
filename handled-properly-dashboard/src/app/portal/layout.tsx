import SaveStatusProvider from "@/components/portal/save/SaveStatusProvider";

// Every portal (admin, staff, client, vendor) autosaves; this is where a
// failed save's popup lives. See src/components/portal/save/.
export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return <SaveStatusProvider>{children}</SaveStatusProvider>;
}
