/**
 * Builds the web app into one HTML file that works anywhere, with no server and no addresses:
 * scripts and fonts are written into the page. It opens from a disk, or inside a frame on another
 * site. Where that frame blocks storage, what is typed lasts until the page closes.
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

/** What a search of its owner's pages finds it by. Everyone who can open the page can read it. */
const ABOUT =
  '<meta name="claude:search" content="A phone app that runs inside the page: an evening look-back, ' +
  "help when something is tempting, sorting one small area, short lessons, a notebook, and painted " +
  'woods with animals that visit. Cream paper, dark green and hand drawings.">';

/**
 * Runs in the page, before the app. The page's real address may be a file, `about:srcdoc` or a long
 * path on another site: it says nothing about where the app is, and often can't be changed. So the
 * app gets an address of its own, which starts at "/". Each step is still put in the browser's
 * history, so that the phone's back button works.
 */
function ownAddress() {
  const real = window.history;
  let path = "/";
  let state = null;
  const keep = (method) => (next, _title, to) => {
    if (to) path = String(to);
    state = next;
    try {
      real[method]({ ...next, path }, "");
    } catch {
      // Safari refuses more than 100 steps in half a minute. The app goes on without them.
    }
  };
  // First of all: the app looks at the state as soon as it hears of a step back.
  const read = () => {
    state = real.state;
    path = state?.path ?? path;
  };
  window.addEventListener("popstate", read, true);
  // Web pages open beside the preview, never in its place. Many frames block window.open but let
  // a link through.
  const open = (href) => {
    const link = document.createElement("a");
    link.href = href;
    if (/^https?:/.test(link.href)) Object.assign(link, { target: "_blank", rel: "noopener" });
    document.body.append(link);
    link.click();
    link.remove();
  };
  const url = () => new URL(path, "https://clearing.invalid");
  const location = {
    assign: open,
    replace: open,
    reload: () => window.location.reload(),
    toString: () => url().href,
  };
  for (const part of ["href", "origin", "protocol", "host", "pathname", "search", "hash"])
    Object.defineProperty(location, part, { get: () => url()[part] });
  window.clearingPage = {
    open,
    get location() {
      return location;
    },
    set location(href) {
      open(href);
    },
    history: {
      get state() {
        return state;
      },
      pushState: keep("pushState"),
      replaceState: keep("replaceState"),
      go: (steps) => real.go(steps),
      back: () => real.back(),
    },
  };
}

/**
 * Runs in the page too. A frame on claude.ai drops downloads without a word, but takes a file that is
 * handed to it. Anywhere else the browser's own download goes on as always.
 */
function handOverFiles() {
  const saver = window.claude?.use?.("downloads");
  window.addEventListener(
    "click",
    (event) => {
      const link = event.target?.closest?.("a[download]");
      if (!link || !saver) return;
      event.preventDefault();
      const file = fetch(link.href).then((answer) => answer.blob());
      Promise.all([saver, file])
        .then(([to, data]) => to?.save({ filename: link.download, data }))
        .catch(() => {}); // They said no.
    },
    true,
  );
}

const out = mkdtempSync(join(tmpdir(), "clearing-preview-"));
try {
  execFileSync("npx", ["expo", "export", "-p", "web", "--output-dir", out], {
    cwd: app,
    stdio: ["ignore", "ignore", "inherit"],
    env: { ...process.env, EXPO_PUBLIC_PREVIEW: "1", EXPO_NO_TELEMETRY: "1" },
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
    // The page's own `location` can't be replaced, so the app is pointed at the other one.
    for (const name of ["location", "history", "open"]) {
      const before = code;
      code = code.replace(new RegExp(`\\bwindow\\.${name}\\b`, "g"), `window.clearingPage.${name}`);
      if (code === before) throw new Error(`Nothing uses window.${name} any more: see ownAddress.`);
    }
    return `<script type="module">${code.replace(/<\/script/g, "<\\/script")}</script>`;
  });

  html = html
    .replace(/<title>[^<]*<\/title>/, () => `<title>Clearing preview</title>\n    ${ABOUT}`)
    .replace(/<link[^>]+rel="(?:icon|shortcut icon|manifest)"[^>]*>/g, "")
    .replace("<body>", () => `<body><script>(${ownAddress})();(${handOverFiles})()</script>`);
  writeFileSync(target, html);
  console.log(`${target}: ${(html.length / 1e6).toFixed(1)} MB, ${used} files written in`);
} finally {
  rmSync(out, { recursive: true, force: true });
}
