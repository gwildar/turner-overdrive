#!/usr/bin/env node
// check-verbatim.mjs — fail when a PR adds a run of 12 or more words copied
// from the rules snapshot. Runs already in main's copy of the file don't count.
//
// Usage: node scripts/rules-gate/check-verbatim.mjs --snapshot <dir> --repo <checkout> --base <sha>
//
// Checks the lines the PR adds and its commit messages.
//
// Prints a count and file:line for each copy, never the text (job logs are public).

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const N = 12;

/**
 * Lowercased words: anything but a-z, 0-9 and ' splits words.
 * @param {string} text
 * @returns {string[]}
 */
export function normalise(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9']+/g, " ")
    .split(" ")
    .filter(Boolean);
}

/**
 * @param {string[]} words
 * @param {number} [n]
 * @returns {Set<string>}
 */
export function shingles(words, n = N) {
  const out = new Set();
  for (let i = 0; i + n <= words.length; i++)
    out.add(words.slice(i, i + n).join(" "));
  return out;
}

/**
 * Added lines that start a copy of n+ snapshot words. Consecutive added lines
 * of a file are read as one run of text, so a copy can span lines.
 * @param {{ added: {file: string, line: number, text: string}[],
 *           snapshotStrings: Iterable<string>,
 *           baseText: (file: string) => string }} args
 * @returns {{file: string, line: number}[]}
 */
export function findCopies({ added, snapshotStrings, baseText }) {
  // Each window of the added text → every place it starts
  /** @type {Map<string, {file: string, line: number}[]>} */
  const windows = new Map();
  let run = [];
  const flush = () => {
    const words = run.flatMap((l) =>
      normalise(l.text).map((w) => ({ w, at: l })),
    );
    for (let i = 0; i + N <= words.length; i++) {
      const key = words
        .slice(i, i + N)
        .map((x) => x.w)
        .join(" ");
      const at = { file: words[i].at.file, line: words[i].at.line };
      const all = windows.get(key);
      if (!all) windows.set(key, [at]);
      else if (!all.some((a) => a.file === at.file && a.line === at.line))
        all.push(at);
    }
    run = [];
  };
  for (const l of added) {
    const prev = run[run.length - 1];
    if (prev && (prev.file !== l.file || prev.line + 1 !== l.line)) flush();
    run.push(l);
  }
  flush();
  if (!windows.size) return [];

  // Stream the snapshot past them
  const hits = new Map();
  for (const s of snapshotStrings) {
    const words = normalise(s);
    for (let i = 0; i + N <= words.length; i++) {
      const at = windows.get(words.slice(i, i + N).join(" "));
      if (at) hits.set(words.slice(i, i + N).join(" "), at);
    }
  }

  // Drop what main already has; one hit per line
  const baseShingles = new Map();
  const out = new Map();
  for (const [key, all] of hits) {
    for (const at of all) {
      if (!baseShingles.has(at.file))
        baseShingles.set(at.file, shingles(normalise(baseText(at.file))));
      if (baseShingles.get(at.file).has(key)) continue;
      out.set(`${at.file}:${at.line}`, at);
    }
  }
  return [...out.values()].sort(
    (a, b) => a.file.localeCompare(b.file) || a.line - b.line,
  );
}

/**
 * Every run of text of n+ words in a parsed snapshot JSON value: long plain
 * strings, and each rich-text node's text joined up (Contentful splits a
 * paragraph into pieces wherever bold or italic starts or stops).
 * @param {any} v
 * @returns {Generator<string>}
 */
export function* stringsOf(v) {
  const long = (s) => s.split(/\s+/).filter(Boolean).length >= N;
  const textOf = (node) =>
    typeof node?.value === "string"
      ? node.value
      : Array.isArray(node?.content)
        ? node.content.map(textOf).join("")
        : "";
  if (typeof v === "string") {
    if (long(v)) yield v;
  } else if (Array.isArray(v)) for (const x of v) yield* stringsOf(x);
  else if (v && typeof v === "object") {
    if (typeof v.nodeType === "string" && Array.isArray(v.content)) {
      const t = textOf(v);
      if (long(t)) yield t;
    }
    for (const x of Object.values(v)) yield* stringsOf(x);
  }
}

/** Every run of text of n+ words in the snapshot's raw JSON files. */
function* snapshotStrings(dir) {
  for (const f of fs.readdirSync(path.join(dir, "raw"), {
    recursive: true,
  })) {
    if (!String(f).endsWith(".json")) continue;
    yield* stringsOf(
      JSON.parse(fs.readFileSync(path.join(dir, "raw", String(f)), "utf8")),
    );
  }
}

/** The PR's commit messages, which are public too, as added lines. */
function commitMessages(repo, base) {
  const log = execFileSync(
    "git",
    ["-C", repo, "log", "--format=%B%x00", `${base}..HEAD`],
    { encoding: "utf8", maxBuffer: 1 << 28 },
  );
  return log.split("\0").flatMap((msg, i) =>
    msg.split("\n").map((text, j) => ({
      file: `(commit message ${i + 1})`,
      line: j + 1,
      text,
    })),
  );
}

/** Added lines from git diff --unified=0. */
function addedLines(repo, base) {
  const diff = execFileSync(
    "git",
    [
      "-C",
      repo,
      "diff",
      "--unified=0",
      "--no-color",
      `${base}...HEAD`,
      "--",
      ".",
      ":!package-lock.json",
    ],
    { encoding: "utf8", maxBuffer: 1 << 28 },
  );
  const out = [];
  /** @type {string | null} */
  let file = null;
  let line = 0;
  for (const l of diff.split("\n")) {
    if (l.startsWith("+++ ")) file = l.startsWith("+++ b/") ? l.slice(6) : null;
    else if (l.startsWith("@@")) line = Number(/\+(\d+)/.exec(l)?.[1] ?? 0);
    else if (l.startsWith("+") && file)
      out.push({ file, line: line++, text: l.slice(1) });
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (n) => {
    const i = process.argv.indexOf(n);
    if (i === -1 || !process.argv[i + 1]) throw new Error(`${n} is required`);
    return process.argv[i + 1];
  };
  const repo = arg("--repo");
  const base = arg("--base");
  const hits = findCopies({
    added: [...addedLines(repo, base), ...commitMessages(repo, base)],
    snapshotStrings: snapshotStrings(arg("--snapshot")),
    baseText: (file) => {
      try {
        return execFileSync("git", ["-C", repo, "show", `${base}:${file}`], {
          encoding: "utf8",
          maxBuffer: 1 << 28,
          stdio: ["ignore", "pipe", "ignore"],
        });
      } catch {
        return ""; // a new file
      }
    },
  });
  console.log(`Copy check: ${hits.length} copied passage(s)`);
  for (const h of hits) console.log(`${h.file}:${h.line}`);
  process.exit(hits.length ? 1 : 0);
}
