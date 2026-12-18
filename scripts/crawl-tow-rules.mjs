#!/usr/bin/env node
// crawl-tow-rules.mjs — snapshot tow.whfb.app rules for offline reference
//
// Usage:
//   node scripts/crawl-tow-rules.mjs [--output ~/path/to/output]
//   node scripts/crawl-tow-rules.mjs --subpages-only   # skip top-level re-fetch
//   node scripts/crawl-tow-rules.mjs --units-only      # only phase 3 (linked unit pages)
//   node scripts/crawl-tow-rules.mjs --armies-only     # only phase 4 (army pages)
//   node scripts/crawl-tow-rules.mjs --index-only      # only phase 5 (what the
//                                                      # site's index has and
//                                                      # the snapshot hasn't)
//
// Output (default: ~/tow-rules/):
//   index.json                      — route index
//   raw/{type}.json                 — top-level page props
//   raw/{type}/{entry}.json         — sub-page props
//   raw/unit/{slug}.json            — units the army pages only link to
//                                     (mounts, some named characters)
//   raw/army/{slug}.json            — each army's page: its rules, units
//                                     and army list (/army/{slug})
//   pages/{type}.md                 — consolidated Markdown per type
//   meta.json                       — buildId + fetch timestamps
//
// If the site's buildId has changed since the last full run, the previous
// snapshot is moved aside to {output}-{oldBuildId} so it can be diffed and
// cached sub-pages from an older site version are never reused.
//
// Rate-limited to 1 req/sec. Data NOT committed to repo.

import https from "node:https";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import {
  findIndex,
  idsIn,
  indexShrank,
  missingEntries,
  rawFileFor,
  MIN_INDEX_ENTRIES,
} from "./crawl/site-index.mjs";

const BASE_URL = "https://tow.whfb.app";
const USER_AGENT =
  "turner-overdrive-scraper/1.1 (personal project; https://github.com/gwildar/turner-overdrive)";
const DELAY_MS = 1000;
const MAX_RETRIES = 3;
// Abort after this many consecutive sub-page failures (e.g. site redeployed
// mid-crawl, so every /_next/data/{oldBuildId}/... URL now 404s).
const MAX_CONSECUTIVE_FAILURES = 10;

// ---------------------------------------------------------------------------
// CLI args
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const outputIdx = argv.indexOf("--output");
  const outputDir =
    outputIdx !== -1 && argv[outputIdx + 1]
      ? argv[outputIdx + 1].replace(/^~/, os.homedir())
      : path.join(os.homedir(), "tow-rules");
  const subpagesOnly = argv.includes("--subpages-only");
  const unitsOnly = argv.includes("--units-only");
  const armiesOnly = argv.includes("--armies-only");
  const indexOnly = argv.includes("--index-only");
  return { outputDir, subpagesOnly, unitsOnly, armiesOnly, indexOnly };
}

// ---------------------------------------------------------------------------
// HTTP
// ---------------------------------------------------------------------------

function get(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      { headers: { "User-Agent": USER_AGENT } },
      (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          /** @type {Error & { statusCode?: number }} */
          const err = new Error(`HTTP ${res.statusCode}`);
          err.statusCode = res.statusCode;
          reject(err);
          return;
        }
        let body = "";
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () => resolve(body));
      },
    );
    req.on("error", reject);
    req.setTimeout(15000, () =>
      req.destroy(new Error(`Timeout fetching ${url}`)),
    );
  });
}

// Some FAQ slugs are whole questions — longer than the 255-byte filename
// limit. Keep short slugs as-is; truncate long ones and add a hash so they
// stay unique and stable between runs.
const MAX_SLUG_FILENAME = 200;
function slugFilename(slug) {
  if (slug.length <= MAX_SLUG_FILENAME) return `${slug}.json`;
  const hash = crypto
    .createHash("sha1")
    .update(slug)
    .digest("hex")
    .slice(0, 12);
  return `${slug.slice(0, MAX_SLUG_FILENAME - 13)}-${hash}.json`;
}

