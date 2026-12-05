/**
 * gate:render — every renderer, on every kind of dilemma the engine can produce.
 *
 *   npm run gate:render        # 60 seeds per generator version (CI)
 *   node scripts/gate-render.ts 400
 *
 * Renders the canon plus N seeds of each generator version, under every choice
 * and every style, and fails on: a throw, NaN/undefined/Infinity leaking into the
 * markup, a missing <title>/<desc>, any external reference (the SVGs must stand
 * alone), or markup that is not well formed (unbalanced tags).
 */

import { CANON, asValid, generate, renderDiorama, RENDER_STYLES, GENERATOR_VERSIONS } from "../src/index.ts";
import type { Dilemma } from "../src/index.ts";

const N = Number(process.argv[2] ?? 60);

const list: Array<[string, Dilemma]> = CANON.map((d) => [`canon-${d.id}`, d]);
for (const v of GENERATOR_VERSIONS) for (let s = 1; s <= N; s++) list.push([`v${v}-${s}`, generate(s, { version: v })]);

/** tag balance: every opened element is closed in order (comments and CDATA stripped first) */
function wellFormed(svg: string): string | null {
  const body = svg.replace(/<!--[\s\S]*?-->/g, "").replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, "").replace(/<\?[\s\S]*?\?>/g, "");
  const stack: string[] = [];
  for (const m of body.matchAll(/<(\/?)([A-Za-z][\w:.-]*)\b[^>]*?(\/?)>/g)) {
    const [, close, name, self] = m;
    if (self) continue;
    if (!close) stack.push(name);
    else if (stack.pop() !== name) return `unexpected </${name}>`;
  }
  return stack.length ? `unclosed <${stack[stack.length - 1]}>` : null;
}

let n = 0;
const bad: string[] = [];
for (const [name, raw] of list) {
  const d = asValid(raw);
  for (const choiceId of [undefined, ...d.choices.map((c) => c.id)]) {
    for (const style of RENDER_STYLES) {
      const at = `${name} ${choiceId ?? "default"} ${style}`;
      let svg: string;
      try {
        svg = renderDiorama(d, { style, choiceId });
      } catch (e) {
        bad.push(`${at}: threw ${(e as Error).message}`);
        continue;
      }
      n++;
      if (/NaN|undefined|Infinity|\[object/.test(svg)) bad.push(`${at}: NaN/undefined in markup`);
      if (!/<title[^>]*>[^<]+<\/title>/.test(svg) || !/<desc[^>]*>[^<]+<\/desc>/.test(svg)) bad.push(`${at}: missing <title>/<desc>`);
      if (/https?:\/\/(?!www\.w3\.org)/.test(svg) || /@import|url\((?!#)/.test(svg)) bad.push(`${at}: external reference`);
      const wf = wellFormed(svg);
      if (wf) bad.push(`${at}: not well formed (${wf})`);
    }
  }
}

console.log(`gate:render — ${list.length} dilemmas, ${n} svgs`);
if (bad.length) {
  console.error(bad.slice(0, 40).join("\n") + (bad.length > 40 ? `\n… and ${bad.length - 40} more` : ""));
  process.exit(1);
}
console.log("ok — no throws, no NaN/undefined, title+desc present, no external refs, well formed");
