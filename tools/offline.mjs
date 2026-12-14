import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { build } from "vite";

// Build a single file for classroom laptops. No server, sign-in or network
// requests are needed. Local saves belong to this file, not the live site.
const stage = "node_modules/.undertone-offline";
const output = process.argv[2] || "offline";
await build({
  configFile: false,
  base: "./",
  build: {
    assetsInlineLimit: 8 * 1024 * 1024,
    outDir: stage,
    emptyOutDir: true,
    copyPublicDir: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const assets = await readdir(join(stage, "assets"));
const script = assets.find((name) => name.endsWith(".js"));
const style = assets.find((name) => name.endsWith(".css"));
if (assets.length !== 2 || !script || !style) {
  throw new Error("The offline build unexpectedly emitted external assets.");
}
const [html, css, js] = await Promise.all([
  readFile(join(stage, "index.html"), "utf8"),
  readFile(join(stage, "assets", style), "utf8"),
  readFile(join(stage, "assets", script), "utf8"),
]);
const single = html
  .replace(/<script[^>]*src="[^"]+"[^>]*><\/script>/i, () =>
    "<script type='module'>" + js.replace(/<\/script/gi, "<\\/script") + "</script>")
  .replace(/<link rel="stylesheet"[^>]*>/i, () => "<style>" + css + "</style>");
if (single === html || /<script[^>]*src=|<link rel="stylesheet"/i.test(single)) {
  throw new Error("Failed to inline the offline game.");
}
await mkdir(output, { recursive: true });
await writeFile(join(output, "Play Undertone.html"), single);
