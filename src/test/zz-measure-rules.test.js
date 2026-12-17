// Throwaway measurement (step 1 of the rules-from-data plan): not committed.
import { it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { owbToList } from "../parsers/from-owb.js";
import { bbToList } from "../parsers/from-battle-builder.js";
import { armyFromList } from "../parsers/army-from-list.js";
import catalog from "../data/battle-builder-catalog.json";

const OUT = process.env.MEASURE_OUT ?? "/tmp/measure.json";
const DIR = path.join(__dirname, "fixtures");
const names = (/** @type {any} */ u) =>
  u.specialRules.map((/** @type {any} */ r) => r.displayName);

it("compares rules from the list with rules from the data", () => {
  const rows = [];
  for (const f of fs.readdirSync(DIR).filter((f) => /\.(owb|bb|own)\.json$/.test(f))) {
    const json = JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8"));
    const list = f.includes(".bb.") ? bbToList(json, catalog) : owbToList(json);
    /** @type {any} */ (globalThis).__RULES_FROM_DATA = false;
    const before = armyFromList(structuredClone(list));
    /** @type {any} */ (globalThis).__RULES_FROM_DATA = true;
    const after = armyFromList(structuredClone(list));
    /** @type {any} */ (globalThis).__RULES_FROM_DATA = false;
    before.units.forEach((b, i) => {
      const a = after.units[i];
      const bn = names(b), an = names(a);
      const lost = bn.filter((n) => !an.includes(n));
      const gained = an.filter((n) => !bn.includes(n));
      if (lost.length || gained.length)
        rows.push({ file: f, composition: list.composition || "", unit: b.id.split(".")[0], lost, gained });
    });
  }
  fs.writeFileSync(OUT, JSON.stringify(rows, null, 1));
});
