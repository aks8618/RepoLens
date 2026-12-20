import React, { useState, useEffect, useRef } from "react";
import { X, Send, Sparkles } from "lucide-react";
export function evidence(nodes, active, question, overview) {
  const terms = question
    .toLowerCase()
    .split(/\W+/)
    .filter((t) => t.length > 3);
  const ranked = nodes
    .map((n) => {
      const text = (
        n.id +
        " " +
        n.symbols.map((s) => s.name).join(" ")
      ).toLowerCase();
      const score = overview
        ? n.deps.length
        : (n.id === active ? 5 : 0) +
          terms.reduce(
            (s, t) =>
              s +
              (text.includes(t)
                ? 10
                : n.source.toLowerCase().includes(t)
                  ? 1
                  : 0),
            0,
          );
      return { n, score };
    })
    .sort((a, b) => b.score - a.score)
    .map((r) => r.n);
  const graph = ranked
    .map(
      (n) =>
        n.id +
        " imports " +
        (n.deps.join(", ") || "no resolved files") +
        " | score " +
        n.complexity,
    )
    .join("\n")
    .slice(0, 4800);
  const samples = ranked
    .slice(0, 5)
    .map((n) => n.id + "\n" + n.source.slice(0, 1350))
    .join("\n\n");
  return (
    "Selected file: " +
    active +
    "\nDependency map (may be partial):\n" +
    graph +
    "\nSource excerpts:\n" +
    samples
  );
}
export default function Assistant({ nodes, active, close, mode }) {
  const [history, set] = useState([]),
    [question, edit] = useState(""),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [model, identify] = useState("");
  const end = useRef(),
    dialog = useRef();
  async function ask(q, overview = false) {
    if (!q.trim() || busy) return;
    warn("");
    wait(true);
    edit("");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          context: evidence(nodes, active, q, overview),
          history: history
            .slice(-4)
            .map((m) => ({ ...m, content: m.content.slice(0, 900) })),
          question: q,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw Error(data.error);
      identify(data.model);
      set([
        ...history,
        { role: "user", content: q },
        { role: "assistant", content: data.answer },
      ]);
    } catch (e) {
      warn(e.message);
      edit(q);
    } finally {
      wait(false);
    }
  }
  const explain = () =>
    ask(
      "Explain this repository’s architecture. Identify entry points, major components and one concrete dependency flow with file paths.",
      true,
    );
  useEffect(() => {
    dialog.current.showModal();
    if (mode === "overview") explain();
  }, []);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [history, busy]);
  return (
    <dialog ref={dialog} onClose={close} className="assistant">
      <nav>
        <Sparkles />
        Repository chat
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </nav>
      <div className="thread">
        <small>
          Local Ollama {model} · Selected file: {active}
        </small>
        <button className="source" disabled={busy} onClick={explain}>
          Explain architecture
        </button>
        {history.map((m, i) => (
          <div key={i} className={m.role}>
            {m.content}
          </div>
        ))}
        {busy && <p>Reading repository excerpts…</p>}
        {error && <div role="alert">{error}</div>}
        <div ref={end} />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(question);
        }}
      >
        <input
          autoFocus
          maxLength={1200}
          aria-label="Question"
          placeholder="Ask about this repository…"
          value={question}
          onChange={(e) => edit(e.target.value)}
        />
        <button disabled={busy} aria-label="Send">
          <Send />
        </button>
      </form>
      <small>
        Answers use selected excerpts and can be inaccurate. Check the source.
      </small>
    </dialog>
  );
}
