// check-strict-types.mjs — a ratchet towards `noImplicitAny`.
//
// Runs tsc with --noImplicitAny and counts its errors per file of the app
// (src/). Each file may have at most the count in strict-types-baseline.json;
// a file not listed must have none. So new code is typed, and files with
// untyped values can only get better. When a file improves, lower its count:
//
//   npm run typecheck:strict -- --update
//
// scripts/ isn't counted: developer tools, run by hand, never shipped. They
// still get the ordinary type check.
//
// Once the baseline is empty, turn noImplicitAny on for src/ only (scripts/
// would need it off, e.g. a tsconfig of their own) and delete this script.

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const BASELINE = fileURLToPath(
  new URL("strict-types-baseline.json", import.meta.url),
);
const update = process.argv.includes("--update");

/** tsc's output with --noImplicitAny (it exits 2 when there are errors) */
function tscOutput() {
  try {
    return execFileSync(
      "npx",
      ["tsc", "-p", ".", "--noImplicitAny", "--pretty", "false"],
      { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    );
  } catch (err) {
    if (err.stdout) return err.stdout;
    throw err;
  }
}

/** @param {string} output @returns {Map<string, string[]>} file → its errors */
function errorsByFile(output) {
  const byFile = new Map();
  for (const line of output.split("\n")) {
    const m = line.match(/^(.+?)\(\d+,\d+\): error TS\d+/);
    // the app's code only
    if (!m || !m[1].startsWith("src/")) continue;
    if (!byFile.has(m[1])) byFile.set(m[1], []);
    byFile.get(m[1]).push(line);
  }
  return byFile;
}

const byFile = errorsByFile(tscOutput());
/** @type {Record<string, number>} */
const baseline = JSON.parse(readFileSync(BASELINE, "utf8"));

if (update) {
  // only ever lowers: a file can't be given more than it had
  /** @type {Record<string, number>} */
  const next = {};
  for (const [file, errors] of [...byFile].sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    next[file] = Math.min(errors.length, baseline[file] ?? 0);
  }
  writeFileSync(BASELINE, JSON.stringify(next, null, 2) + "\n");
  const before = Object.values(baseline).reduce((a, b) => a + b, 0);
  const after = Object.values(next).reduce((a, b) => a + b, 0);
  console.log(`strict-types-baseline.json: ${before} → ${after} errors`);
}

const worse = [];
const better = [];
for (const [file, errors] of byFile) {
  const allowed = baseline[file] ?? 0;
  if (errors.length > allowed) worse.push({ file, errors, allowed });
}
for (const [file, allowed] of Object.entries(baseline)) {
  const now = byFile.get(file)?.length ?? 0;
  if (now < allowed) better.push(`  ${file}: ${allowed} → ${now}`);
}

if (worse.length) {
  console.error("Untyped values (implicit any) in new or changed code:\n");
  for (const { file, errors, allowed } of worse) {
    console.error(`${file}: ${errors.length} (allowed ${allowed})`);
    // a file at 0 shows every error; others show them all too, as the new
    // ones can't be told apart from the old
    for (const e of errors) console.error(`  ${e.replace(/^.+?\(/, "(")}`);
  }
  console.error(
    "\nAdd JSDoc types (@param, @type, @returns) to the values above.",
  );
  process.exit(1);
}
if (better.length && !update) {
  console.error(
    "Fewer untyped values than the baseline allows — lock it in:\n\n" +
      better.join("\n") +
      "\n\n  npm run typecheck:strict -- --update\n",
  );
  process.exit(1);
}
const total = [...byFile.values()].reduce((n, e) => n + e.length, 0);
console.log(
  `noImplicitAny: ${total} errors in ${byFile.size} files, within the baseline`,
);
