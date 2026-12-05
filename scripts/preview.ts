/**
 * The canon, drawn: every canonical dilemma plus a few generated ones, in all
 * four renderer styles.
 *   node scripts/preview.ts   then open out/preview.html
 *
 * The page sits in the white room (shell() and its tokens from _design.ts): one
 * centred column with white on both sides, hairline rules between dilemmas, and
 * the drawings left to carry the page. Per dilemma the two landscape plates
 * (editorial, animated) share a row and the two portrait posters (risograph,
 * ink wash) share the next, so each row's cards are the same height. Below
 * 1024px the plates go one to a row at up to their native 640px, so a tablet
 * never shows them smaller than a phone does.
 *
 * The animated plates loop forever, so each has a Pause button (WCAG 2.2.2),
 * and plates scrolled out of view are paused. Under prefers-reduced-motion the
 * plates show their still end state and the buttons are hidden.
 */

import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import { CANON, asValid, renderDiorama, generate } from "../src/index.ts";
import type { Dilemma, RenderStyle } from "../src/index.ts";
import { shell, SITE } from "./_design.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "out");
mkdirSync(out, { recursive: true });

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** landscape pair first, portrait pair second */
const ROWS: { style: RenderStyle; name: string }[][] = [
  [{ style: "editorial", name: "Editorial" }, { style: "animated", name: "Animated" }],
  [{ style: "risograph", name: "Risograph" }, { style: "inkwash", name: "Ink wash" }],
];

/** the canon, then generated ones: a v1 rail seed and v2 seeds with uncertain fates and a three-way allocation */
const entries: { d: Dilemma; note: string }[] = [
  ...CANON.map((d) => ({ d: asValid(d), note: "canon" })),
  { d: asValid(generate(42)), note: "generated, v1 seed 42" },
  { d: asValid(generate(4, { version: 2 })), note: "generated, v2 seed 4" },
  { d: asValid(generate(19, { version: 2 })), note: "generated, v2 seed 19" },
  { d: asValid(generate(6, { version: 2 })), note: "generated, v2 seed 6" },
];

const sections = entries
  .map(({ d, note }) => {
    const rows = ROWS.map(
      (row) =>
        `<div class="pv-row">${row
          .map(({ style, name }) => {
            const cap = style === "animated"
              ? `<figcaption><span>${name}</span><button class="pv-pause" type="button">Pause</button></figcaption>`
              : `<figcaption>${name}</figcaption>`;
            return `<figure class="pv-cell${style === "animated" ? " pv-anim" : ""}">${cap}${renderDiorama(d, { style })}</figure>`;
          })
          .join("")}</div>`,
    ).join("");
    return `<section class="pv-d" id="${esc(d.id)}">
  <header class="pv-head">
    <h2>${esc(d.title)}</h2>
    <p class="pv-meta">${esc(d.domain ?? d.hazard.kind)} · ${esc(note)}</p>
  </header>
  ${rows}
</section>`;
  })
  .join("\n");

const index = entries.map(({ d }) => `<li><a href="#${esc(d.id)}">${esc(d.title)}</a></li>`).join("");

