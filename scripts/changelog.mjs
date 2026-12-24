/**
 * CHANGELOG.md: a section per release, from what src/data/whats-new.js
 * gained since the release before (a release that didn't touch it falls
 * back to its feat:/fix: commit subjects).
 *
 * Usage:
 *   node scripts/changelog.mjs              add package.json's version
 *   node scripts/changelog.mjs --backfill   rebuild from every v* tag
 *   node scripts/changelog.mjs --notes X.Y.Z  print X.Y.Z's section body
 */

import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const FILE = "CHANGELOG.md";
const WHATS_NEW = "src/data/whats-new.js";
const HEADER = `# Changelog

Every release of Turner Overdrive, newest first. A release's section is
also its GitHub Release's notes.
`;

/** @param {string[]} args */
const git = (args) =>
  execFileSync("git", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });

/** @param {string} a @param {string} b */
function compareVersions(a, b) {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] - pb[i];
  return 0;
}

/** Release tags' versions, oldest first */
function tagVersions() {
  return git(["tag", "--list", "v*"])
    .split("\n")
    .filter((t) => /^v\d+\.\d+\.\d+$/.test(t))
    .map((t) => t.slice(1))
    .sort(compareVersions);
}

const tmp = mkdtempSync(join(tmpdir(), "changelog-"));
let n = 0;

/**
 * What's New's entries in a file's text: features and fixes
 * @param {string | null} text
 * @returns {Promise<{ items: { title: string, text: string }[], fixes: string[] }>}
 */
async function readWhatsNew(text) {
  if (!text) return { items: [], fixes: [] };
  const file = join(tmp, `whats-new-${n++}.mjs`);
  writeFileSync(file, text);
  try {
    const m = await import(pathToFileURL(file).href);
    return { items: m.WHATS_NEW ?? [], fixes: m.WHATS_NEW_FIXES ?? [] };
  } catch {
    return { items: [], fixes: [] };
  }
}

/** @param {string} ref - a tag, or "" for the working tree */
function whatsNewText(ref) {
  if (!ref)
    return existsSync(WHATS_NEW) ? readFileSync(WHATS_NEW, "utf8") : null;
  try {
    return git(["show", `${ref}:${WHATS_NEW}`]);
  } catch {
    return null;
  }
}

/** The app's inline HTML as Markdown: <code> as backticks, other tags dropped */
const md = (/** @type {string} */ s) =>
  s
    .replace(/<code>(.*?)<\/code>/g, "`$1`")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();

/**
 * A release's section body: what What's New gained between two refs
 * @param {string} prevRef - the release before's tag ("" if none)
 * @param {string} ref - this release's tag ("" for the working tree)
 */
async function sectionBody(prevRef, ref) {
  const before = await readWhatsNew(prevRef ? whatsNewText(prevRef) : null);
  const now = await readWhatsNew(whatsNewText(ref));
  // an entry is new by its title (rewording one isn't news)
  const seenItems = new Set(before.items.map((i) => i.title));
  const seenFixes = new Set(before.fixes);
  const items = now.items.filter((i) => !seenItems.has(i.title));
  const fixes = now.fixes.filter((f) => !seenFixes.has(f));
  const out = [];
  if (items.length)
    out.push(
      "### New",
      "",
      ...items.map((i) => `- **${md(i.title)}**: ${md(i.text)}`),
      "",
    );
  if (fixes.length)
    out.push("### Fixes", "", ...fixes.map((f) => `- ${md(f)}`), "");
  if (out.length) return out.join("\n").trimEnd();
  if (!prevRef) return "- The first tagged release.";
  // no What's New change: the release's own commits
  const range = prevRef ? `${prevRef}..${ref || "HEAD"}` : ref || "HEAD";
  const subjects = git(["log", "--no-merges", "--format=%s", range])
    .split("\n")
    .filter((s) => /^(feat|fix)(\(.*?\))?!?:/.test(s))
    .map(
      (s) =>
        `- ${s.replace(/^(feat|fix)(\(.*?\))?!?:\s*/, (_, k) => (k === "feat" ? "New: " : "Fix: "))}`,
    );
  return subjects.length ? subjects.join("\n") : "- Maintenance.";
}

/** @param {string} version @param {string} date @param {string} body */
const section = (version, date, body) => `## ${version} (${date})\n\n${body}\n`;

/** The changelog's sections, by version */
function sectionsOf(/** @type {string} */ text) {
  const map = new Map();
  for (const part of text.split(/^(?=## \d)/m).slice(1)) {
    const v = part.match(/^## (\d+\.\d+\.\d+)/)?.[1];
    if (v) map.set(v, part.trimEnd() + "\n");
  }
  return map;
}

async function backfill() {
  const versions = tagVersions();
  const sections = [];
  for (let i = 0; i < versions.length; i++) {
    const tag = `v${versions[i]}`;
    const prev = i ? `v${versions[i - 1]}` : "";
    const date = git(["log", "-1", "--format=%ad", "--date=short", tag]).trim();
    sections.unshift(section(versions[i], date, await sectionBody(prev, tag)));
  }
  writeFileSync(FILE, `${HEADER}\n${sections.join("\n")}`);
  console.log(`${FILE}: ${versions.length} releases`);
}

/**
 * The remote's release tags: without the last one, its notes are listed again
 * (release-tag.yml makes them on GitHub, so a clone may not have them)
 */
function fetchTags() {
  try {
    git(["fetch", "--tags", "origin"]);
  } catch {
    console.warn(
      `Couldn't fetch the release tags: check ${FILE} doesn't repeat the last release`,
    );
  }
}

async function add() {
  fetchTags();
  const version = JSON.parse(readFileSync("package.json", "utf8")).version;
  const text = existsSync(FILE) ? readFileSync(FILE, "utf8") : HEADER;
  const sections = sectionsOf(text);
  // tagged releases the file missed (released elsewhere), then this one
  const tags = tagVersions();
  for (const [i, v] of tags.entries()) {
    if (sections.has(v)) continue;
    const tag = `v${v}`;
    const date = git(["log", "-1", "--format=%ad", "--date=short", tag]).trim();
    const prev = i ? `v${tags[i - 1]}` : "";
    sections.set(v, section(v, date, await sectionBody(prev, tag)));
    console.log(`${FILE}: added ${v} (tagged)`);
  }
  if (!sections.has(version)) {
    const prev = tags.filter((v) => compareVersions(v, version) < 0).pop();
    const date = new Date().toISOString().slice(0, 10);
    const body = await sectionBody(prev ? `v${prev}` : "", "");
    sections.set(version, section(version, date, body));
    console.log(`${FILE}: added ${version}`);
  }
  const ordered = [...sections.entries()]
    .sort(([a], [b]) => compareVersions(b, a))
    .map(([, s]) => s);
  writeFileSync(FILE, `${HEADER}\n${ordered.join("\n")}`);
}

/** @param {string | undefined} version */
function notes(version) {
  const v = (version ?? "").replace(/^v/, "");
  const body = sectionsOf(readFileSync(FILE, "utf8"))
    .get(v)
    ?.replace(/^## .*\n+/, "")
    .trim();
  if (!body) {
    console.error(`${FILE} has no ${v || "version"}`);
    process.exit(1);
  }
  console.log(body);
}

const [flag, arg] = process.argv.slice(2);
if (flag === "--backfill") await backfill();
else if (flag === "--notes") notes(arg);
else await add();
