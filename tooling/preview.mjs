/**
 * Builds the web app into one HTML file that works anywhere, with no server and no addresses:
 * scripts and fonts are written into the page.
 *
 *   node tooling/preview.mjs <output.html>
 *
 * Preview builds can move the clock (Settings → Preview) so ten days can be tried in ten minutes.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const app = join(dirname(fileURLToPath(import.meta.url)), "../apps/mobile");
const target = process.argv[2];
if (!target) throw new Error("Say where to write the page: node tooling/preview.mjs out.html");

const out = mkdtempSync(join(tmpdir(), "clearing-preview-"));
try {
  execFileSync("npx", ["expo", "export", "-p", "web", "--output-dir", out], {
    cwd: app,
    stdio: ["ignore", "ignore", "inherit"],
    env: { ...process.env, EXPO_PUBLIC_PREVIEW: "1" },
  });

  const files = readdirSync(out, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => join(f.parentPath, f.name));
  const TYPES = { ttf: "font/ttf", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml" };

  let html = readFileSync(join(out, "index.html"), "utf8");
  let used = 0;
  html = html.replace(/<script src="([^"]+)"[^>]*><\/script>/g, (_, src) => {
    let code = readFileSync(join(out, src), "utf8");
    // Expo writes each asset's address as a string ending in its hashed name. Swap the ones the
    // app loads for the file itself.
    code = code.replace(/"([^"\n]*\/assets\/[^"\n]+\.(ttf|png|jpg|svg))"/g, (whole, path, ext) => {
      const file = files.find((f) => basename(f) === basename(path));
      if (!file) return whole;
      used += 1;
      return JSON.stringify(`data:${TYPES[ext]};base64,${readFileSync(file).toString("base64")}`);
    });
    return `<script type="module">${code.replace(/<\/script/g, "<\\/script")}</script>`;
  });

  // The page can be served from any address; the app always starts at its own first screen.
  const start = `<script>try{history.replaceState(null,"","/")}catch(e){window.__clearingFixedAddress=true}</script>`;
  html = html
    .replace(/<title>[^<]*<\/title>/, "<title>Clearing preview</title>")
    .replace(/<link[^>]+rel="(?:icon|shortcut icon|manifest)"[^>]*>/g, "")
    .replace("<body>", `<body>${start}`);
  writeFileSync(target, html);
  console.log(`${target}: ${(html.length / 1e6).toFixed(1)} MB, ${used} files written in`);
} finally {
  rmSync(out, { recursive: true, force: true });
}
