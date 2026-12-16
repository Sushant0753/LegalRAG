import {
  FiSidebar,
  FiPlus,
  FiTrash2,
  FiMessageSquare,
  FiX,
} from "react-icons/fi";
import { PiScales } from "react-icons/pi";
import type { useChat } from "@/hooks/useChatMessage";
export default function Sidebar({
  chat,
  collapsed,
  toggle,
  closeButton,
  onSelect,
  close,
}: {
  collapsed: boolean;
  toggle: () => void;
  onSelect: () => void;
  closeButton: React.RefObject<HTMLButtonElement | null>;
  chat: ReturnType<typeof useChat>;
  close: () => void;
}) {
  const label = collapsed ? "Expand sidebar" : "Collapse sidebar";
  return (
    <aside id="research-sidebar">
      <div className="brand">
        <PiScales />
        <span>LegalRAG</span>
        <button
          className="sidebar-toggle"
          aria-expanded={!collapsed}
          aria-controls="research-history"
          aria-label={label}
          title={label}
          onClick={toggle}
        >
          <FiSidebar />
        </button>
        <button
          ref={closeButton}
          className="mobile"
          aria-label="Close menu"
          onClick={close}
        >
          <FiX />
        </button>
      </div>
      <button
        className="primary"
        title="New research"
        aria-label="New research"
        disabled={chat.busy}
        onClick={() => {
          chat.open("");
          onSelect();
        }}
      >
        <FiPlus /> <span>New research</span>
      </button>
      <h3>Recent research</h3>
      <nav id="research-history" aria-label="Recent research">
        {chat.history.length === 0 && (
          <p>Your conversations will appear here.</p>
        )}
        {chat.history.map((h) => (
          <div key={h.id} className={chat.id === h.id ? "active" : ""}>
            <button
              disabled={chat.busy}
              onClick={() => {
                chat.open(h.id);
                onSelect();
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