/** A caught value's message (anything can be thrown) */
function errorMessage(err) {
  return err instanceof Error ? err.message : String(err);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Retry transient failures (network errors, timeouts, 429, 5xx) with backoff.
// 404s and other 4xx are returned immediately — retrying won't help.
async function getWithRetry(url) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await get(url);
    } catch (err) {
      const status =
        err instanceof Error && "statusCode" in err
          ? Number(err.statusCode)
          : 0;
      const transient = !status || status === 429 || status >= 500;
      if (!transient || attempt >= MAX_RETRIES) throw err;
      const wait = DELAY_MS * 2 ** (attempt + 1);
      console.log(
        `    retry ${attempt + 1}/${MAX_RETRIES} in ${wait}ms (${errorMessage(err)})`,
      );
      await sleep(wait);
    }
  }
}

function readMeta(outputDir) {
  const metaFile = path.join(outputDir, "meta.json");
  if (fs.existsSync(metaFile))
    return JSON.parse(fs.readFileSync(metaFile, "utf8"));
  // Older snapshots only had a .buildid file
  const buildIdFile = path.join(outputDir, ".buildid");
  if (fs.existsSync(buildIdFile))
    return { buildId: fs.readFileSync(buildIdFile, "utf8").trim() };
  return null;
}

function writeMeta(outputDir, meta) {
  fs.writeFileSync(
    path.join(outputDir, "meta.json"),
    JSON.stringify(meta, null, 2),
  );
  fs.writeFileSync(path.join(outputDir, ".buildid"), meta.buildId);
}

// ---------------------------------------------------------------------------
// Bootstrap
// ---------------------------------------------------------------------------

function extractNextData(html) {
  const match = html.match(
    /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/,
  );
  if (!match) throw new Error("Could not find __NEXT_DATA__ in homepage HTML");
  return JSON.parse(match[1]);
}

/**
 * Sections the homepage only links into, never to their own page: the
 * army lists, compositions and their rules (/warhammer-armies/…)
 */
const EXTRA_ROUTES = ["warhammer-armies"];

/** The army pages the homepage links: /army/{slug} */
function extractArmySlugs(html) {
  return [
    ...new Set(
      [...html.matchAll(/href="\/army\/([a-z0-9-]+)"/g)].map((m) => m[1]),
    ),
  ].sort();
}

function extractTopLevelRoutes(html) {
  const routes = new Set(EXTRA_ROUTES);
  const re = /href="(\/[a-z][a-z0-9-]*)"/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    const href = m[1];
    if (
      href === "/" ||
      href.startsWith("/_") ||
      href.startsWith("/api") ||
      href.startsWith("/apps")
    )
      continue;
    if (href.split("/").filter(Boolean).length === 1) routes.add(href.slice(1));
  }
  return [...routes].sort();
}

// ---------------------------------------------------------------------------
// Rich-text → Markdown
// ---------------------------------------------------------------------------

