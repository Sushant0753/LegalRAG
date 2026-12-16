import { backend } from "@/services/backend";
export const maxDuration = 120;
export async function POST(req: Request) {
  try {
    const response = await fetch(backend + "/analyze/", {
      method: "POST",
      body: await req.formData(),
      signal: req.signal,
    });
    return Response.json(await response.json(), { status: response.status });
  } catch {
    return Response.json(
      { detail: "Research server unavailable. Please try again." },
      { status: 503 },
    );
  }
}
