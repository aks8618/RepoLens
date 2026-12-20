import sample from "./sample.js";
import { unzipSync, strFromU8 } from "fflate";
import { analyze, parseRepo } from "./analyze.js";
export async function api(req, res) {
  res.setHeader("Content-Type", "application/json");
  try {
    if (req.url === "/demo")
      return res.end(
        JSON.stringify({ repo: "demo/storefront", nodes: analyze(sample) }),
      );
    const repo = parseRepo(
      new URL(req.url, "http://localhost").searchParams.get("repo") || "",
    );
    const response = await fetch(
      "https://codeload.github.com/" + repo + "/zip/HEAD",
      { signal: AbortSignal.timeout(25000), redirect: "error" },
    );
    if (!response.ok)
      throw Error(
        "Cannot download repository. Check the name and public visibility.",
      );
    const chunks = [];
    let size = 0;
    for await (const chunk of response.body) {
      size += chunk.length;
      if (size > 20e6)
        throw Error("Archive exceeds 20 MB. Try a smaller repository.");
      chunks.push(chunk);
    }
    let count = 0,
      total = 0,
      skipped = 0;
    const files = Object.create(null);
    const zip = unzipSync(new Uint8Array(Buffer.concat(chunks)), {
      filter: (entry) => {
        const name = entry.name;
        if (
          !/(?:\.(?:[cm]?[jt]sx?|py|java|go)|\/go\.mod)$/.test(name) ||
          /\/(node_modules|dist|build|coverage|vendor|\.next)\/|\.(min|d)\.[jt]s$/.test(
            name,
          )
        )
          return false;
        if (
          count >= 150 ||
          entry.originalSize > 150000 ||
          total + entry.originalSize > 2500000
        ) {
          skipped++;
          return false;
        }
        total += entry.originalSize;
        count++;
        return true;
      },
    });
    for (const [key, data] of Object.entries(zip))
      files[key.slice(key.indexOf("/") + 1)] = strFromU8(data);
    const nodes = analyze(files);
    if (!nodes.length) throw Error("No supported source files found.");
    res.end(JSON.stringify({ repo, skipped, nodes }));
  } catch (error) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: error.message }));
  }
}
