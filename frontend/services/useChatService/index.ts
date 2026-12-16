import type { Source } from "@/types/chat";
export async function ask(
  question: string,
  file?: File,
): Promise<{ answer: string; sources: Source[] }> {
  const form = new FormData();
  form.append("user_query", question);
  if (file) form.append("file", file);
  const res = await fetch("/api/chat", { method: "POST", body: form });
  if (!res.headers.get("content-type")?.includes("application/json"))
    throw Error("Request failed. Check the file size or try again.");
  const data = await res.json();
  if (!res.ok)
    throw Error(
      typeof data.detail === "string"
        ? data.detail
        : "Please check your question and attachment.",
    );
  return data;
}
