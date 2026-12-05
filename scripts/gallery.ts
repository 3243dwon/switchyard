/**
 * The daily gallery builder.
 *
 *   node scripts/gallery.ts                       # today's dilemma
 *   node scripts/gallery.ts 2026-06-24            # a specific day (reproducible)
 *   node scripts/gallery.ts 2026-12-06 --out DIR  # write somewhere other than gallery/
 *
 * Seeds a dilemma from the date (src/daily.ts picks the seed and the frozen
 * generator version: v1 through 2026-12-05, v2 from 2026-12-06), renders every
 * style, and rebuilds the contact-sheet README. The repo grows its own art — that
 * growing wall is the storefront. Run on a schedule by .github/workflows/daily.yml.
 */

import { writeFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";

import { dailyDilemma, dailyEntry, renderDiorama, RENDER_STYLES } from "../src/index.ts";
import type { DailyEntry } from "../src/index.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { values, positionals } = parseArgs({ options: { out: { type: "string" } }, allowPositionals: true });
const dir = values.out ? resolve(values.out) : join(root, "gallery");
const date = positionals[0] ?? new Date().toISOString().slice(0, 10);
mkdirSync(dir, { recursive: true });

const d = dailyDilemma(date);
for (const style of RENDER_STYLES) {
  writeFileSync(join(dir, `${date}.${style}.svg`), renderDiorama(d, { style }));
}

const indexPath = join(dir, "index.json");
const index: DailyEntry[] = existsSync(indexPath) ? JSON.parse(readFileSync(indexPath, "utf8")) : [];
const entry = dailyEntry(date, d);
const at = index.findIndex((e) => e.date === date);
if (at >= 0) index[at] = entry; else index.push(entry);
index.sort((a, b) => (a.date < b.date ? 1 : -1)); // newest first
writeFileSync(indexPath, JSON.stringify(index, null, 2));

// older frames carry a hero-art prompt file; link it only where one exists
const promptLink = (e: DailyEntry) => (existsSync(join(dir, `${e.date}.prompt.txt`)) ? ` · [hero prompt](${e.date}.prompt.txt)` : "");

const rows = index
  .map(
    (e) => `### ${e.date} — *${e.title}*

<img src="${e.date}.risograph.svg" width="420" alt="${e.title}, risograph"> <img src="${e.date}.inkwash.svg" width="280" alt="${e.title}, ink wash">

\`${e.mechanism}\` · \`${e.causation}\` · **${e.split}** · E[deaths]=${e.ed} — also [editorial](${e.date}.editorial.svg) · [animated](${e.date}.animated.svg)${promptLink(e)} · \`node scripts/gallery.ts ${e.date}\``,
  )
  .join("\n\n---\n\n");

const md = `# Switchyard — daily dilemma gallery

One algorithmically-composed moral dilemma a day, rendered by the [engine](../). Each is seeded by its date, so every frame is reproducible. ${index.length} dilemmas and counting.

---

${rows}
`;
writeFileSync(join(dir, "README.md"), md);
console.log(`gallery: wrote ${date} (seed ${entry.seed}, generator v${entry.generator ?? 1}) — "${d.title}" — ${index.length} entries total → ${dir}`);
