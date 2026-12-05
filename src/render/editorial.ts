/**
 * Editorial: the dilemma as a technical drawing. The default style, and the one
 * the white room (scripts/_design.ts) shares its vocabulary with:
 *
 *   - hairline track, the person glyph, and one coloured body (the hazard) whose
 *     path under the act is drawn in the signal colour;
 *   - THE BRACKET: a means-victim is drawn inside a drafting bracket, "this body
 *     is a component of the mechanism";
 *   - THE STRIKE: death is drawn, never faded. The glyph's fill drops out, an
 *     outline stays exactly where they stood, and one line strikes the group's
 *     baseline. An uncertain death is a dashed strike with its probability;
 *   - a ledger under the drawing: every choice, and what it costs.
 */

import type { Dilemma } from "../types.ts";
import { plan, sentence, describe, esc, keyOf, n2, wrap, fit, clip, textBlock, textW, pct, drawnDead } from "./shared.ts";
import type { Plan } from "./shared.ts";
import { stage, pathD, walk, GLYPH, PERSON, PATIENT, STAGE_W } from "./stage.ts";
import type { Stage, GroupDraw, Slot, Seg, Glyph } from "./stage.ts";
export type { Stage, GroupDraw };

/** The white room's palette. scripts/_design.ts carries the same values as `C`. */
export const PALETTE = {
  ink: "#1D1D1F",
  ink2: "#6E6E73",
  ink3: "#86868B",
  ink4: "#AEAEB2",
  paper: "#FFFFFF",
  rule: "#D2D2D7",
  ruleSoft: "#E8E8ED",
  signal: "#D85A30",
  signalInk: "#993C1D",
} as const;
const K = PALETTE;

export interface RenderOptions {
  choiceId?: string;
  style?: string;
}

export const ED_W = 640;
export const ED_H = 400;
const MX = 32;
const STAGE_Y = 78;
export const LEDGER_Y = 330;
const S = (ED_W - MX * 2) / STAGE_W; // stage scale

/* ------------------------------------------------------------ the pen */

export interface PaintHooks {
  /** extra markup inside a dying group's <g> (e.g. SMIL that empties it at impact) */
  dead?: (gd: GroupDraw) => string;
  /** wraps a group's figures (e.g. to carry the body off the bridge) */
  carry?: (markup: string, gd: GroupDraw) => string;
  /** wraps a struck group's count numeral */
  count?: (markup: string) => string;
  /** wraps text that should only appear once the act lands */
  reveal?: (markup: string) => string;
  /** wraps a struck group's strike line */
  strike?: (x1: number, x2: number, y: number, dashed: boolean, gd: GroupDraw) => string;
  /** the hazard glyph, already translated to its start */
  hazard?: (glyphMarkup: string, st: Stage) => string;
  /** the signal trail */
  trail?: (d: string, st: Stage) => string;
  /** lines that carry the act (supply / allocation / drop) */
  act?: (d: string, kind: "supply" | "alloc" | "drop" | "directive", i: number) => string;
  /** lever: rotation group */
  lever?: (markup: string, st: Stage) => string;
  /** when false, figures are drawn alive even if the act kills them (start state) */
  showDeath?: boolean;
}

export function glyphMarkup(g: Glyph, fill: string, cutFill: string, wheel: string): string {
  const gl = GLYPH[g];
  let s = `<path d="${gl.body}" fill="${fill}" fill-rule="evenodd"/>`;
  if (gl.cut) s += `<path d="${gl.cut}" fill="${cutFill}"/>`;
  if (gl.wheels) for (const [x, y] of gl.wheels) s += `<circle cx="${x}" cy="${y}" r="3.4" fill="${wheel}"/>`;
  return s;
}

/** one figure; fill and stroke are inherited from its group, so a group can die at once */
function figure(sl: Slot): string {
  if (sl.pose === "lie") {
    return `<g transform="translate(${n2(sl.x)},${n2(sl.y)})"><path d="${PATIENT.bed}" fill="none" stroke="${K.ink4}" stroke-width="1.25"/>` +
      `<circle cx="${PATIENT.head.cx}" cy="${PATIENT.head.cy}" r="${PATIENT.head.r}"/><path d="${PATIENT.body}"/></g>`;
  }
  return `<g transform="translate(${n2(sl.x)},${n2(sl.y)})"><circle cx="0" cy="${PERSON.head.cy}" r="${PERSON.head.r}"/><path d="${PERSON.body}"/></g>`;
}

