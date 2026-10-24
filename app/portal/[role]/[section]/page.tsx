import { PortalWorkspace } from "@/components/portal-workspace";

export default async function PortalPage({ params }: { params: Promise<{ role: string; section: string }> }) {
  const { role, section } = await params;
  return <PortalWorkspace role={role} section={section} />;
}
