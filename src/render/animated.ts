/**
 * Animated: the editorial drawing, given time. A SMIL loop, so it plays inside
 * an <img> and on GitHub with no script:
 *
 *   the lever is thrown (or the body is dropped, or the supply lines run),
 *   the hazard travels the path the act chose and its trail draws behind it,
 *   the struck group empties and the strike draws through their baseline,
 *   the tally counts the dead, it holds, and it resets.
 *
 * Every beat comes from the spec: the shape picks the gesture, the counts set
 * the tally, an uncertain fate lands as a dashed strike with its probability.
 *
 * Reduced motion: SMIL cannot be paused by CSS, so the drawing ships twice. The
 * moving layer is the default; under prefers-reduced-motion the still end state
 * (the editorial plate) is shown instead.
 */

import type { Dilemma } from "../types.ts";
import { plan, describe, esc, keyOf, n2, textBlock, fmtE, FONT } from "./shared.ts";
import { stage, pathD, STAGE_W } from "./stage.ts";
import { PALETTE as K, paintStage, header, ledger, defs, ED_W, ED_H, LEDGER_Y } from "./editorial.ts";
import type { PaintHooks } from "./editorial.ts";

const DUR = "7s";
const MX = 32;

/* the score, as fractions of one loop */
const T = {
  fadeIn: 0.03,
  lever: [0.1, 0.16],
  drop: [0.12, 0.3],
  go: 0.16,        // the hazard starts (after the lever / the drop)
  land: 0.52,      // it arrives: the act lands
  strike: 0.58,
  hold: 0.9,
  out: 0.95,
  reset: 0.96,
};

const kt = (...xs: number[]) => xs.map((x) => n2(x)).join(";");
/** commit: accelerates and does NOT decelerate into the strike (the white room's --e-commit) */
const COMMIT = ".5 0 .9 1";
/** press: a quick throw that settles (the white room's --e-press) */
const PRESS = ".23 1 .32 1";
const LIN = "0 0 1 1";

function anim(attr: string, values: string, times: string, extra = ""): string {
  return `<animate attributeName="${attr}" values="${values}" keyTimes="${times}" dur="${DUR}" repeatCount="indefinite"${extra}/>`;
}

