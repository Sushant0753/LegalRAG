import { backend } from "@/services/backend";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!/^[a-f0-9-]{36}$/i.test(id)) return new Response(null, { status: 400 });
  const res = await fetch(backend + "/sources/" + id);
  return new Response(res.body, {
    status: res.status,
    headers: {
      "Content-Type": res.ok ? "image/png" : "application/json",
      "X-Highlight": res.headers.get("X-Highlight") || "False",
    },
  });
}
