import test from "node:test";
import assert from "node:assert/strict";
import { analyze, parseRepo } from "./analyze.js";
test("accepts GitHub links and rejects paths or foreign hosts", () => {
  assert.equal(
    parseRepo("https://github.com/aks8618/RepoLens.git"),
    "aks8618/RepoLens",
  );
  for (const input of ["https://example.org/a/b", "a/..", "a/b/c", "a/b?token"])
    assert.throws(() => parseRepo(input));
});
test("resolves imports, re-exports, directory indexes and dynamic imports", () => {
  const [node] = analyze({
    "a.ts":
      "import './b.js'; export * from './c'; require('react'); import('./d'); import './b'; // require('fake')",
    "b.ts": "",
    "c/index.js": "",
    "d.jsx": "",
  });
  assert.deepEqual(node.deps, ["b.ts", "c/index.js", "d.jsx"]);
  assert.deepEqual(node.external, ["react"]);
});
test("records symbols and cyclic links without traversing dependencies recursively", () => {
  const nodes = analyze({
    "a.ts": "import './b'\nexport const foo = () => 1",
    "b.ts": "import './a'",
  });
  assert.deepEqual(nodes[0].symbols, [{ name: "foo", line: 2 }]);
  assert.deepEqual(nodes[1].deps, ["a.ts"]);
});
