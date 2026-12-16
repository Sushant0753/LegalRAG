import Workspace from "@/components/Workspace";
export default async function Chat({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  return <Workspace initial={(await params).sessionId} />;
}