export function renderAnimated(d: Dilemma, opts: { choiceId?: string } = {}): string {
  const p = plan(d, opts.choiceId);
  const st = stage(p);
  const key = keyOf("an", d, p.act);

  const go = st.shape === "interpose" ? T.drop[1] : st.lever ? T.lever[1] : T.go;
  // an act drawn as lines (supply, allocation) lands as soon as its last line does: no dead air
  const lines = st.supply.length + st.alloc.length;
  const lastLine = 0.12 + Math.min(Math.max(lines - 1, 0), 9) * 0.018 + 0.22;
  const land = !st.motion && lines > 0 ? Math.min(T.land, lastLine + 0.04) : T.land;
  const strike = land + 0.06;

  const hooks: PaintHooks = {
    showDeath: false,
    dead: () =>
      anim("fill", `${K.ink};${K.paper};${K.ink}`, kt(0, land, T.reset), ` calcMode="discrete"`) +
      anim("stroke", `none;${K.ink4};none`, kt(0, land, T.reset), ` calcMode="discrete"`),
    strike: (x1, x2, y, dashed) =>
      dashed
        ? `<path d="M${n2(x1)},${n2(y)}H${n2(x2)}" stroke="${K.signalInk}" stroke-width="2" stroke-linecap="round" stroke-dasharray="5 3.5" opacity="0">${anim("opacity", "0;0;1;1;0;0", kt(0, land, strike, T.out, T.reset, 1))}</path>`
        : `<path d="M${n2(x1)},${n2(y)}H${n2(x2)}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" stroke="${K.signalInk}" stroke-width="2" stroke-linecap="round">${anim("stroke-dashoffset", "1;1;0;0;1;1", kt(0, land, strike, T.out, T.reset, 1))}</path>`,
    count: (m) => m.replace("</text>", `${anim("fill", `${K.ink2};${K.signalInk};${K.ink2}`, kt(0, land, T.reset), ` calcMode="discrete"`)}</text>`),
    reveal: (m) => `<g opacity="0">${m}${anim("opacity", "0;0;1;1;0;0", kt(0, land, strike, T.out, T.reset, 1))}</g>`,
    trail: (dd) =>
      `<path d="${dd}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" fill="none" stroke="${K.signal}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">` +
      anim("stroke-dashoffset", "1;1;0;0;1;1", kt(0, go, land, T.out, T.reset, 1), ` calcMode="spline" keySplines="${LIN};${COMMIT};${LIN};${LIN};${LIN}"`) +
      `</path>`,
    hazard: (gm, s) => {
      const h = s.hazard!;
      if (!s.motion) return `<g transform="translate(${h.x},${h.y})">${gm}</g>`;
      // the glyph is drawn at the origin and carried along the path, level: it is side-on on a
      // track seen from above, so turning it with the curve would read as a derailment
      return `<g>${gm}<animateMotion path="${pathD(s.motion)}" keyPoints="0;0;1;1;0;0" keyTimes="${kt(0, go, land, T.out, T.reset, 1)}" calcMode="spline" keySplines="${LIN};${COMMIT};${LIN};${LIN};${LIN}" dur="${DUR}" repeatCount="indefinite"/></g>`;
    },
    lever: (arm, s) => {
      const lv = s.lever!;
      return `<g transform="rotate(${lv.aWait})">${arm}<animateTransform attributeName="transform" type="rotate" values="${lv.aWait};${lv.aWait};${lv.aAct};${lv.aAct};${lv.aWait};${lv.aWait}" keyTimes="${kt(0, T.lever[0], T.lever[1], T.out, T.reset, 1)}" calcMode="spline" keySplines="${LIN};${PRESS};${LIN};${LIN};${LIN}" dur="${DUR}" repeatCount="indefinite"/></g>`;
    },
    act: (dd, kind, i) => {
      if (kind === "directive") {
        return `<path d="${dd}" fill="none" stroke="${K.ink3}" stroke-width="1.25" stroke-dasharray="2 3" stroke-linecap="round"/>`;
      }
      if (kind === "drop") {
        return `<path d="${dd}" fill="none" stroke="${K.signal}" stroke-width="1.5" stroke-dasharray="3 4" stroke-linecap="round" opacity="0">${anim("opacity", "0;0;1;1;0;0", kt(0, T.drop[0], T.drop[0] + 0.02, T.out, T.reset, 1))}</path>`;
      }
      // supply and allocation lines run from the source, staggered by a beat each
      const a = 0.12 + Math.min(i, 9) * 0.018, b = Math.min(land - 0.02, a + 0.22);
      const w = kind === "alloc" ? 2.25 : 1.25;
      return `<path d="${dd}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" fill="none" stroke="${K.signal}" stroke-width="${w}" stroke-linecap="round">` +
        anim("stroke-dashoffset", "1;1;0;0;1;1", kt(0, a, b, T.out, T.reset, 1), ` calcMode="spline" keySplines="${LIN};.22 .61 .36 1;${LIN};${LIN};${LIN}"`) +
        `</path>`;
    },
    carry: (m, gd) => {
      // interpose: the body is carried off the deck into the path
      if (st.shape !== "interpose" || gd.role !== "side" || !st.landing || !st.deck) return m;
      const dx = st.landing[0] - (gd.left + gd.right) / 2, dy = st.deck.ground - st.deck.y;
      const path = `M0,0 C${n2(dx * 0.45)},-28 ${n2(dx)},${n2(dy * 0.2)} ${n2(dx)},${n2(dy)}`;
      return `<g>${m}<animateMotion path="${path}" keyPoints="0;0;1;1;0;0" keyTimes="${kt(0, T.drop[0], T.drop[1], T.out, T.reset, 1)}" calcMode="spline" keySplines="${LIN};.5 0 .9 1;${LIN};${LIN};${LIN}" dur="${DUR}" repeatCount="indefinite"/></g>`;
    },
  };

  const head = header(p, ED_W, 96);
  const top = Math.max(78, head.bottom + 6);
  const scale = Math.min((ED_W - MX * 2) / STAGE_W, (LEDGER_Y - 4 - top) / 250);
  const place = `translate(${n2(MX + (ED_W - MX * 2 - STAGE_W * scale) / 2)},${n2(top)}) scale(${n2(scale)})`;

  return `<svg viewBox="0 0 ${ED_W} ${ED_H}" width="${ED_W}" height="${ED_H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="${key}-t ${key}-d">
<title id="${key}-t">${esc(d.title)}</title>
<desc id="${key}-d">${esc(describe(p, "An animated drawing"))}</desc>
<style>#${key} .still{display:none}@media (prefers-reduced-motion:reduce){#${key} .moving{display:none}#${key} .still{display:inline}}</style>
${defs(key)}
<g id="${key}">
<rect width="${ED_W}" height="${ED_H}" fill="${K.paper}"/>
${head.svg}
<g class="moving">
<g>${anim("opacity", "0;1;1;0;0", kt(0, T.fadeIn, T.hold, T.out, 1))}
<g transform="${place}">
${paintStage(p, st, key, hooks)}
</g>
${tally(p, land)}
</g>
</g>
<g class="still" display="none">
<g transform="${place}">
${paintStage(p, st, key)}
</g>
${tallyStill(p)}
</g>
${ledger(p, LEDGER_Y)}
</g>
</svg>`;
}

