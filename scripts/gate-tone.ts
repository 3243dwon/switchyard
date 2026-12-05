/**
 * gate:tone — the words a reader sees never preach and never pass a verdict.
 *
 *   npm run gate:tone
 *
 * Switchyard is for exploring combinations, not for judging the person who
 * explores them, and it has no religious content (the owner's rule, 2026-12-04;
 * STORY.md "Tone"). This gate is the word-level floor of that rule: it scans
 * every string a page shows (the copy files, plus the site strings in
 * _design.ts) and fails on religious vocabulary or on words that grade the
 * reader. It cannot catch a verdict written in plain words ("you made him
 * one"); STORY.md's tone rules cover that, and a reviewer reads for it.
 *
 * Draft placeholders ("DRAFT:") also fail, so unfinished copy cannot ship, and
 * so does a straight apostrophe in the copy files: the pages set ’, so one ' in
 * a sentence shows as a typewriter mark among typeset ones.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const COPY = ["scripts/_story.json", "scripts/_prose.json", "scripts/_veil.json"];

/** fields that hold ids, not words a reader sees */
const NOT_SHOWN = new Set(["id", "lean", "rule", "mood", "kind", "order"]);

const RELIGIOUS = /\b(religio\w*|faith\w*|gods?|godly|divine|sacred|holy|sin|sins|sinful|sinner\w*|souls?|pray\w*|heaven\w*|hell|church\w*|temple|mosque|synagogue|scripture\w*|bible|biblical|quran|koran|worship\w*|bless\w*|grace|commandment\w*|salvation|saved by|damn\w*|karma|prophet\w*|angel\w*|devil\w*|saint\w*|aquinas|theolog\w*|priest\w*|monk\w*|spiritual\w*|afterlife|redemption|repent\w*)\b/i;
const VERDICT = /\b(wrong\w*|judg\w*|betray\w*|guilt\w*|blame\w*|fault\w*|shame\w*|ashamed|selfish\w*|coward\w*|hero\w*|evil|monster\w*|murder\w*|deserv\w*|should have|should've|you failed|paid for that|right thing)\b/i;

type Hit = { file: string; path: string; text: string; why: string };
const hits: Hit[] = [];
let scanned = 0;

function check(file: string, path: string, text: string) {
  scanned++;
  const r = text.match(RELIGIOUS);
  if (r) hits.push({ file, path, text, why: `religious word "${r[0]}"` });
  const v = text.match(VERDICT);
  if (v) hits.push({ file, path, text, why: `verdict word "${v[0]}"` });
  if (/\bDRAFT\b/.test(text)) hits.push({ file, path, text, why: "unfinished draft" });
  if (file.endsWith(".json") && text.includes("'")) hits.push({ file, path, text, why: "straight apostrophe: write ’" });
}

function walk(file: string, node: unknown, path: string) {
  if (typeof node === "string") return check(file, path, node);
  if (Array.isArray(node)) return node.forEach((x, i) => walk(file, x, `${path}[${i}]`));
  if (node && typeof node === "object")
    for (const [k, v] of Object.entries(node)) {
      if (k.startsWith("_") || NOT_SHOWN.has(k)) continue;
      walk(file, v, path ? `${path}.${k}` : k);
    }
}

for (const f of COPY) walk(f, JSON.parse(readFileSync(join(root, f), "utf8")), "");

// _design.ts: the site name, chapter names and colophon are written inline
const design = readFileSync(join(root, "scripts/_design.ts"), "utf8");
for (const m of design.matchAll(/(["'`])((?:(?!\1)[^\\\n]|\\.){12,})\1/g)) {
  const text = m[2];
  if (/[{};=<>]/.test(text) || !/\s/.test(text)) continue; // code, selectors, markup: not prose
  check("scripts/_design.ts", `line ${design.slice(0, m.index).split("\n").length}`, text);
}

console.log(`gate:tone — ${scanned} strings`);
if (hits.length) {
  for (const h of hits.slice(0, 60)) console.error(`${h.file} ${h.path}: ${h.why}\n    ${h.text.slice(0, 140)}`);
  if (hits.length > 60) console.error(`… and ${hits.length - 60} more`);
  process.exit(1);
}
console.log("ok — no religious words, no verdict words, no drafts");
