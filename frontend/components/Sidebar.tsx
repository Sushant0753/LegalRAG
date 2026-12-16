import { FiPlus, FiTrash2, FiMessageSquare, FiX } from "react-icons/fi";
import { PiScales } from "react-icons/pi";
import type { useChat } from "@/hooks/useChatMessage";
export default function Sidebar({
  chat,
  close,
}: {
  chat: ReturnType<typeof useChat>;
  close: () => void;
}) {
  return (
    <aside>
      <div className="brand">
        <PiScales />
        LegalRAG
        <button className="mobile" aria-label="Close menu" onClick={close}>
          <FiX />
        </button>
      </div>
      <button
        className="primary"
        disabled={chat.busy}
        onClick={() => {
          chat.open("");
          close();
        }}
      >
        <FiPlus /> New research
      </button>
      <h3>Recent research</h3>
      <nav>
        {chat.history.length === 0 && (
          <p>Your conversations will appear here.</p>
        )}
        {chat.history.map((h) => (
          <div key={h.id} className={chat.id === h.id ? "active" : ""}>
            <button
              disabled={chat.busy}
              onClick={() => {
                chat.open(h.id);
                close();
              }}
            >
              <FiMessageSquare />
              <span>{h.turns[0].question}</span>
            </button>
            <button
              disabled={chat.busy}
              aria-label="Delete conversation"
              onClick={() => {
                if (confirm("Delete this conversation from this browser?"))
                  chat.remove(h.id);
              }}
            >
              <FiTrash2 />
            </button>
          </div>
        ))}
      </nav>
      <small>History saved in this browser</small>
    </aside>
  );
}