function rtToMd(node, listDepth = 0) {
  if (!node) return "";
  switch (node.nodeType) {
    case "document":
      return (node.content || [])
        .map((n) => rtToMd(n, listDepth))
        .join("")
        .trim();

    case "paragraph": {
      const text = (node.content || [])
        .map((n) => rtToMd(n, listDepth))
        .join("");
      return text.trim() ? `${text.trim()}\n\n` : "";
    }

    case "heading-1":
      return `# ${inline(node, listDepth)}\n\n`;
    case "heading-2":
      return `## ${inline(node, listDepth)}\n\n`;
    case "heading-3":
      return `### ${inline(node, listDepth)}\n\n`;
    case "heading-4":
      return `#### ${inline(node, listDepth)}\n\n`;
    case "heading-5":
      return `##### ${inline(node, listDepth)}\n\n`;
    case "heading-6":
      return `###### ${inline(node, listDepth)}\n\n`;

    case "unordered-list": {
      const indent = "  ".repeat(listDepth);
      const items = (node.content || [])
        .map((li) => `${indent}- ${liText(li, listDepth + 1)}`)
        .join("\n");
      return `${items}\n\n`;
    }

    case "ordered-list": {
      const indent = "  ".repeat(listDepth);
      const items = (node.content || [])
        .map((li, i) => `${indent}${i + 1}. ${liText(li, listDepth + 1)}`)
        .join("\n");
      return `${items}\n\n`;
    }

    case "list-item":
      return liText(node, listDepth);

    case "blockquote": {
      const text = (node.content || [])
        .map((n) => rtToMd(n, listDepth))
        .join("")
        .trim();
      return (
        text
          .split("\n")
          .map((l) => `> ${l}`)
          .join("\n") + "\n\n"
      );
    }

    case "hr":
      return `---\n\n`;

    case "table": {
      const rows = node.content || [];
      if (!rows.length) return "";
      const cells = (row) =>
        (row.content || []).map((cell) =>
          (cell.content || [])
            .map((n) => rtToMd(n, listDepth))
            .join("")
            .trim()
            .replace(/\|/g, "\\|"),
        );
      const colCount = Math.max(...rows.map((r) => (r.content || []).length));
      const pad = (arr) => {
        while (arr.length < colCount) arr.push("");
        return arr;
      };
      const header = pad(cells(rows[0]));
      const sep = header.map(() => "---");
      const body = rows.slice(1).map((r) => `| ${pad(cells(r)).join(" | ")} |`);
      return (
        [`| ${header.join(" | ")} |`, `| ${sep.join(" | ")} |`, ...body].join(
          "\n",
        ) + "\n\n"
      );
    }

    case "hyperlink": {
      const uri = node.data?.uri || "";
      return `[${inline(node, listDepth)}](${uri})`;
    }

    case "entry-hyperlink":
    case "asset-hyperlink":
      return inline(node, listDepth);

    case "embedded-entry-block":
    case "embedded-asset-block":
    case "embedded-entry-inline":
      return "";

    case "text": {
      let t = node.value || "";
      if (!t) return "";
      const marks = (node.marks || []).map((m) => m.type);
      if (marks.includes("code")) return `\`${t}\``;
      if (marks.includes("bold") && marks.includes("italic"))
        return `**_${t}_**`;
      if (marks.includes("bold")) return `**${t}**`;
      if (marks.includes("italic")) return `_${t}_`;
      return t;
    }

    default:
      return (node.content || []).map((n) => rtToMd(n, listDepth)).join("");
  }
}

function inline(node, depth) {
  return (node.content || [])
    .map((n) => rtToMd(n, depth))
    .join("")
    .trim();
}

function liText(li, depth) {
  return (li.content || [])
    .map((child) => {
      if (
        child.nodeType === "unordered-list" ||
        child.nodeType === "ordered-list"
      ) {
        return "\n" + rtToMd(child, depth).trimEnd();
      }
      return rtToMd(child, depth).trim();
    })
    .join(" ")
    .trim();
}

// ---------------------------------------------------------------------------
// Markdown builders
// ---------------------------------------------------------------------------

