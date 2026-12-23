/**
 * Makes every app icon from the mark in apps/mobile/src/components/art/mark-shapes.ts, with the
 * app's own pen and brush.
 *
 *   node tooling/icons.mjs [another folder to put them in]
 *
 * Needs Node 22.18 or later (it reads .ts files) and the machine's Playwright, as web.mjs does.
 * Run it again after changing the mark, and commit the images.
 */
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { brush, pen } from "../apps/mobile/src/components/art/ink.ts";
import { markSmall, markTiny } from "../apps/mobile/src/components/art/mark-shapes.ts";
import { artDark, artLight } from "../apps/mobile/src/components/art/palette.ts";

const { chromium } = createRequire(import.meta.url)("playwright");
const OUT = process.argv[2]
  ? `${process.argv[2]}/`
  : fileURLToPath(new URL("../apps/mobile/assets/images/", import.meta.url));

/** The sheet the mark is drawn on. */
const M = 120;
const WOOD = "#213D2E";
const wood = `<path d="M0 0H${M}V${M}H0Z" fill="${WOOD}"/>`;
const path = (d, fill, opacity = 1) => `<path d="${d}" fill="${fill}" opacity="${opacity}"/>`;

/** Two passes of the brush, then the pen. Flatter paint than on a page: an icon has no room for more. */
const painted = ({ wash, line }, nib, loose, art) =>
  wash
    .map(
      ([tone, d, strength = 1], i) =>
        path(brush(d, loose, i + 1), art[tone], 0.75 * strength) +
        path(brush(d, loose * 2, i + 21), art[tone], 0.35 * strength),
    )
    .join("") + path(pen(line, nib, 3), art.ink);
const small = (art) => painted(markSmall, 3, 1.6, art);
/** In one colour: solid trees, and the light between them. */
const plain = (color) =>
  path(brush(markTiny.wash.at(-1)[1], 0.6), color) +
  path(brush(markTiny.line, 0.3), color) +
  path(pen(markTiny.line, 5, 3), color);

/** Drawn smaller or larger about the middle of the square. */
const scaled = (by, body) =>
  `<g transform="translate(${M / 2} ${M / 2}) scale(${by}) translate(${-M / 2} ${-M / 2})">${body}</g>`;

/** Room round the trees, so the corners a phone cuts off are only wood. */
const ICON = 0.84;
// Android cuts the icon to a shape of its own: what matters stays inside the middle two thirds.
const SAFE = 0.62;

/** As large as the sharpest Android phone draws them: 108 points for an icon, 180 as it opens. */
const [ANDROID, SPLASH] = [432, 720];

const images = [
  { name: "icon", size: 1024, body: wood + scaled(ICON, small(artDark)), solid: true },
  { name: "store-icon", size: 512, body: wood + scaled(ICON, small(artDark)), solid: true },
  { name: "android-icon-foreground", size: ANDROID, body: scaled(SAFE, small(artDark)) },
  { name: "android-icon-background", size: ANDROID, body: wood, solid: true },
  { name: "android-icon-monochrome", size: ANDROID, body: scaled(SAFE, plain("#FFFFFF")) },
  // Android shows this one as a flat shape, whatever its colour.
  { name: "notification-icon", size: 96, body: scaled(1, plain("#FFFFFF")) },
  { name: "splash-icon", size: SPLASH, body: small(artLight) },
  { name: "splash-icon-dark", size: SPLASH, body: small(artDark) },
  {
    // At 16 pixels only two trees and the light between them are left.
    name: "favicon",
    size: 96,
    body:
      `<clipPath id="tile"><rect width="${M}" height="${M}" rx="${M * 0.22}"/></clipPath>` +
      `<g clip-path="url(#tile)">${wood}${scaled(0.9, painted(markTiny, 6, 0.8, artDark))}</g>`,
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
