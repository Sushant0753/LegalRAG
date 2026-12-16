import { useState, useEffect } from "react";
import type { Thread } from "@/types/chat";
import { ask } from "@/services/useChatService";
const key = "legalrag.history.v1";
export function useChat(initial: string) {
  const [id, select] = useState(initial),
    [history, setHistory] = useState<Thread[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    try {
      setHistory(JSON.parse(localStorage.getItem(key) || "[]"));
    } catch {
      setError("Cannot load browser history.");
    }
    function back() {
      select(location.pathname.split("/")[2] || "");
    }
    addEventListener("popstate", back);
    return () => removeEventListener("popstate", back);
  }, []);
  const turns = history.find((h) => h.id === id)?.turns || [];
  function save(next: Thread[]) {
    setHistory(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      setError("History could not be saved in this browser.");
    }
  }
  function open(next: string) {
    select(next);
    setError("");
    window.history.pushState(
      null,
      "",
      next ? "/chat/" + encodeURIComponent(next) : "/",
    );
  }
  async function send(question: string, file?: File, retry = false) {
    if (busy) return false;
    setBusy(true);
    setError("");
    try {
      const data = await ask(question, file);
      const next = id || crypto.randomUUID();
      if (!id) open(next);
      save([
        {
          id: next,
          turns: [
            ...(retry ? turns.slice(0, -1) : turns),
            { question, file: file?.name, ...data },
          ],
        },
        ...history.filter((h) => h.id !== next),
      ]);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  function remove(target: string) {
    if (id === target) open("");
    save(history.filter((h) => h.id !== target));
  }
  return { id, history, turns, busy, error, open, send, remove };
}
