import { FiPaperclip, FiArrowUp, FiX } from "react-icons/fi";
import Textarea from "react-textarea-autosize";
import { useRef, useState } from "react";
export default function ChatInput({
  busy,
  send,
  text,
  setText,
}: {
  busy: boolean;
  send: (q: string, f?: File) => Promise<boolean>;
  text: string;
  setText: (t: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [file, attach] = useState<File>(),
    [error, warn] = useState("");
  async function submit() {
    if (busy || (!text.trim() && !file)) return;
    if (
      await send(
        text.trim() ||
          "Summarize this document and identify the relevant legal provisions.",
        file,
      )
    ) {
      attach(undefined);
      setText("");
      warn("");
    }
  }
  return (
    <div className="composer">
      {file && (
        <button
          className="pill"
          onClick={() => attach(undefined)}
          disabled={busy}
        >
          {file.name}
          <FiX />
        </button>
      )}
      <Textarea
        aria-label="Legal question"
        placeholder="Ask a question about Indian law…"
        minRows={2}
        maxRows={6}
        value={text}
        maxLength={2000}
        disabled={busy}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            submit();
          }
        }}
      />
      <div className="bar">
        <input
          ref={input}
          type="file"
          hidden
          accept=".pdf,.docx,.png,.jpg,.jpeg"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            if (f.size > 4 * 1024 * 1024) {
              warn("Choose a file up to 4 MB.");
              return;
            }
            attach(f);
            warn("");
          }}
        />
        <button disabled={busy} onClick={() => input.current?.click()}>
          <FiPaperclip />
          Attach document
        </button>
        <small>{error || "Up to 4 MB"}</small>
        <button
          className="send"
          disabled={busy || (!text.trim() && !file)}
          aria-label="Send question"
          onClick={submit}
        >
          <FiArrowUp />
        </button>
      </div>
    </div>
  );
}
