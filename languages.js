import { parse, registerDynamicLanguage } from "@ast-grep/napi";
import python from "@ast-grep/lang-python";
import java from "@ast-grep/lang-java";
import go from "@ast-grep/lang-go";
import { posix as path } from "node:path";
registerDynamicLanguage({ python, java, go });
const branches = new Set(
  "if_statement elif_clause for_statement enhanced_for_statement while_statement do_statement catch_clause except_clause conditional_expression ternary_expression switch_label expression_case type_case case_clause for_in_clause if_clause communication_case".split(
    " ",
  ),
);
const definitions = new Set(
  "function_definition class_definition function_declaration method_declaration constructor_declaration class_declaration interface_declaration enum_declaration record_declaration type_spec".split(
    " ",
  ),
);
export function foreign(id, source, names, modules) {
  const language = { ".py": "python", ".java": "java", ".go": "go" }[
    path.extname(id)
  ];
  if (!language) return;
  const deps = new Set(),
    external = new Set(),
    symbols = [];
  let complexity = 1;
  function resolve(label, targets) {
    if (!targets.length) external.add(label);
    for (const name of targets) if (name !== id) deps.add(name);
  }
  function py(mod, part) {
    const depth = mod.match(/^\.*/)[0].length;
    const base = mod.slice(depth).replaceAll(".", "/");
    const roots = depth
      ? [path.join(path.dirname(id), "../".repeat(depth - 1))]
      : ["", "src"];
    for (const suffix of part ? [part, ""] : [""]) {
      for (const root of roots) {
        const p = path.join(root, base, suffix);
        const hit = [p + ".py", path.join(p, "__init__.py")].find((x) =>
          names.has(x),
        );
        if (hit) return resolve(mod, [hit]);
      }
    }
    external.add(mod + (part ? " " + part : ""));
  }
  const stack = [parse(language, source).root()];
  while (stack.length) {
    const node = stack.pop(),
      kind = node.kind(),
      children = node.children();
    if (
      (branches.has(kind) &&
        !(kind === "switch_label" && node.text().startsWith("default"))) ||
      ["&&", "||", "and", "or"].includes(kind)
    )
      complexity++;
    if (definitions.has(kind)) {
      const name = node.field("name");
      if (name)
        symbols.push({ name: name.text(), line: node.range().start.line + 1 });
    }
    if (kind === "import_statement" || kind === "import_from_statement") {
      const mod = node.field("module_name")?.text();
      for (const child of children) {
        if (
          !["dotted_name", "aliased_import", "wildcard_import"].includes(
            child.kind(),
          ) ||
          child.range().start.index ===
            node.field("module_name")?.range().start.index
        )
          continue;
        const name = child.text().split(/\s+/)[0];
        if (mod) py(mod, name);
        else py(name);
      }
    }
    if (language === "java" && kind === "import_declaration") {
      const label = node
        .text()
        .replace(/^import\s+(static\s+)?/, "")
        .replace(/;$/, "")
        .trim();
      let p = label.replaceAll(".", "/");
      if (/^import\s+static/.test(node.text())) p = path.dirname(p);
      resolve(
        label,
        [...names].filter(
          (x) =>
            x.endsWith(".java") &&
            ("/" + x).endsWith(
              "/" +
                (p.endsWith("/*")
                  ? path.dirname(p) + "/" + path.basename(x)
                  : p + ".java"),
            ),
        ),
      );
    }
    if (language === "go" && kind === "import_spec") {
      const label = node.field("path")?.text().slice(1, -1);
      if (label) {
        const entry = modules.find(
          ([prefix]) => label === prefix || label.startsWith(prefix + "/"),
        );
        const dir = entry
          ? path.join(entry[1], label.slice(entry[0].length))
          : label;
        resolve(
          label,
          [...names].filter(
            (x) =>
              x.endsWith(".go") &&
              !x.endsWith("_test.go") &&
              path.dirname(x) === dir,
          ),
        );
      }
    }
    for (let i = children.length - 1; i >= 0; i--) stack.push(children[i]);
  }
  return {
    id,
    source,
    language,
    complexity,
    deps: [...deps],
    external: [...external],
    symbols,
    lines: source.trimEnd().split("\n").length,
  };
}