/** the word under the tally numeral agrees with it, and with the ledger: "1 death", "0.8 expected deaths" */
const tallyWord = (v: string, expected: boolean): string => `${expected && v !== "0" ? "expected " : ""}${v === "1" ? "death" : "deaths"}`;
/** the depicted act's toll is an expectation when any of its fates is uncertain (the ledger says so too) */
const isExpected = (p: ReturnType<typeof plan>): boolean => !!p.outcomes.find((o) => o.choice.id === p.act.id)?.phrase.includes("expected");

/** the tally: counts the dead one by one at the moment the act lands; the word agrees with each numeral */
function tally(p: ReturnType<typeof plan>, land: number): string {
  const x = ED_W - MX, y = 44;
  const total = p.edAct, expected = isExpected(p);
  // whole, certain deaths are counted one by one; an expectation arrives as one number
  const integer = !expected && Number.isInteger(total) && total <= 12;
  const steps = integer ? Array.from({ length: total + 1 }, (_, i) => String(i)) : ["0", fmtE(total)];
  const tick = 0.018, n = steps.length;
  return steps.map((v, i) => {
    // each step is visible in [from, to); the first comes back after the reset
    const from = i === 0 ? 0 : land + (i - 1) * tick;
    const to = i === n - 1 ? T.reset : land + i * tick;
    const a = i === 0
      ? n === 1 ? "" : anim("opacity", "1;0;1", kt(0, to, T.reset), ` calcMode="discrete"`)
      : anim("opacity", "0;1;0", kt(0, from, to), ` calcMode="discrete"`);
    return `<g opacity="${i === 0 ? 1 : 0}">${a}` +
      `<text x="${x}" y="${y}" text-anchor="end" font-family="${FONT.serif}" font-size="26" fill="${i === 0 ? K.ink3 : K.signalInk}" font-variant-numeric="tabular-nums">${esc(v)}</text>` +
      textBlock([tallyWord(v, expected)], { x, y: y + 16, size: 11, face: "sans", fill: K.ink2, anchor: "end" }) +
      `</g>`;
  }).join("");
}

function tallyStill(p: ReturnType<typeof plan>): string {
  const x = ED_W - MX, y = 44, v = fmtE(p.edAct);
  return textBlock([v], { x, y, size: 26, face: "serif", fill: K.signalInk, anchor: "end", extra: `font-variant-numeric="tabular-nums"` }) +
    textBlock([tallyWord(v, isExpected(p))], { x, y: y + 16, size: 11, face: "sans", fill: K.ink2, anchor: "end" });
}
