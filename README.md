# RepoLens

Explore the files behind a feature before you change it. RepoLens turns a public JavaScript or TypeScript repository into an interactive dependency map you can run locally.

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

## How it works

The local Node process downloads the default branch ZIP from GitHub. It reads selected files in memory and parses them with the TypeScript compiler API. Dagre lays out the graph and React renders it. RepoLens does not install or execute code from the analyzed project.

Keep the server on localhost. The API is part of the Vite middleware, so uploading the static dist directory alone will not run the importer.

## Scope and limits

- Public GitHub repositories only. The archive limit is 20 MB. The importer reads up to 150 files, 150 KB per file and 2.5 MB of source in total. Large projects can produce partial maps.
- Includes JS, JSX, TS, TSX and common module extensions. Skips common build, vendor, dependency and coverage folders, plus common minified and declaration files.
- Resolves relative imports, re-exports, literal dynamic imports and literal require calls. Package names, path aliases and missing targets appear under **External or unresolved**. Computed imports are omitted.
- Arrows show static file dependencies. They do not describe runtime execution order.

## Development

Run `npm run dev` for hot reload, `npm test` for parser tests and `npm run build` for a production bundle. With Chrome installed and the app running on port 4173, run `npm run smoke` in another terminal to refresh the screenshot and test navigation, search and a live GitHub import.

Contributions are welcome. For a resolution bug, include a minimal file tree and the expected import target. Add a regression case to `analyze.test.js` with your fix.

## License

[MIT](LICENSE) © 2026 aks8618