function typePageToMarkdown(typeSlug, pageProps, entryPages) {
  const topEntry = pageProps?.entry;
  const name = topEntry?.fields?.name || typeSlug;
  const ref = topEntry?.fields?.pageReference;
  const topBody = topEntry?.fields?.body;

  const lines = [`# ${name}\n`];
  if (ref) lines.push(`_Rulebook page: ${ref}_\n`);
  if (topBody) {
    lines.push(rtToMd(topBody));
    lines.push("");
  }

  for (const { slug, pageProps: sub } of entryPages) {
    const e = sub?.entry;
    if (!e) continue;
    const entryName = e.fields?.name || slug;
    const entryRef = e.fields?.pageReference;
    const body = e.fields?.body;

    lines.push(`## ${entryName}\n`);
    if (entryRef) lines.push(`_Rulebook page: ${entryRef}_\n`);
    if (body) {
      lines.push(rtToMd(body));
      lines.push("");
    }
  }

  return (
    lines
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim() + "\n"
  );
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

/**
 * Phase 3: army pages only link to some units (a slug and name, no
 * profile) — mounts such as the Great Stag and some named characters. Their
 * full entries live at /unit/{slug}; fetch those into raw/unit/.
 */
async function fetchLinkedUnits(rawDir, buildId) {
  const full = new Set();
  const linked = new Set();
  (function scan(dir) {
    for (const f of fs.readdirSync(dir)) {
      const p = path.join(dir, f);
      if (fs.statSync(p).isDirectory()) scan(p);
      else if (p.endsWith(".json"))
        (function walk(n) {
          if (!n || typeof n !== "object") return;
          if (n.sys?.contentType?.sys?.id === "armyListEntry" && n.fields?.slug)
            (n.fields.unitProfile ? full : linked).add(n.fields.slug);
          for (const v of Object.values(n)) walk(v);
        })(JSON.parse(fs.readFileSync(p, "utf8")));
    }
  })(rawDir);
  const unitDir = path.join(rawDir, "unit");
  fs.mkdirSync(unitDir, { recursive: true });
  const todo = [...linked].filter(
    (s) => !full.has(s) && !fs.existsSync(path.join(unitDir, slugFilename(s))),
  );
  console.log(`\nPhase 3: ${todo.length} linked unit pages to fetch`);
  let saved = 0;
  let failed = 0;
  for (const slug of todo) {
    const url = `${BASE_URL}/_next/data/${buildId}/unit/${slug}.json`;
    try {
      const body = await getWithRetry(url);
      fs.writeFileSync(
        path.join(unitDir, slugFilename(slug)),
        JSON.stringify(JSON.parse(body), null, 2),
      );
      saved++;
    } catch (err) {
      console.log(`    FAILED /unit/${slug}: ${errorMessage(err)}`);
      failed++;
    }
    await sleep(DELAY_MS);
  }
  console.log(
    `  unit pages fetched: ${saved}${failed ? `, failed: ${failed}` : ""}`,
  );
  return failed;
}

/**
 * Phase 4: each army's page (/army/{slug}): its special rules, its units'
 * full profiles and its army list. The slugs come from the homepage.
 * @returns {Promise<number>} pages that failed
 */
async function fetchArmyPages(rawDir, buildId) {
  const homeHtml = await getWithRetry(`${BASE_URL}/`);
  const slugs = extractArmySlugs(homeHtml);
  const armyDir = path.join(rawDir, "army");
  fs.mkdirSync(armyDir, { recursive: true });
  console.log(`\nPhase 4: ${slugs.length} army pages`);
  let failed = 0;
  for (const slug of slugs) {
    const url = `${BASE_URL}/_next/data/${buildId}/army/${slug}.json`;
    try {
      const body = await getWithRetry(url);
      fs.writeFileSync(
        path.join(armyDir, slugFilename(slug)),
        JSON.stringify(JSON.parse(body), null, 2),
      );
    } catch (err) {
      console.log(`    FAILED /army/${slug}: ${errorMessage(err)}`);
      failed++;
    }
    await sleep(DELAY_MS);
  }
  return failed;
}

/** Every .json file under a folder */
function jsonFilesIn(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) return jsonFilesIn(p);
    return p.endsWith(".json") ? [p] : [];
  });
}

/**
 * Phase 5: the site's own index (an id → page map in one of its scripts,
 * from which it builds its menus): fetch each entry the snapshot hasn't,
 * whatever links to it or doesn't. The site's current buildId, from its
 * homepage: the snapshot's may be older.
 * @param {string} rawDir
 * @param {number | undefined} previousEntries - the index's size last time
 * @returns {Promise<{ entries: number, fetched: string[], missing: { path: string, reason: string }[] }>}
 */
