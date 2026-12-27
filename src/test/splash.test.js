/** The splash an iPhone shows as the home-screen app opens (index.html) */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const html = fs.readFileSync("index.html", "utf8");
const links = [
  ...html.matchAll(
    /<link\s+rel="apple-touch-startup-image"\s+media="([^"]+)"\s+href="([^"]+)"/g,
  ),
].map(([, media, href]) => ({ media, href }));

describe("iPhone startup images", () => {
  it("has some, each for a screen of its own", () => {
    expect(links.length).toBeGreaterThan(8);
    expect(new Set(links.map((l) => l.media)).size).toBe(links.length);
  });

  // iOS ignores one whose size isn't exactly the screen's
  it.each(links)("$href is its screen's size", ({ media, href }) => {
    const [width, height, ratio] = [
      ...media.matchAll(/(?:width|height|ratio): (\d+)/g),
    ].map((m) => Number(m[1]));
    const png = fs.readFileSync(`public${href}`);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([
      width * ratio,
      height * ratio,
    ]);
  });
});
