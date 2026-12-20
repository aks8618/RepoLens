# RepoLens

Explore the files behind a feature before you change it. RepoLens turns a public JavaScript, TypeScript, Python, Java or Go repository into an interactive dependency map you can run locally.

![RepoLens showing checkout.ts, its caller and its dependencies](preview.png)

## Quick start

Use Node.js 22.12+ and npm.

```sh
git clone https://github.com/aks8618/RepoLens.git
cd RepoLens
npm ci
npm start
```

Open [localhost:4173](http://127.0.0.1:4173) or the address printed in your terminal. The built-in storefront demo works offline after installation. No GitHub token or AI key is required.

## Follow a dependency

1. Select **checkout.ts** in the demo. Mint arrows lead to the files it imports. Purple arrows point in from files that import it.
2. Select **pricing.ts** to see which parts of the store depend on pricing. Use **View source** to inspect the calculation.
3. Paste a public GitHub URL or enter `sindresorhus/slugify` and choose **Analyze**. Search by path, drag the canvas, scroll to zoom or use the fit button.
4. Choose **Export JSON** to save paths, dependency lists, line counts and symbols. Source text is excluded from the export.

## Local AI

Install [Ollama](https://ollama.com/), start the app or run `ollama serve`, then download the default model once.

```sh
ollama pull qwen2.5:1.5b
```

Choose **Explain architecture** for an overview, then ask a follow-up. For a file-specific question, select a node and choose **Ask AI**. Try “Where is tax applied?” in the storefront demo. To use another installed local model, launch with `REPOLENS_MODEL=your-model npm start`.

The server calls Ollama on 127.0.0.1:11434. Each request includes a partial dependency map, up to five ranked source excerpts and up to four previous messages. Closing the dialog clears the conversation. Answers can miss files or invent details. Check paths and claims against the source. All other features work without Ollama.

## Complexity heatmap

Select **Complexity** to sort the explorer by score and color the graph. Mint indicates 1–3, amber 4–9 and coral 10+. Each file starts at one point. The analyzer adds points for recognized decisions such as branches, loops and logical operators. This file-level heuristic favors larger files. Use it to prioritize review, with the source open for context.

## How it works

The local Node process downloads the default branch ZIP from GitHub. It reads selected files in memory and parses them with the TypeScript compiler API for JS/TS and Tree-sitter through ast-grep for Python, Java and Go. Dagre lays out the graph and React renders it. RepoLens does not install or execute code from the analyzed project.

Keep the server on localhost. The API is part of the Vite middleware, so uploading the static dist directory alone will not run the importer.

## Scope and limits

- Public GitHub repositories only. The archive limit is 20 MB. The importer reads up to 150 files, 150 KB per file and 2.5 MB of source in total. Large projects can produce partial maps.
- Python resolves relative imports and common root or src packages. Java matches explicit imports to conventional package paths. Go uses go.mod to map packages to non-test files. Dynamic loading, implicit same-package references and custom build layouts can leave gaps.
- Includes JS, JSX, TS, TSX and common module extensions. Skips common build, vendor, dependency and coverage folders, plus common minified and declaration files.
- Resolves relative imports, re-exports, literal dynamic imports and literal require calls. Package names, path aliases and missing targets appear under **External or unresolved**. Computed imports are omitted.
- Arrows show static file dependencies. They do not describe runtime execution order.

## Development

Run `npm run dev` for hot reload, `npm test` for parser tests and `npm run build` for a production bundle. With Chrome installed and the app running on port 4173, run `npm run smoke` in another terminal to refresh the screenshot and test navigation, search and a live GitHub import. Set `TEST_AI=1 npm run smoke` to include a real Ollama conversation.

Contributions are welcome. For a resolution bug, include a minimal file tree and the expected import target. Add a regression case to `analyze.test.js` with your fix.

## License

[MIT](LICENSE) © 2026 aks8618