async function fetchFromIndex(rawDir, previousEntries) {
  const html = await getWithRetry(`${BASE_URL}/`);
  const { buildId } = extractNextData(html);
  const scripts = [];
  for (const [, src] of html.matchAll(/src="(\/_next\/static\/[^"]+\.js)"/g)) {
    scripts.push(await getWithRetry(`${BASE_URL}${src}`));
    await sleep(DELAY_MS);
  }
  const index = findIndex(scripts);
  if (!index)
    throw new Error(
      `The site's index wasn't found in its scripts (fewer than ${MIN_INDEX_ENTRIES} entries): the crawl can't check for pages it missed`,
    );
  if (indexShrank(index.size, previousEntries))
    throw new Error(
      `The site's index has ${index.size} entries, ${previousEntries} last time: part of it may be in a script the homepage doesn't name, so what it says is missing can't be trusted`,
    );
  /** @type {Set<string>} */
  const had = new Set();
  for (const f of jsonFilesIn(rawDir))
    for (const id of idsIn(JSON.parse(fs.readFileSync(f, "utf8")))) had.add(id);
  const todo = missingEntries(index, had);
  console.log(
    `\nPhase 5: ${index.size} entries in the site's index, ${todo.length} missing`,
  );
  const fetched = [];
  const missing = [];
  for (const { id, path: sitePath } of todo) {
    const file = path.join(rawDir, rawFileFor(sitePath, slugFilename));
    if (fs.existsSync(file)) {
      missing.push({ path: sitePath, reason: "file exists, id not in it" });
      continue;
    }
    try {
      const json = JSON.parse(
        await getWithRetry(`${BASE_URL}/_next/data/${buildId}${sitePath}.json`),
      );
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify(json, null, 2));
      if (idsIn(json).has(id)) fetched.push(sitePath);
      else missing.push({ path: sitePath, reason: "fetched, id not in page" });
    } catch (err) {
      missing.push({ path: sitePath, reason: errorMessage(err) });
    }
    await sleep(DELAY_MS);
  }
  for (const p of fetched) console.log(`    fetched ${p}`);
  for (const m of missing) console.log(`    MISSING ${m.path}: ${m.reason}`);
  console.log(
    `  index: ${fetched.length} fetched${missing.length ? `, ${missing.length} still missing` : ""}`,
  );
  if (missing.length) process.exitCode = 1;
  return { entries: index.size, fetched, missing };
}

/**
 * Phase 5, recorded in meta.json: what it found, or why it couldn't look.
 * Either way the meta already written stays (a full crawl's completedAt).
 * @param {string} outputDir
 * @param {string} rawDir
 */
async function runIndexPhase(outputDir, rawDir) {
  const meta = readMeta(outputDir);
  try {
    const { entries, fetched, missing } = await fetchFromIndex(
      rawDir,
      meta.index?.entries,
    );
    meta.index = { entries, fetched: fetched.length, missing };
  } catch (err) {
    console.error(`\nPhase 5 failed: ${errorMessage(err)}`);
    meta.index = { error: errorMessage(err) };
    process.exitCode = 1;
  }
  writeMeta(outputDir, meta);
}

