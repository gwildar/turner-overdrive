#!/usr/bin/env node
// upload-tow-rules.mjs — upload the rules snapshot to the private R2 bucket
// that the rules check (.github/workflows/rules-check.yml) downloads from.
//
// Usage:
//   npm run crawl:rules     # take a snapshot first (~50 min)
//   npm run upload:rules [-- --input ~/tow-rules]
//
// Packs raw/, pages/ and meta.json into one .tar.gz and uploads it with
// Wrangler under your own login (npx wrangler login), so no write key is
// stored anywhere. The snapshot is Games Workshop's content: the bucket must
// stay private.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const BUCKET = "tow-rules-snapshot";
const KEY = "snapshot.tar.gz";

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}
const INPUT = arg("--input", path.join(os.homedir(), "tow-rules")).replace(
  /^~/,
  os.homedir(),
);

for (const p of ["raw", "pages", "meta.json"])
  if (!fs.existsSync(path.join(INPUT, p)))
    throw new Error(
      `No ${p} in ${INPUT}: run npm run crawl:rules first, or pass --input`,
    );

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "tow-rules-"));
const file = path.join(tmp, KEY);
try {
  execFileSync("tar", ["czf", file, "-C", INPUT, "raw", "pages", "meta.json"]);
  const mb = (fs.statSync(file).size / 1e6).toFixed(1);
  console.log(`Packed ${INPUT} (${mb} MB); uploading to r2://${BUCKET}/${KEY}`);
  execFileSync(
    "npx",
    [
      "wrangler",
      "r2",
      "object",
      "put",
      `${BUCKET}/${KEY}`,
      "--file",
      file,
      "--content-type",
      "application/gzip",
      "--remote",
    ],
    { stdio: "inherit" },
  );
  console.log("Uploaded. The rules check uses it from its next run.");
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
