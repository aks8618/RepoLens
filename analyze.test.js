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
test("Python packages, aliases and relative imports", () => {
  const [n] = analyze({
    "pkg/main.py":
      "from . import utils as u\nfrom pkg.data import fetch\ndef run():\n  if u.ready and fetch(): return True",
    "pkg/utils.py": "",
    "pkg/data.py": "",
  });
  assert.deepEqual(n.deps, ["pkg/utils.py", "pkg/data.py"]);
  assert.equal(n.symbols[0].name, "run");
  assert.equal(n.complexity, 3);
});
test("Java explicit imports and methods", () => {
  const [n] = analyze({
    "Main.java": "import a.Foo; class Main { void run(){ if(true) return; } }",
    "src/main/java/a/Foo.java": "package a; class Foo {}",
  });
  assert.deepEqual(n.deps, ["src/main/java/a/Foo.java"]);
  assert.equal(n.symbols[1].name, "run");
  assert.equal(n.complexity, 2);
});
test("Go module packages omit tests", () => {
  const [n] = analyze({
    "go.mod": "module example.com/app",
    "main.go":
      'package main\nimport (\n "example.com/app/util"\n)\nfunc main(){for {break}}',
    "util/a.go": "package util",
    "util/a_test.go": "package util",
  });
  assert.deepEqual(n.deps, ["util/a.go"]);
  assert.equal(n.complexity, 2);
});
test("decision counts ignore comments and strings", () =>
  assert.equal(
    analyze({ "a.ts": '// if\nif(x && y) return "for";' })[0].complexity,
    3,
  ));
