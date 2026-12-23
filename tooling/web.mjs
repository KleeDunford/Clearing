/**
 * Runs the exported web app in a real browser, for walkthroughs and screenshots.
 *
 *   npx expo export -p web --output-dir /some/dir      (from apps/mobile, about 20 seconds)
 *
 *   import { launch } from "<repo>/tooling/web.mjs";
 *   const app = await launch({ dir: "/some/dir", now: "2027-01-05T19:30:00", records, dark: false });
 *   await app.page.goto(app.url + "/pause");
 *   await app.shot("/some/pause.png");                 (viewport; pass { full: true } for the page)
 *   await app.close();                                 (throws if the page logged an error)
 *
 * `now` is the time on the wall in the page, which is in New York. Add a zone ("…Z", "…-08:00") to
 * mean an exact moment. `records` seeds the database: [["profile", {id: "main", …}], …].
 */
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";

// Playwright comes from the machine, not from package.json: its version must match the browser.
const { chromium } = createRequire(import.meta.url)("playwright");

const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".json": "application/json",
  ".ttf": "font/ttf",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".css": "text/css",
  ".ico": "image/x-icon",
  ".wasm": "application/wasm",
};

export function serve(dir) {
  const server = createServer((req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname));
    let file = join(dir, path);
    if (!file.startsWith(dir) || !existsSync(file) || statSync(file).isDirectory())
      file = join(dir, "index.html");
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    res.end(readFileSync(file));
  });
  return new Promise((resolve) =>
    server.listen(0, "127.0.0.1", () =>
      resolve({ url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() }),
    ),
  );
}

const ZONE = "America/New_York";
/** Without a zone, JavaScript would read the time in the zone of the machine this runs on. */
function momentOf(now) {
  if (typeof now !== "string" || /(Z|[+-]\d\d:?\d\d)$/.test(now)) return new Date(now);
  const utc = new Date(now.includes("T") ? `${now}Z` : now);
  const inZone = new Date(`${utc.toLocaleString("en-US", { timeZone: ZONE })} UTC`);
  return new Date(2 * utc.getTime() - inZone.getTime());
}

export async function launch({
  dir,
  now,
  records = [],
  width = 390,
  height = 844,
  dark = false,
  scale = 1,
  reducedMotion = false,
} = {}) {
  const site = await serve(dir);
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: scale,
    colorScheme: dark ? "dark" : "light",
    reducedMotion: reducedMotion ? "reduce" : "no-preference",
    hasTouch: true,
    locale: "en-US",
    timezoneId: ZONE,
  });
  const page = await context.newPage();
  if (now) await page.clock.install({ time: momentOf(now) });
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
  await page.addInitScript((rows) => {
    if (localStorage.getItem("clearing/seeded")) return;
    for (const [collection, value] of rows)
      localStorage.setItem(`clearing/r/${collection}/${value.id}`, JSON.stringify(value));
    localStorage.setItem("clearing/seeded", "1");
  }, records);
  return {
    page,
    context,
    url: site.url,
    errors,
    async shot(path, { full = false } = {}) {
      await page.waitForTimeout(400);
      if (full) {
        // The app scrolls inside a view, so grow the window to the content first.
        const h = await page.evaluate(() =>
          Math.max(
            ...[...document.querySelectorAll("div")].map((d) =>
              d.scrollHeight > d.clientHeight ? d.scrollHeight - d.clientHeight : 0,
            ),
            0,
          ),
        );
        await page.setViewportSize({ width, height: Math.min(height + h, 6000) });
        await page.waitForTimeout(150);
      }
      await page.screenshot({ path });
      if (full) await page.setViewportSize({ width, height });
      return path;
    },
    async close() {
      await browser.close();
      site.close();
      if (errors.length)
        throw new Error(`The page logged ${errors.length} error(s):\n${errors.join("\n")}`);
    },
  };
}
