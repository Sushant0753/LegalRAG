"use client";
import { useState, useEffect, useRef } from "react";
import {
  FiArrowUpRight,
  FiFileText,
  FiRefreshCw,
  FiBook,
  FiShield,
} from "react-icons/fi";
import Sidebar from "./Sidebar";
import TopNavbar from "./TopNavbar";
import ChatInput from "./ChatInput";
import SourceViewer from "./SourceViewer";
import { useChat } from "@/hooks/useChatMessage";
import type { Source } from "@/types/chat";
const prompts = [
  {
    icon: FiBook,
    title: "Constitution",
    q: "What rights does Article 21 protect?",
  },
  {
    icon: FiFileText,
    title: "Equality",
    q: "How does Article 14 describe equality before the law?",
  },
  {
    icon: FiShield,
    title: "Freedom of speech",
    q: "What does Article 19 say about freedom of speech?",
  },
];
export default function Workspace({ initial = "" }: { initial?: string }) {
  const chat = useChat(initial);
  const [menu, setMenu] = useState(false),
    [source, view] = useState<Source>(),
    [text, setText] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const preference = "legalrag.sidebar.collapsed";
  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(preference) === "true");
    } catch {
      // Storage is optional in private browsing.
    }
  }, []);
  function toggleSidebar() {
    setCollapsed(!collapsed);
    try {
      localStorage.setItem(preference, String(!collapsed));
    } catch {
      // The toggle still works for this session.
    }
  }
  function dismissMenu() {
    setMenu(false);
    menuButton.current?.focus();
  }
  useEffect(() => {
    if (!menu) return;
    closeButton.current?.focus();
    const desktop = window.matchMedia("(min-width: 821px)");
    const reset = () => setMenu(false);
    desktop.addEventListener("change", reset);
    return () => desktop.removeEventListener("change", reset);
  }, [menu]);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView();
  }, [chat.turns.length, chat.id, chat.busy]);
  useEffect(() => {
    setText("");
  }, [chat.id]);
  const empty = !chat.turns.length;
  return (
    <div
      className={`shell${menu ? " show" : ""}${collapsed ? " collapsed" : ""}`}
      onKeyDown={(e) => {
        if (menu && e.key === "Escape") dismissMenu();
      }}
    >
      {menu && (
        <button className="shade" aria-label="Dismiss" onClick={dismissMenu} />
      )}
      <Sidebar
        chat={chat}
        collapsed={collapsed}
        toggle={toggleSidebar}
        closeButton={closeButton}
        close={dismissMenu}
        onSelect={() => {
          if (menu) dismissMenu();
          setText("");
        }}
      />
      <main>
        <TopNavbar
          menuButton={menuButton}
          expanded={menu}
          menu={() => setMenu(true)}
        />
        <section className={empty ? "empty" : ""}>
          {empty ? (
            <div className="intro">
              <h3>Legal research assistant</h3>
              <h1>
                What would you like
                <br />
                to <em>research?</em>
              </h1>
              <p>Explore Indian law and check the cited passages yourself.</p>
            </div>
          ) : (
            <div className="feed">
              {chat.turns.map((turn, i) => (
                <article key={i}>
                  <div className="question">
                    {turn.question}
                    {turn.file && <small>{turn.file}</small>}
                  </div>
                  <h3>LegalRAG</h3>
                  <div className="answer">
                    {turn.answer
                      ?.split(/(\[\d+\]|\*\*[^*]+\*\*)/g)
                      .map((s, j) => {
                        if (s.startsWith("**"))
                          return <strong key={j}>{s.slice(2, -2)}</strong>;
                        const hit = turn.sources?.[Number(s.slice(1, -1)) - 1];
                        return hit && s.startsWith("[") ? (
                          <button
                            key={j}
                            className="cite"
                            onClick={() => view(hit)}
                          >
                            {s}
                          </button>
                        ) : (
                          s
                        );
                      })}
                  </div>
                  {!!turn.sources?.length && (
                    <details open>
                      <summary>
                        Retrieved passages · {turn.sources.length}
                      </summary>
                      {turn.sources.map((s, n) => (
                        <button
                          className="pill"
                          key={s.id}
                          onClick={() => view(s)}
                        >
                          [{n + 1}] {s.source_file} · p. {s.page}
                          <FiArrowUpRight />
                        </button>
                      ))}
                    </details>
                  )}
                  {i === chat.turns.length - 1 && !turn.file && (
                    <button
                      disabled={chat.busy}
                      onClick={() => chat.send(turn.question, undefined, true)}
                    >
                      <FiRefreshCw /> Regenerate
                    </button>
                  )}
                </article>
              ))}
              <div ref={end} />
            </div>
          )}
          <div className="dock">
            {chat.busy && <p role="status">Researching your question…</p>}
            {chat.error && <p role="alert">{chat.error}</p>}
            <ChatInput
              key={chat.id}
              busy={chat.busy}
              send={chat.send}
              text={text}
              setText={setText}
            />
          </div>
          {empty && (
            <div className="suggestions">
              {prompts.map(({ title, q, icon: Icon }) => (
                <button
                  key={title}
                  disabled={chat.busy}
                  onClick={() => setText(q)}
                >
                  <b>
                    <Icon />
                    {title}
                    <FiArrowUpRight />
                  </b>
                  {q}
                </button>
              ))}
            </div>
          )}
        </section>
        <footer>
          For research only. Verify sources and avoid sharing confidential
          information.
        </footer>
      </main>
      {source && <SourceViewer source={source} close={() => view(undefined)} />}
    </div>
  );
}
