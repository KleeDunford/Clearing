/**
 * Makes every app icon from the mark in apps/mobile/src/components/art/mark-shapes.ts.
 *
 *   node tooling/icons.mjs
 *
 * Needs Node 22.18 or later (it reads a .ts file) and the machine's Playwright, as web.mjs does.
 * Run it again after changing the mark, and commit the images.
 */
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import {
  farTrees,
  glow,
  MARK_SIZE as M,
  nearTrees,
  onPage,
  onWood,
  sunlight,
} from "../apps/mobile/src/components/art/mark-shapes.ts";

const { chromium } = createRequire(import.meta.url)("playwright");
const OUT = fileURLToPath(new URL("../apps/mobile/assets/images/", import.meta.url));

const path = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const mark = ({ near, far, sun }) =>
  path(farTrees, far) + path(nearTrees, near) + path(sunlight, sun);
const plain = (color) => mark({ near: color, far: color, sun: color });
/** Drawn smaller or larger about the middle of the mark, which sits a little above its square. */
const scaled = (by, body) =>
  `<g transform="translate(${M / 2} ${M / 2}) scale(${by}) translate(${-M / 2} ${-M / 2})">${body}</g>`;
const wood = path(`M0 0H${M}V${M}H0Z`, onWood.wood);

// Android cuts the icon to a shape of its own: what matters stays inside the middle two thirds.
const SAFE = 0.64;

const images = [
  { name: "icon", size: 1024, body: wood + path(glow, onWood.glow) + mark(onWood), solid: true },
  {
    name: "store-icon",
    size: 512,
    body: wood + path(glow, onWood.glow) + mark(onWood),
    solid: true,
  },
  { name: "android-icon-foreground", size: 1024, body: scaled(SAFE, mark(onWood)) },
  {
    name: "android-icon-background",
    size: 1024,
    body: wood + scaled(SAFE, path(glow, onWood.glow)),
    solid: true,
  },
  { name: "android-icon-monochrome", size: 1024, body: scaled(SAFE, plain("#FFFFFF")) },
  // Android shows this one as a flat shape, whatever its colour.
  { name: "notification-icon", size: 96, body: scaled(1.1, plain("#FFFFFF")) },
  { name: "splash-icon", size: 1024, body: mark(onPage) },
  { name: "splash-icon-dark", size: 1024, body: mark(onWood) },
  {
    // At 16 pixels the far trees are specks, so the favicon leaves them out.
    name: "favicon",
    size: 96,
    body:
      `<clipPath id="tile"><rect width="${M}" height="${M}" rx="${M * 0.22}"/></clipPath>` +
      `<g clip-path="url(#tile)">${wood}${path(nearTrees, onWood.near)}${path(sunlight, onWood.sun)}</g>`,
  },
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const { name, size, body, solid } of images) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<body style="margin:0"><svg style="display:block" xmlns="http://www.w3.org/2000/svg" ` +
      `width="${size}" height="${size}" viewBox="0 0 ${M} ${M}">${body}</svg>`,
  );
  await page.screenshot({ path: `${OUT}${name}.png`, omitBackground: !solid });
  console.log(`${name}.png  ${size}x${size}`);
}
await browser.close();