async function main() {
  const { outputDir, subpagesOnly, unitsOnly, armiesOnly, indexOnly } =
    parseArgs(process.argv.slice(2));
  const rawDir = path.join(outputDir, "raw");
  const pagesDir = path.join(outputDir, "pages");

  console.log(`Output: ${outputDir}`);

  if (unitsOnly) {
    const meta = readMeta(outputDir);
    if (!meta) throw new Error("No meta.json found — run a full crawl first");
    await fetchLinkedUnits(rawDir, meta.buildId);
    return;
  }

  if (indexOnly) {
    if (!readMeta(outputDir))
      throw new Error("No meta.json found — run a full crawl first");
    await runIndexPhase(outputDir, rawDir);
    return;
  }

  if (armiesOnly) {
    const meta = readMeta(outputDir);
    if (!meta) throw new Error("No meta.json found — run a full crawl first");
    await fetchArmyPages(rawDir, meta.buildId);
    return;
  }

  let buildId;
  let topRoutes;
  let meta;

  // ------------------------------------------------------------------
  // Phase 1: top-level pages
  // ------------------------------------------------------------------
  if (!subpagesOnly) {
    console.log("\nPhase 1: top-level pages");
    console.log("Fetching homepage...");

    const homeHtml = await getWithRetry(`${BASE_URL}/`);
    const nextData = extractNextData(homeHtml);
    buildId = nextData.buildId;
    if (!buildId) throw new Error("Could not extract buildId");
    console.log(`buildId: ${buildId}`);

    // Site redeployed since the last snapshot? Move the old one aside rather
    // than mixing cached sub-pages from two different versions of the rules.
    const prev = readMeta(outputDir);
    if (prev && prev.buildId !== buildId) {
      const archiveDir = `${outputDir}-${prev.buildId}`;
      if (fs.existsSync(archiveDir))
        throw new Error(`Archive dir already exists: ${archiveDir}`);
      fs.renameSync(outputDir, archiveDir);
      console.log(
        `Site changed (was ${prev.buildId}) — previous snapshot moved to ${archiveDir}`,
      );
    }

    fs.mkdirSync(rawDir, { recursive: true });
    fs.mkdirSync(pagesDir, { recursive: true });

    // Save buildId for resumption
    meta =
      prev && prev.buildId === buildId
        ? prev
        : { buildId, startedAt: new Date().toISOString() };
    writeMeta(outputDir, meta);

    topRoutes = extractTopLevelRoutes(homeHtml);
    console.log(`Found ${topRoutes.length} top-level routes\n`);

    for (const route of topRoutes) {
      const url = `${BASE_URL}/_next/data/${buildId}/${route}.json`;
      try {
        process.stdout.write(`  /${route}... `);
        const body = await getWithRetry(url);
        const json = JSON.parse(body);
        fs.writeFileSync(
          path.join(rawDir, `${route}.json`),
          JSON.stringify(json, null, 2),
        );
        const title = json.pageProps?.entry?.fields?.name || route;
        console.log(`OK (${title})`);
      } catch (err) {
        console.log(`FAILED: ${errorMessage(err)}`);
      }
      await sleep(DELAY_MS);
    }
  } else {
    // Read saved buildId
    meta = readMeta(outputDir);
    if (!meta)
      throw new Error(
        "No meta.json/.buildid found — run without --subpages-only first",
      );
    buildId = meta.buildId;
    console.log(`Using saved buildId: ${buildId}`);
    topRoutes = fs
      .readdirSync(rawDir)
      .filter((f) => f.endsWith(".json"))
      .map((f) => f.replace(".json", ""))
      .sort();
    console.log(`Found ${topRoutes.length} cached top-level routes`);
  }

  // ------------------------------------------------------------------
  // Phase 2: sub-pages
  // ------------------------------------------------------------------
  console.log("\nPhase 2: sub-pages");

  const index = {};
  let savedSub = 0;
  let failedSub = 0;
  let consecutiveFailures = 0;

  for (const typeSlug of topRoutes) {
    const topRawPath = path.join(rawDir, `${typeSlug}.json`);
    if (!fs.existsSync(topRawPath)) continue;

    const topJson = JSON.parse(fs.readFileSync(topRawPath, "utf8"));
    const pageProps = topJson.pageProps;
    const entries = pageProps?.entries || [];

    if (entries.length === 0) {
      // No sub-entries — write page as-is from top-level body
      const md = typePageToMarkdown(typeSlug, pageProps, []);
      fs.writeFileSync(path.join(pagesDir, `${typeSlug}.md`), md);
      const title = pageProps?.entry?.fields?.name || typeSlug;
      index[typeSlug] = { title, mdFile: `pages/${typeSlug}.md`, entries: 0 };
      continue;
    }

    const subRawDir = path.join(rawDir, typeSlug);
    fs.mkdirSync(subRawDir, { recursive: true });

    console.log(`  ${typeSlug}: ${entries.length} entries`);

    const entryPages = [];

    for (let i = 0; i < entries.length; i++) {
      const entrySlug = entries[i].fields?.slug;
      if (!entrySlug) continue;

      const subRawPath = path.join(subRawDir, slugFilename(entrySlug));

      // Skip already fetched
      if (fs.existsSync(subRawPath)) {
        const cached = JSON.parse(fs.readFileSync(subRawPath, "utf8"));
        entryPages.push({ slug: entrySlug, pageProps: cached.pageProps });
        continue;
      }

      const url = `${BASE_URL}/_next/data/${buildId}/${typeSlug}/${entrySlug}.json`;
      try {
        const body = await getWithRetry(url);
        const json = JSON.parse(body);
        fs.writeFileSync(subRawPath, JSON.stringify(json, null, 2));
        entryPages.push({ slug: entrySlug, pageProps: json.pageProps });
        savedSub++;
        consecutiveFailures = 0;

        if ((i + 1) % 50 === 0) {
          console.log(`    ... ${i + 1}/${entries.length}`);
        }
      } catch (err) {
        // some sections list entries with no page of their own (errata):
        // their text is in the section's index, so keep that
        const listed = entries[i].fields?.body ? entries[i] : null;
        console.log(
          `    ${listed ? "no page" : "FAILED"} /${typeSlug}/${entrySlug}: ${errorMessage(err)}${listed ? " (text kept from the index)" : ""}`,
        );
        if (listed) {
          // saved like a fetched page, marked as taken from the index
          const pageProps = { entry: listed };
          fs.writeFileSync(
            subRawPath,
            JSON.stringify({ pageProps, fromIndex: true }, null, 2),
          );
          entryPages.push({ slug: entrySlug, pageProps });
        } else {
          failedSub++;
          entryPages.push({ slug: entrySlug, pageProps: null });
        }
        if (++consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
          // a run of failures may mean the site redeployed mid-crawl, or
          // only that these pages are gone: check the buildId
          const now = extractNextData(
            await getWithRetry(`${BASE_URL}/`),
          ).buildId;
          if (now !== buildId)
            throw new Error(
              `${consecutiveFailures} failures in a row and the site redeployed ` +
                `(buildId ${buildId} → ${now}). Re-run without --subpages-only.`,
              { cause: err },
            );
          console.log(
            `    ${consecutiveFailures} failures in a row; the site hasn't redeployed, carrying on`,
          );
          consecutiveFailures = 0;
        }
      }

      await sleep(DELAY_MS);
    }

    // Write consolidated Markdown
    const md = typePageToMarkdown(typeSlug, pageProps, entryPages);
    fs.writeFileSync(path.join(pagesDir, `${typeSlug}.md`), md);

    const title = pageProps?.entry?.fields?.name || typeSlug;
    index[typeSlug] = {
      title,
      mdFile: `pages/${typeSlug}.md`,
      entries: entries.length,
    };
    console.log(`    → pages/${typeSlug}.md (${entries.length} entries)`);
  }

  // army pages before the linked units: their unit lists are scanned too
  const failedArmies = await fetchArmyPages(rawDir, buildId);
  const failedUnits = await fetchLinkedUnits(rawDir, buildId);

  fs.writeFileSync(
    path.join(outputDir, "index.json"),
    JSON.stringify(index, null, 2),
  );
  writeMeta(outputDir, {
    ...meta,
    completedAt: new Date().toISOString(),
    failedSubPages: failedSub + failedUnits + failedArmies,
  });
  // last, once the crawl's record is written: what nothing linked to
  await runIndexPhase(outputDir, rawDir);

  console.log(
    `\nDone. Sub-pages fetched: ${savedSub}${failedSub ? `, failed: ${failedSub}` : ""} → ${outputDir}`,
  );
}

main().catch((err) => {
  console.error("Fatal:", err.message);
  process.exit(1);
});
