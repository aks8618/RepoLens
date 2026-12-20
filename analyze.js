import ts from "typescript";
import { posix as path } from "node:path";
const extensions = [
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".mts",
  ".cts",
];
export function analyze(files) {
  const names = new Set(Object.keys(files));
  return Object.entries(files).map(([id, source]) => {
    const tree = ts.createSourceFile(id, source, ts.ScriptTarget.Latest);
    const deps = new Set(),
      external = new Set(),
      symbols = [];
    function link(name) {
      if (typeof name !== "string") return;
      if (!name.startsWith(".")) return external.add(name);
      const base = path.join(path.dirname(id), name);
      const stem = base.replace(/\.[cm]?jsx?$/, "");
      const target = [
        base,
        ...extensions.flatMap((ext) => [
          stem + ext,
          base + ext,
          base + "/index" + ext,
        ]),
      ].find((p) => names.has(p));
      if (target) deps.add(target);
      else external.add(name);
    }
    function visit(n) {
      if (
        (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) &&
        n.moduleSpecifier
      )
        link(n.moduleSpecifier.text);
      if (
        ts.isCallExpression(n) &&
        (n.expression.kind === ts.SyntaxKind.ImportKeyword ||
          n.expression.text === "require") &&
        n.arguments[0] &&
        ts.isStringLiteral(n.arguments[0])
      )
        link(n.arguments[0].text);
      if (
        n.name &&
        (ts.isFunctionDeclaration(n) ||
          ts.isClassDeclaration(n) ||
          ts.isMethodDeclaration(n) ||
          (ts.isVariableDeclaration(n) &&
            n.initializer &&
            (ts.isArrowFunction(n.initializer) ||
              ts.isFunctionExpression(n.initializer))))
      )
        symbols.push({
          name: n.name.getText(tree),
          line: tree.getLineAndCharacterOfPosition(n.getStart(tree)).line + 1,
        });
      ts.forEachChild(n, visit);
    }
    visit(tree);
    return {
      id,
      source,
      deps: [...deps],
      external: [...external],
      symbols,
      lines: source.trimEnd().split("\n").length,
    };
  });
}
export function parseRepo(value) {
  const match = /^(?:https:\/\/github\.com\/)?([\w-]+)\/([\w.-]+?)\/?$/i.exec(
    value.trim(),
  );
  if (!match || /^\.+$/.test(match[2]))
    throw Error("Enter a GitHub URL or owner/repository.");
  return match[1] + "/" + match[2].replace(/\.git$/, "");
}
