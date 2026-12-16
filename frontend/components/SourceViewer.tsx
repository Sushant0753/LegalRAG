import Image from "next/image";
import { FiX, FiExternalLink } from "react-icons/fi";
import { useEffect, useRef, useState } from "react";
import type { Source } from "@/types/chat";
export default function SourceViewer({
  source,
  close,
}: {
  source: Source;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [image, setImage] = useState(""),
    [status, setStatus] = useState("Loading page…");
  useEffect(() => {
    ref.current?.showModal();
    let url = "";
    const controller = new AbortController();
    fetch("/api/sources/" + source.id, { signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const blob = await r.blob();
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setImage(url);
        setStatus(
          r.headers.get("X-Highlight") === "True"
            ? ""
            : "Exact highlight unavailable. See excerpt below.",
        );
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setStatus("Preview unavailable. See the indexed excerpt below.");
      });
    return () => {
      controller.abort();
      URL.revokeObjectURL(url);
    };
  }, [source]);
  return (
    <dialog ref={ref} onCancel={close}>
      <header>
        {source.source_file} · p. {source.page}
        <button onClick={close} aria-label="Close source">
          <FiX />
        </button>
      </header>
      {source.url?.startsWith("https://") && (
        <a
          target="_blank"
          rel="noreferrer"
          href={source.url.split("#")[0] + "#page=" + source.page}
        >
          Open original PDF <FiExternalLink />
        </a>
      )}
      {status && <p>{status}</p>}
      {image && (
        <Image
          unoptimized
          width={900}
          height={1200}
          style={{ height: "auto" }}
          src={image}
          alt={"Page " + source.page}
        />
      )}
      <blockquote>{source.text_excerpt}</blockquote>
    </dialog>
  );
}
