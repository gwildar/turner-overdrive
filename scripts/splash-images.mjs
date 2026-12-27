/**
 * The iPhone startup images (public/splash/): a picture of index.html's
 * splash at each screen size it links. Run it when the splash changes:
 * npm run splash
 */
import fs from "node:fs";
import { chromium } from "@playwright/test";
import { preview } from "vite";

const links = [
  ...fs
    .readFileSync("index.html", "utf8")
    .matchAll(
      /device-width: (\d+)px\) and \(device-height: (\d+)px\) and \(-webkit-device-pixel-ratio: (\d)\)[^>]+href="([^"]+)"/g,
    ),
];
fs.mkdirSync("public/splash", { recursive: true });

const server = await preview({ preview: { port: 4199 } });
const browser = await chromium.launch();
for (const [, width, height, ratio, href] of links) {
  const page = await browser.newPage({
    viewport: { width: Number(width), height: Number(height) },
    deviceScaleFactor: Number(ratio),
  });
  // the splash stays without the app's code
  await page.route("**/*.js", (route) => route.abort());
  await page.goto("http://localhost:4199/", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `public${href}` });
  await page.close();
}
await browser.close();
await server.close();
console.log(`${links.length} startup images in public/splash/`);
