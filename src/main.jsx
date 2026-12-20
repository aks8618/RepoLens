import Assistant from "./Assistant.jsx";
const temperature = (n) =>
  n.complexity >= 10 ? "hot" : n.complexity >= 4 ? "warm" : "cool";
import React, { useState, useEffect, useMemo, useRef } from "react";
import { createRoot } from "react-dom/client";
import dagre from "@dagrejs/dagre";
import {
  Boxes,
  Search,
  ArrowRight,
  Minus,
  Plus,
  Maximize,
  Download,
  FolderGit2,
  CodeXml,
  Network,
  ArrowUpRight,
  X,
} from "lucide-react";
import "./style.css";
const file = (id) => id.split("/").pop();
const folder = (id) => id.slice(0, -file(id).length) || "./";
function layout(nodes) {
  const g = new dagre.graphlib.Graph()
    .setGraph({
      rankdir: "LR",
      ranksep: 84,
      nodesep: 56,
      marginx: 32,
      marginy: 32,
    })
    .setDefaultEdgeLabel(() => ({}));
  nodes.forEach((n) => g.setNode(n.id, { width: 182, height: 68 }));
  nodes.forEach((n) => n.deps.forEach((d) => g.setEdge(n.id, d)));
  dagre.layout(g);
  return g;
}
function MapView({ heat, nodes, active, select }) {
  const g = useMemo(() => layout(nodes), [nodes]);
  const box = useRef(),
    drag = useRef();
  const [v, set] = useState({ x: 0, y: 0, k: 1 });
  function fit() {
    if (!box.current) return;
    const { clientWidth: w, clientHeight: h } = box.current;
    const { width, height } = g.graph();
    const k = Math.min(1.25, w / width, (h - 90) / height);
    set({ x: (w - width * k) / 2, y: (h - height * k) / 2, k });
  }
  useEffect(() => {
    const observer = new ResizeObserver(fit);
    observer.observe(box.current);
    return () => observer.disconnect();
  }, [g]);
  function zoom(f) {
    const { clientWidth: w, clientHeight: h } = box.current;
    const k = Math.max(0.02, Math.min(3, v.k * f));
    set({
      k,
      x: w / 2 + ((v.x - w / 2) * k) / v.k,
      y: h / 2 + ((v.y - h / 2) * k) / v.k,
    });
  }
  useEffect(() => {
    const p = g.node(active),
      { clientWidth: w, clientHeight: h } = box.current;
    if (
      p &&
      (v.k < 0.5 ||
        Math.abs(p.x * v.k + v.x - w / 2) > w / 2 - 90 ||
        Math.abs(p.y * v.k + v.y - h / 2) > h / 2 - 60)
    ) {
      const k = Math.max(0.9, v.k);
      set({ k, x: w / 2 - p.x * k, y: h / 2 - p.y * k });
    }
  }, [active]);
  return (
    <section
      ref={box}
      onWheel={(e) => zoom(e.deltaY > 0 ? 0.89 : 1.12)}
      onPointerDown={(e) => {
        if (e.target.closest("button")) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = [e.clientX - v.x, e.clientY - v.y];
      }}
      onPointerMove={(e) => {
        if (drag.current)
          set({
            ...v,
            x: e.clientX - drag.current[0],
            y: e.clientY - drag.current[1],
          });
      }}
      onLostPointerCapture={() => (drag.current = null)}
    >
      <div className="legend">
        {heat ? (
          <>
            <i />
            1–3 <i className="warm" />
            4–9 <i className="hot" />
            10+
          </>
        ) : (
          <>
            <i /> Imports <i className="purple" /> Imported by
          </>
        )}
      </div>
      <div
        className="world"
        style={{
          transform:
            "translate(" + v.x + "px," + v.y + "px) scale(" + v.k + ")",
        }}
      >
        <svg width="1" height="1" style={{ overflow: "visible" }}>
          {g.edges().map((e) => {
            const color =
              e.v === active
                ? "#57eac1"
                : e.w === active
                  ? "#b396ff"
                  : "#58647a";
            const points = g.edge(e).points;
            const p = points.at(-1),
              q = points.at(-2);
            return (
              <g key={JSON.stringify(e)}>
                <polyline
                  fill="none"
                  stroke={color}
                  strokeWidth="2"
                  points={points.map((a) => a.x + "," + a.y).join(" ")}
                />
                <path
                  fill={color}
                  transform={
                    "translate(" +
                    p.x +
                    " " +
                    p.y +
                    ") rotate(" +
                    (Math.atan2(p.y - q.y, p.x - q.x) * 180) / Math.PI +
                    ")"
                  }
                  d="M0 0L-10 -5V5Z"
                />
              </g>
            );
          })}
        </svg>
        {nodes.map((n) => {
          const p = g.node(n.id);
          return (
            <button
              key={n.id}
              title={n.id}
              className={
                "node " +
                (heat ? temperature(n) + " " : "") +
                (active === n.id ? "selected" : "")
              }
              onClick={() => select(n.id)}
              style={{ left: p.x - 91, top: p.y - 34 }}
            >
              <b>
                {heat
                  ? n.complexity
                  : {
                      typescript: "TS",
                      javascript: "JS",
                      python: "Py",
                      java: "Java",
                      go: "Go",
                    }[n.language]}
              </b>
              <span>
                {file(n.id)}
                <small>{folder(n.id)}</small>
              </span>
            </button>
          );
        })}
      </div>
      <div className="controls">
        <button aria-label="Zoom out" onClick={() => zoom(0.8)}>
          <Minus />
        </button>
        {Math.round(v.k * 100)}%
        <button aria-label="Zoom in" onClick={() => zoom(1.25)}>
          <Plus />
        </button>
        <button aria-label="Fit graph" onClick={fit}>
          <Maximize />
        </button>
      </div>
    </section>
  );
}
function App() {
  const [heat, toggle] = useState(false),
    [mode, open] = useState(null);
  const [data, update] = useState(),
    [active, select] = useState(""),
    [input, edit] = useState(""),
    [query, search] = useState(""),
    [error, warn] = useState(""),
    [busy, loading] = useState(false),
    [code, show] = useState(false);
  async function load(repo) {
    loading(true);
    warn("");
    try {
      const res = await fetch(
        "/api/map/" + (repo ? "?repo=" + encodeURIComponent(repo) : "demo"),
      );
      const result = await res.json();
      if (!res.ok) throw Error(result.error);
      update(result);
      search("");
      select(result.nodes[repo ? 0 : 1].id);
    } catch (e) {
      warn(e.message);
    } finally {
      loading(false);
    }
  }
  useEffect(() => {
    load("");
  }, []);
  const n = data?.nodes.find((n) => n.id === active);
  function links(title, list) {
    return (
      <>
        <h4>
          {title} · {list.length}
        </h4>
        {list.length ? (
          list.map((id) => (
            <button
              className="link"
              key={id}
              title={id}
              onClick={() => select(id)}
            >
              <span>{file(id)}</span>
              <ArrowUpRight />
            </button>
          ))
        ) : (
          <small>None</small>
        )}
      </>
    );
  }
  return (
    <>
      <header>
        <strong>
          <Boxes />
          RepoLens
        </strong>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load(input.trim());
          }}
        >
          <FolderGit2 />
          <input
            aria-label="Repository"
            required
            placeholder="Paste a public GitHub URL or owner/repo"
            value={input}
            onChange={(e) => edit(e.target.value)}
          />
          <button disabled={busy}>
            {busy ? "Mapping…" : "Analyze"} <ArrowRight />
          </button>
        </form>
        <button
          disabled={busy}
          onClick={() => {
            edit("");
            load("");
          }}
        >
          Load demo
        </button>
      </header>
      {error && (
        <div role="alert">
          {error}
          <button onClick={() => warn("")}>
            <X />
          </button>
        </div>
      )}
      {n && (
        <>
          <nav>
            <Network />
            <strong>{data.repo}</strong>
            <small>
              {data.nodes.length} files　 /　{" "}
              {data.nodes.reduce((a, b) => a + b.deps.length, 0)} connections
            </small>
            {!!data.skipped && <small>{data.skipped} skipped by limits</small>}
            <button
              aria-pressed={heat}
              className={heat ? "on" : ""}
              onClick={() => toggle(!heat)}
            >
              Complexity
            </button>
            <button onClick={() => open("overview")}>
              Explain architecture
            </button>
            <button className="on" onClick={() => open("chat")}>
              Ask AI
            </button>
            {mode && (
              <Assistant
                nodes={data.nodes}
                active={active}
                mode={mode}
                close={() => open(null)}
              />
            )}
            <a
              download="dependencies.json"
              href={
                "data:application/json;charset=utf-8," +
                encodeURIComponent(
                  JSON.stringify(
                    data.nodes.map(({ source, ...rest }) => rest),
                    null,
                    2,
                  ),
                )
              }
            >
              <Download /> Export JSON
            </a>
          </nav>
          <main>
            <aside>
              <label>
                <Search />
                <input
                  placeholder="Find a file…"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <h4>Explorer</h4>
              {data.nodes
                .filter((m) => m.id.toLowerCase().includes(query.toLowerCase()))
                .sort((a, b) =>
                  heat ? b.complexity - a.complexity : a.id.localeCompare(b.id),
                )
                .map((m) => (
                  <button
                    title={m.id}
                    className={"row " + (active === m.id ? "on" : "")}
                    key={m.id}
                    onClick={() => select(m.id)}
                  >
                    <CodeXml />
                    <span>
                      {file(m.id)}
                      <small>{folder(m.id)}</small>
                    </span>
                  </button>
                ))}
            </aside>
            <MapView
              heat={heat}
              key={data.repo}
              nodes={data.nodes}
              active={active}
              select={select}
            />
            <article key={active}>
              <h4>File details</h4>
              <h2>{file(active)}</h2>
              <small>
                {active} · {n.lines} lines · {n.language}
              </small>
              <button className="source" onClick={() => show(true)}>
                <CodeXml /> View source
              </button>
              <div className={"score " + temperature(n)}>
                Complexity · {n.complexity}
              </div>
              <small>1 base point + {n.complexity - 1} decision points</small>
              {links("Imports", n.deps)}
              {links(
                "Imported by",
                data.nodes
                  .filter((m) => m.deps.includes(active))
                  .map((m) => m.id),
              )}
              <h4>Functions & classes</h4>
              {n.symbols.length ? (
                n.symbols.map((s, i) => (
                  <p key={i}>
                    {s.name} <small>L{s.line}</small>
                  </p>
                ))
              ) : (
                <small>None</small>
              )}
              {!!n.external.length && (
                <>
                  <h4>External or unresolved</h4>
                  {n.external.map((x) => (
                    <p key={x}>{x}</p>
                  ))}
                </>
              )}
            </article>
          </main>
          {code && (
            <dialog
              ref={(el) => {
                if (el && !el.open) el.showModal();
              }}
              onClose={() => show(false)}
            >
              <nav>
                {active}
                <button aria-label="Close" onClick={() => show(false)}>
                  <X />
                </button>
              </nav>
              <pre>
                {n.source.split("\n").map((line, i) => (
                  <div key={i}>
                    <em>{i + 1}</em>
                    {line}
                  </div>
                ))}
              </pre>
            </dialog>
          )}
        </>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