export const ALIVE = `fill="${K.ink}" stroke="none" stroke-width="1"`;
export const DEAD = `fill="${K.paper}" stroke="${K.ink4}" stroke-width="1"`;

function ties(segs: Seg[], color: string): string {
  return walk(segs, 9)
    .map((p) => {
      const nx = -p.ty * 4.5, ny = p.tx * 4.5;
      return `M${n2(p.x - nx)},${n2(p.y - ny)}L${n2(p.x + nx)},${n2(p.y + ny)}`;
    })
    .join("")
    .replace(/^/, `<path stroke="${color}" stroke-width="1" fill="none" d="`)
    .concat(`"/>`);
}

function surface(st: Stage, sf: Stage["surfaces"][number]): string {
  const d = pathD(sf.segs);
  switch (sf.kind) {
    case "track":
      return ties(sf.segs, K.rule) + `<path d="${d}" fill="none" stroke="${K.ink3}" stroke-width="1.5" stroke-linecap="round"/>`;
    case "road": {
      // straight carriageway: two kerbs and a dashed centre line
      const [a, b] = [sf.segs[0].a, sf.segs[sf.segs.length - 1].d];
      if (st.shape === "interpose" || st.shape === "still") {
        return `<path d="${d}" stroke="${K.ink3}" stroke-width="1.5" fill="none"/>` +
          `<path d="M${a[0]},${a[1] + 5}H${b[0]}" stroke="${K.rule}" stroke-width="1.5" stroke-dasharray="10 9" fill="none"/>`;
      }
      return `<path d="M${a[0]},${a[1] - 12}H${b[0]}M${a[0]},${a[1] + 12}H${b[0]}" stroke="${K.ink3}" stroke-width="1.25" fill="none"/>` +
        `<path d="${d}" stroke="${K.rule}" stroke-width="1.5" stroke-dasharray="10 9" fill="none"/>`;
    }
    case "swerve":
      return `<path d="${d}" stroke="${K.ink3}" stroke-width="1.25" stroke-dasharray="2 4" stroke-linecap="round" fill="none"/>`;
    case "route":
      return `<path d="${d}" stroke="${K.ink4}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
    default:
      return `<path d="${d}" stroke="${K.rule}" stroke-width="1" fill="none"/>`;
  }
}

function prop(pr: Stage["props"][number], key: string): string {
  switch (pr.kind) {
    case "wall":
      return `<rect x="${pr.x}" y="${pr.y}" width="${pr.w}" height="${pr.h}" fill="url(#${key}-hatch)" stroke="${K.ink3}" stroke-width="1.25"/>`;
    case "rack": {
      let s = `<rect x="${pr.x}" y="${pr.y}" width="${pr.w}" height="${pr.h}" rx="2" fill="none" stroke="${K.ruleSoft}" stroke-width="1"/>`;
      for (let y = pr.y + 10; y < pr.y + pr.h - 4; y += 9) s += `<path d="M${pr.x + 6},${y}H${pr.x + pr.w - 6}" stroke="${K.ruleSoft}" stroke-width="1"/>`;
      return s;
    }
    case "hull":
      return `<path d="M${pr.x},${pr.y}H${pr.x + pr.w}L${pr.x + pr.w - 22},${pr.y + pr.h}H${pr.x + 22}Z" fill="none" stroke="${K.ink3}" stroke-width="1.25" stroke-linejoin="round"/>`;
    case "water": {
      let d = `M${pr.x},${pr.y}`;
      for (let x = pr.x; x < pr.x + pr.w; x += 16) d += ` q4,-${pr.h / 2} 8,0 t8,0`;
      return `<path d="${d}" fill="none" stroke="${K.ink4}" stroke-width="1"/>`;
    }
    case "cross":
      return `<path d="M${pr.x},${pr.y - pr.h / 2}V${pr.y + pr.h / 2}M${pr.x - pr.w / 2},${pr.y}H${pr.x + pr.w / 2}" stroke="${K.ink4}" stroke-width="3"/>`;
  }
}

/** paint the stage (in stage units) with the editorial pen */
export function paintStage(p: Plan, st: Stage, key: string, hooks: PaintHooks = {}): string {
  const out: string[] = [];
  const showDeath = hooks.showDeath ?? true;

  for (const pr of st.props) if (pr.kind === "rack" || pr.kind === "cross") out.push(prop(pr, key));
  for (const sf of st.surfaces) out.push(surface(st, sf));
  for (const pr of st.props) if (pr.kind !== "rack" && pr.kind !== "cross") out.push(prop(pr, key));
  for (const [x, y] of st.buffers) out.push(`<path d="M${x},${y - 7}V${y + 7}" stroke="${K.ink3}" stroke-width="2.5" stroke-linecap="round"/>`);
  for (const a of st.arrows) out.push(`<path transform="translate(${n2(a.x)},${n2(a.y)}) rotate(${n2(a.angle)})" d="M-4,-4L1,0L-4,4" fill="none" stroke="${K.ink3}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`);

  if (st.deck) {
    const { x0, x1, y, ground } = st.deck;
    let posts = "";
    for (let x = x0 + 12; x < x1 - 6; x += 16) posts += `M${x},${y}V${y - 16}`;
    out.push(`<path d="M${x0 + 8},${y}V${ground}M${x1 - 8},${y}V${ground}" stroke="${K.ink4}" stroke-width="1.25"/>` +
      `<path d="M${x0},${y - 16}H${x1}${posts}" stroke="${K.rule}" stroke-width="1" fill="none"/>` +
      `<path d="M${x0},${y}H${x1}" stroke="${K.ink3}" stroke-width="2.25" stroke-linecap="round"/>`);
  }

  // what the act does, in the signal colour
  const actLine = (d: string, kind: "supply" | "alloc" | "drop" | "directive", i: number, attrs: string) =>
    hooks.act ? hooks.act(d, kind, i) : `<path d="${d}" ${attrs}/>`;
  st.supply.forEach((segs, i) => out.push(actLine(pathD(segs), "supply", i, `fill="none" stroke="${K.signal}" stroke-width="1.25" stroke-linecap="round"`)));
  st.alloc.forEach((a, i) =>
    out.push(a.chosen
      ? actLine(pathD(a.segs), "alloc", i, `fill="none" stroke="${K.signal}" stroke-width="2.25" stroke-linecap="round"`)
      : `<path d="${pathD(a.segs)}" fill="none" stroke="${K.ink4}" stroke-width="1" stroke-dasharray="2 4" stroke-linecap="round"/>`),
  );
  if (st.directive) out.push(actLine(pathD(st.directive), "directive", 0, `fill="none" stroke="${K.ink3}" stroke-width="1.25" stroke-dasharray="2 3" stroke-linecap="round"`));
  if (st.drop) {
    out.push(actLine(pathD(st.drop), "drop", 0, `fill="none" stroke="${K.signal}" stroke-width="1.5" stroke-dasharray="3 4" stroke-linecap="round"`));
    if (st.landing) out.push(`<path d="M${st.landing[0]},${st.landing[1] - 6}V${st.landing[1] + 6}" stroke="${K.signal}" stroke-width="2" stroke-linecap="round"/>`);
  }
  if (st.trail) {
    const d = pathD(st.trail);
    out.push(hooks.trail ? hooks.trail(d, st) : `<path d="${d}" fill="none" stroke="${K.signal}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`);
  }

  if (st.lever) {
    const lv = st.lever;
    const arm = `<path d="M0,0H${lv.len}" stroke="${K.ink}" stroke-width="1.75" stroke-linecap="round"/>`;
    out.push(`<g transform="translate(${lv.x},${lv.y})">` +
      (hooks.lever ? hooks.lever(arm, st) : `<g transform="rotate(${lv.aAct})">${arm}</g>`) +
      `<circle r="3" fill="${K.paper}" stroke="${K.ink3}" stroke-width="1.5"/></g>`);
  }

  // the people
  for (const gd of st.groups) out.push(paintGroup(gd, showDeath, hooks));

  if (st.resource) {
    const r = st.resource;
    const gl = r.glyph === "vial"
      ? `<path d="${GLYPH.vial.body}" fill="${K.paper}" stroke="${K.ink3}" stroke-width="1.25"/><path d="${GLYPH.vial.cut}" fill="${K.signal}"/>`
      : glyphMarkup(r.glyph, K.signal, K.paper, K.ink);
    out.push(`<g transform="translate(${r.x},${r.y}) scale(1.5)">${gl}</g>`);
  }
  if (st.hazard) {
    const h = st.hazard;
    const gm = glyphMarkup(h.glyph, K.signal, K.paper, K.ink);
    out.push(hooks.hazard ? hooks.hazard(gm, st) : `<g transform="translate(${h.x},${h.y})">${gm}</g>`);
  }
  return out.join("\n");
}

function paintGroup(gd: GroupDraw, showDeath: boolean, hooks: PaintHooks): string {
  const p = gd.g.pAct;
  const dead = showDeath && drawnDead(p);
  let body = gd.slots.map(figure).join("");
  // the bracket: drafting notation for "a component of the mechanism"
  if (gd.bracket) {
    const top = Math.min(...gd.slots.map((sl) => sl.y)) - (gd.slots[0]?.pose === "lie" ? 21 : 36);
    const l = gd.left - 8, r = gd.right + 8, b = gd.base + 5, a = 6;
    body += `<path d="M${n2(l + a)},${n2(top)}H${n2(l)}V${n2(b)}H${n2(l + a)}M${n2(r - a)},${n2(top)}H${n2(r)}V${n2(b)}H${n2(r - a)}" fill="none" stroke="${K.ink3}" stroke-width="1"/>`;
  }
  let s = `<g ${dead ? DEAD : ALIVE}>${hooks.dead && drawnDead(p) ? hooks.dead(gd) : ""}${body}</g>`;
  if (gd.overflow > 0) s += textBlock([`+${gd.overflow}`], { x: gd.right + 6, y: gd.base - 6, size: 12, face: "sans", fill: K.ink2 });

  // the strike, and an uncertain death says how uncertain
  if (p > 0) {
    const x1 = gd.left - 5, x2 = gd.right + 5, y = gd.base + 3;
    const dashed = p < 1;
    if (hooks.strike) s += hooks.strike(x1, x2, y, dashed, gd);
    else if (showDeath) s += `<path d="M${n2(x1)},${n2(y)}H${n2(x2)}" stroke="${K.signalInk}" stroke-width="2" stroke-linecap="round"${dashed ? ` stroke-dasharray="5 3.5"` : ""}/>`;
    if (dashed) {
      const t = textBlock([pct(p)], { x: x2 + 5, y: y + 4, size: 12, face: "sans", fill: K.signalInk, weight: 500 });
      if (hooks.reveal) s += hooks.reveal(t);
      else if (showDeath) s += t;
    }
  }
  if (hooks.carry) s = hooks.carry(s, gd);

  // the count, and the label
  const struck = showDeath && drawnDead(p);
  const count = textBlock([String(gd.g.count)], { x: gd.count.x, y: gd.count.y, size: 17, face: "sans", weight: 500, fill: struck ? K.signalInk : K.ink2, anchor: gd.count.anchor, extra: `font-variant-numeric="tabular-nums"` });
  s += hooks.count && drawnDead(p) ? hooks.count(count) : count;
  // labels are 12 stage units, about 11.5px on the 640 plate once the stage is scaled to fit
  const LS = 12, LH = 14.5;
  const lines = wrap(gd.g.label, gd.label.w, LS, "sans", 2);
  s += textBlock(lines, { x: gd.label.x, y: gd.label.y, size: LS, lh: LH, face: "sans", fill: K.ink2, anchor: "middle" });
  let y = gd.label.y + lines.length * LH;
  if (gd.g.traits.length) {
    s += textBlock([clip(gd.g.traits.join(", "), gd.label.w, LS, "sans")], { x: gd.label.x, y, size: LS, face: "sans", fill: K.ink2, anchor: "middle", extra: `font-style="italic"` });
    y += LH;
  }
  if (gd.bracket) s += textBlock(["used as a means"], { x: gd.label.x, y, size: LS, face: "sans", fill: K.signalInk, anchor: "middle", weight: 500 });
  return s;
}

/* --------------------------------------------------------- the sheet */

export function header(p: Plan, w = ED_W, reserve = 0): { svg: string; bottom: number } {
  const maxW = w - MX * 2 - reserve;
  let size = fit(p.d.title, maxW, 22, 17, "serif");
  let lines = [p.d.title];
  if (textW(p.d.title, size, "serif") > maxW) {
    size = 18;
    lines = wrap(p.d.title, maxW, size, "serif", 2);
  }
  let svg = textBlock(lines, { x: MX, y: 40, size, lh: size * 1.2, face: "serif", fill: K.ink, extra: `letter-spacing="-0.01em"` });
  const y = 40 + (lines.length - 1) * size * 1.2 + 21;
  svg += textBlock([clip(sentence(p), maxW, 12.5, "sans")], { x: MX, y, size: 12.5, face: "sans", fill: K.ink2 });
  return { svg, bottom: y };
}

/** the ledger: every choice, and what it costs. The depicted one carries the dot. */
export function ledger(p: Plan, y: number, w = ED_W): string {
  const shown = p.outcomes.length <= 3 ? p.outcomes : [...p.outcomes.filter((o) => o.isOmission || o.isAct)].slice(0, 2);
  const more = p.outcomes.length - shown.length;
  const cols = shown.length + (more ? 1 : 0);
  const cw = (w - MX * 2) / cols;
  let s = `<path d="M${MX},${y}H${w - MX}" stroke="${K.rule}" stroke-width="1"/>`;
  shown.forEach((o, i) => {
    const x = MX + i * cw;
    const dot = o.isAct
      ? `<circle cx="${n2(x + 4)}" cy="${y + 19}" r="4" fill="${K.signal}"/>`
      : `<circle cx="${n2(x + 4)}" cy="${y + 19}" r="3.5" fill="none" stroke="${K.ink4}" stroke-width="1"/>`;
    const lab = wrap(o.choice.label, cw - 26, 11.5, "sans", 2);
    s += dot + textBlock(lab, { x: x + 15, y: y + 23, size: 11.5, lh: 14, face: "sans", fill: K.ink2 });
    s += textBlock([o.phrase], { x: x + 15, y: y + 23 + lab.length * 14 + 6, size: 16, face: "serif", fill: o.isAct ? K.signalInk : K.ink });
  });
  if (more) s += textBlock([`and ${more} more ${more === 1 ? "choice" : "choices"}`], { x: MX + shown.length * cw + 15, y: y + 23, size: 11.5, face: "sans", fill: K.ink2 });
  return s;
}

export function defs(key: string): string {
  return `<defs><pattern id="${key}-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0,0V5" stroke="${K.ink4}" stroke-width="1"/></pattern></defs>`;
}

export function renderEditorial(d: Dilemma, opts: RenderOptions = {}): string {
  const p = plan(d, opts.choiceId);
  const st = stage(p);
  const key = keyOf("ed", d, p.act);
  const head = header(p);
  const top = Math.max(STAGE_Y, head.bottom + 6);
  const scale = Math.min(S, (LEDGER_Y - 4 - top) / 250);
  return `<svg viewBox="0 0 ${ED_W} ${ED_H}" width="${ED_W}" height="${ED_H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="${key}-t ${key}-d">
<title id="${key}-t">${esc(d.title)}</title>
<desc id="${key}-d">${esc(describe(p, "An editorial drawing"))}</desc>
${defs(key)}
<rect width="${ED_W}" height="${ED_H}" fill="${K.paper}"/>
${head.svg}
<g transform="translate(${n2(MX + (ED_W - MX * 2 - STAGE_W * scale) / 2)},${n2(top)}) scale(${n2(scale)})">
${paintStage(p, st, key)}
</g>
${ledger(p, LEDGER_Y)}
</svg>`;
}