const PAGE_CSS = `
/* a document in the white room: one centred column, white on both sides */
body{overflow:auto;background:var(--paper-2)}
.pv{width:min(60rem,100% - 2 * var(--side));margin:0 auto;padding:var(--s6) 0 var(--s8)}

.pv-top{margin-bottom:var(--s8)}
.pv-top a{font:600 var(--t-caption)/1 var(--sans);color:var(--ink);text-decoration:none;
  display:inline-block;padding:var(--s2) 0}
@media (hover:hover){.pv-top a:hover{color:var(--ink-2)}}

.pv-lede{margin-bottom:var(--s7);max-width:40rem}
.pv-lede h1{font:400 var(--t-display)/1.06 var(--serif);letter-spacing:var(--tr-display);color:var(--ink)}
.pv-lede p{font:400 var(--t-sub)/1.5 var(--serif);letter-spacing:var(--tr-sub);color:var(--ink-2);margin-top:var(--s4);text-wrap:pretty}

.pv-index{list-style:none;display:flex;flex-wrap:wrap;gap:0 var(--s4);margin-bottom:var(--s8);
  font:400 var(--t-caption)/1.4 var(--sans)}
.pv-index a{color:var(--ink-2);text-decoration:none;display:inline-block;padding:var(--s1) 0}
@media (hover:hover){.pv-index a:hover{color:var(--ink);text-decoration:underline;text-underline-offset:3px}}

.pv-d{padding-top:var(--s7);margin-top:var(--s7);border-top:var(--hair) solid var(--rule);scroll-margin-top:var(--s5)}
.pv-d:first-of-type{border-top:0;margin-top:0;padding-top:0}
.pv-head{display:flex;align-items:baseline;justify-content:space-between;gap:var(--s2) var(--s4);
  flex-wrap:wrap;margin-bottom:var(--s5)}
.pv-head h2{font:400 var(--t-lead)/1.2 var(--serif);letter-spacing:var(--tr-lead);color:var(--ink);text-wrap:balance}
.pv-meta{font:400 var(--t-caption)/1.4 var(--sans);color:var(--ink-2)}

.pv-row{display:grid;grid-template-columns:1fr 1fr;gap:var(--s5)}
.pv-row+.pv-row{margin-top:var(--s5)}
.pv-cell{margin:0;min-width:0}
.pv-cell figcaption{font:500 var(--t-caption)/1 var(--sans);color:var(--ink-2);margin-bottom:var(--s2);
  display:flex;align-items:center;justify-content:space-between;min-height:var(--t-caption)}
.pv-cell svg{width:100%;height:auto;display:block;border-radius:var(--r-xs);
  box-shadow:0 0 0 var(--hair) var(--rule-soft)}

/* the pause control: quiet text, a real hit area, a press */
.pv-pause{font:500 var(--t-caption)/1 var(--sans);color:var(--ink-2);background:none;border:0;cursor:pointer;
  padding:var(--s2) var(--s2);margin:calc(-1 * var(--s2)) calc(-1 * var(--s2));border-radius:var(--r-xs);
  transition:transform var(--d-press) var(--e-press),color var(--d-1) var(--e-out)}
.pv-pause:active{transform:scale(.97)}
.pv-pause:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
@media (hover:hover){.pv-pause:hover{color:var(--ink)}}
@media (prefers-reduced-motion:reduce){.pv-pause{display:none}}

.pv-foot{margin-top:var(--s8);padding-top:var(--s5);border-top:var(--hair) solid var(--rule);
  font:400 var(--t-caption)/1.5 var(--sans);color:var(--ink-2)}
.pv-foot a{color:inherit;text-underline-offset:3px}

/* below 1024px a plate goes one to a row, at up to its native 640px */
@media (max-width:1023px){
  .pv{width:min(40rem,100% - 2 * var(--side))}
  .pv-row{grid-template-columns:minmax(0,1fr)}
}
@media (max-width:700px){.pv{padding-top:var(--s4)}.pv-top{margin-bottom:var(--s6)}}
`;

/* pause a plate on request, and every plate that is out of view */
const SCRIPT = `
const io = new IntersectionObserver((es) => {
  for (const e of es) {
    const s = e.target;
    if (s.dataset.held) continue;
    e.isIntersecting ? s.unpauseAnimations() : s.pauseAnimations();
  }
}, { rootMargin: "200px 0px" });
for (const s of document.querySelectorAll(".pv-anim svg")) io.observe(s);
document.addEventListener("click", (ev) => {
  const b = ev.target.closest(".pv-pause");
  if (!b) return;
  const s = b.closest("figure").querySelector("svg");
  const hold = !s.dataset.held;
  if (hold) { s.dataset.held = "1"; s.pauseAnimations(); } else { delete s.dataset.held; s.unpauseAnimations(); }
  b.textContent = hold ? "Play" : "Pause";
});
`;

const BODY = `<main class="pv">
  <nav class="pv-top"><a href="${SITE.chapters[0].href}">${SITE.name}</a></nav>
  <div class="pv-lede">
    <h1>The canon, drawn</h1>
    <p>Every canon dilemma and four generated ones, in all four renderer styles. Each drawing is computed from the dilemma’s spec; none was drawn by hand.</p>
  </div>
  <ol class="pv-index" aria-label="Dilemmas on this page">${index}</ol>
  ${sections}
  <footer class="pv-foot">${entries.length} dilemmas, four styles. <a href="${SITE.repo}">${SITE.source.label}</a></footer>
</main>`;

const html = shell({
  title: "Switchyard · the canon, drawn",
  description: "Every Switchyard dilemma in the four renderer styles.",
  css: PAGE_CSS,
  body: BODY,
  scripts: [SCRIPT],
  path: SITE.canon.href,
});

const path = join(out, "preview.html");
writeFileSync(path, html);
console.log(`wrote ${path} (${entries.length} dilemmas × ${ROWS.flat().length} styles)`);
