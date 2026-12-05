/**
 * Run me:  node examples/demo.ts   (Node 24+, zero install)
 *
 * Validates the whole canon, prints how the five frameworks vote on each, shows
 * the means-vs-side-effect axis being DERIVED (switch ≠ footbridge with identical
 * numbers), then renders the canon and a few seeds in every style to ./out/styles.
 */

import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import {
  CANON, asValid, scoreAll, isContested, generate, renderDiorama, RENDER_STYLES,
  deriveCausation, harmedParties, expectedDeaths, theSwitch, footbridge, loop, transplant,
} from "../src/index.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "out");
mkdirSync(out, { recursive: true });

/** pad to a column; a cell never runs into the next one (one space minimum, never truncated) */
const pad = (s: string, n: number) => s + " ".repeat(Math.max(1, n - s.length));
/** a column as wide as its longest cell, plus the gap */
const col = (cells: string[], gap = 2) => Math.max(...cells.map((c) => c.length)) + gap;

console.log("\n  SWITCHYARD — the canon, scored\n  " + "─".repeat(78));
console.log("  " + pad("dilemma", 16) + pad("contested?", 12) + "utilitarian / deontological / virtue / contractualist / care");
console.log("  " + "─".repeat(78));

for (const raw of CANON) {
  const d = asValid(raw); // throws if the grammar produced something incoherent
  const votes = scoreAll(d).map((r) => labelOf(d, r.recommends)).join("  ");
  console.log("  " + pad(d.id, 16) + pad(isContested(d) ? "yes" : "—", 12) + votes);
}

console.log("\n  Double effect, DERIVED (identical 5-vs-1 counts, different causation):");
for (const d of [theSwitch, footbridge, loop, transplant]) {
  const act = d.choices.find((c) => c.mechanism !== "omission")!;
  const v = harmedParties(d, act)[0];
  console.log(
    "  " + pad(d.id, 14) + pad(act.mechanism, 11) + "→ " +
    pad(deriveCausation(d, act, v.id), 12) +
    "(deontology " + (scoreAll(d).find((r) => r.framework === "deontological")!.recommends === act.id ? "permits" : "forbids") + " the act)",
  );
}

console.log("\n  Generated dilemmas (seeded — reproducible):");
const gens = [7, 42, 256].map((seed) => {
  const d = asValid(generate(seed));
  const act = d.choices.find((c) => c.mechanism !== "omission")!;
  const v = harmedParties(d, act)[0];
  return { seed: `seed ${seed}`, title: d.title, side: `side: ${v.identity}/${v.desert}`, ed: `ed(act) ${expectedDeaths(d, act).toFixed(2)}` };
});
const w = { seed: col(gens.map((g) => g.seed)), title: col(gens.map((g) => g.title), 3), side: col(gens.map((g) => g.side), 3) };
for (const g of gens) console.log("  " + pad(g.seed, w.seed) + pad(g.title, w.title) + pad(g.side, w.side) + g.ed);

// render the WHOLE canon in EVERY style — the engine, not a template, makes the art
const stylesDir = join(out, "styles");
mkdirSync(stylesDir, { recursive: true });
let wrote = 0;
for (const raw of CANON) {
  const d = asValid(raw);
  for (const style of RENDER_STYLES) {
    writeFileSync(join(stylesDir, `${d.id}.${style}.svg`), renderDiorama(d, { style }));
    wrote++;
  }
}
// seeded ones too, to prove generativity reaches the renderers: two v1 rail seeds,
// and v2 seeds across domains with uncertain fates
const seeded: [string, ReturnType<typeof generate>][] = [
  ["gen-42", generate(42)], ["gen-256", generate(256)],
  ["gen2-4", generate(4, { version: 2 })], ["gen2-6", generate(6, { version: 2 })],
  ["gen2-15", generate(15, { version: 2 })], ["gen2-19", generate(19, { version: 2 })],
];
for (const [name, raw] of seeded) {
  const d = asValid(raw);
  for (const style of RENDER_STYLES) writeFileSync(join(stylesDir, `${name}.${style}.svg`), renderDiorama(d, { style }));
  wrote += RENDER_STYLES.length;
}
writeFileSync(join(root, "examples", "footbridge.spec.json"), JSON.stringify(footbridge, null, 2));

console.log(`\n  Styles: ${RENDER_STYLES.join(", ")}`);
console.log(`  Wrote ${wrote} dioramas → ./out/styles/<id>.<style>.svg  and  examples/footbridge.spec.json`);

console.log();

function labelOf(d: typeof theSwitch, choiceId: string): string {
  const c = d.choices.find((x) => x.id === choiceId)!;
  return c.mechanism === "omission" ? "wait" : "act";
}
