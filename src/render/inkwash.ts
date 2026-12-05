/**
 * 水墨: the hanging scroll. Most of the sheet is left empty (留白) and the
 * drawing sits low, as a landscape sits under its sky. The conceit is the
 * engine's: INK WEIGHT IS THE TOLL.
 *
 *   - every group stands in a pool of wash whose area is its expected deaths
 *     under the act (焦墨, dense) — and, fainter, under doing nothing (淡墨);
 *   - the act is one dry-brush stroke, from the hazard to whoever it reaches;
 *   - the inscription is two vertical columns derived from the spec, closed by
 *     a seal whose character names the shape of the act (岔 divert, 推 push…).
 */

import type { Dilemma } from "../types.ts";
import { plan, describe, esc, keyOf, n2, zhLine, SEAL, textBlock, textW, wrap, fit, FONT, cn } from "./shared.ts";
import type { Plan } from "./shared.ts";
import { stage, pathD, GLYPH, PERSON, PATIENT, STAGE_W } from "./stage.ts";
import type { Stage, GroupDraw, Slot } from "./stage.ts";

const PAPER = "#F4EFE4";
const INK = "#161514";
const WASH = "#2A2826";
const PALE = "#8E8980";
const SEAL_RED = "#B03A2E";
const W = 600, H = 800, MX = 40;

function figure(sl: Slot): string {
  if (sl.pose === "lie") {
    return `<g transform="translate(${n2(sl.x)},${n2(sl.y)})"><path d="${PATIENT.bed}" fill="none" stroke="${PALE}" stroke-width="2"/><circle cx="${PATIENT.head.cx}" cy="${PATIENT.head.cy}" r="${PATIENT.head.r + 0.6}"/><path d="${PATIENT.body}"/></g>`;
  }
  return `<g transform="translate(${n2(sl.x)},${n2(sl.y)})"><circle cx="0" cy="${PERSON.head.cy}" r="${PERSON.head.r + 0.6}"/><path d="${PERSON.body}"/></g>`;
}

/** a pool of wash under a group: area ∝ expected deaths */
function pool(gd: GroupDraw, deaths: number, key: string, dense: boolean): string {
  if (deaths <= 0) return "";
  const cx = (gd.left + gd.right) / 2;
  const r = 14 + Math.sqrt(deaths) * 17;
  const rx = Math.max(r, (gd.right - gd.left) / 2 + 16);
  const ry = r * 0.58;
  return `<ellipse cx="${n2(cx)}" cy="${n2(gd.base - 6)}" rx="${n2(rx)}" ry="${n2(ry)}" fill="url(#${key}-${dense ? "pool" : "ghost"})" filter="url(#${key}-bleed)"/>`;
}

function paint(p: Plan, st: Stage, key: string): string {
  const o: string[] = [];

  // the toll, as ink. The faint pool is the road not taken.
  for (const gd of st.groups) {
    const n = gd.g.count;
    o.push(pool(gd, n * gd.g.pWait * (gd.g.pAct > 0 ? 0 : 1), key, false));
    o.push(pool(gd, n * gd.g.pAct, key, true));
  }

  for (const pr of st.props) {
    if (pr.kind === "rack") o.push(`<rect x="${pr.x}" y="${pr.y}" width="${pr.w}" height="${pr.h}" fill="${PALE}" opacity="0.18" filter="url(#${key}-bleed)"/>`);
    if (pr.kind === "wall") o.push(`<rect x="${pr.x}" y="${pr.y}" width="${pr.w}" height="${pr.h}" fill="${WASH}" opacity="0.8" filter="url(#${key}-bleed)"/>`);
    if (pr.kind === "hull") o.push(`<path d="M${pr.x},${pr.y}C${pr.x + pr.w * 0.3},${pr.y + 4} ${pr.x + pr.w * 0.7},${pr.y + 4} ${pr.x + pr.w},${pr.y}L${pr.x + pr.w - 26},${pr.y + pr.h}H${pr.x + 26}Z" fill="${WASH}" opacity="0.55" filter="url(#${key}-bleed)"/>`);
    if (pr.kind === "water") {
      let d = `M${pr.x},${pr.y + 8}`;
      for (let x = pr.x; x < pr.x + pr.w; x += 34) d += ` q8.5,-6 17,0 t17,0`;
      o.push(`<path d="${d}" fill="none" stroke="${PALE}" stroke-width="2.2" filter="url(#${key}-dry)"/>`);
    }
  }

  // the ground: one long dry-brush stroke, and a thinner echo under it
  for (const sf of st.surfaces) {
    const d = pathD(sf.segs);
    const heavy = sf.kind === "track" || sf.kind === "road";
    o.push(`<g filter="url(#${key}-dry)"><path d="${d}" fill="none" stroke="${INK}" stroke-width="${heavy ? 7 : sf.kind === "swerve" ? 3 : 4.5}" stroke-linecap="round" opacity="${sf.kind === "swerve" ? 0.55 : 0.82}"/></g>`);
    if (heavy) o.push(`<path d="${d}" transform="translate(0,7)" fill="none" stroke="${INK}" stroke-width="2" opacity="0.35" filter="url(#${key}-dry)"/>`);
  }
  for (const [x, y] of st.buffers) o.push(`<path d="M${x},${y - 10}V${y + 10}" stroke="${INK}" stroke-width="5" stroke-linecap="round" filter="url(#${key}-bleed)"/>`);

  if (st.deck) {
    const { x0, x1, y, ground } = st.deck;
    o.push(`<g filter="url(#${key}-dry)" opacity="0.75"><path d="M${x0 - 6},${y + 1}C${x0 + 40},${y - 3} ${x1 - 40},${y - 3} ${x1 + 6},${y + 1}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M${x0 + 10},${y}L${x0 + 12},${ground}M${x1 - 10},${y}L${x1 - 12},${ground}" stroke="${INK}" stroke-width="3"/></g>`);
  }

  // the act: one decisive stroke
  if (st.trail) o.push(`<path d="${pathD(st.trail)}" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" opacity="0.9" filter="url(#${key}-dry)"/>`);
  if (st.drop) o.push(`<path d="${pathD(st.drop)}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" opacity="0.7" filter="url(#${key}-dry)"/>`);
  for (const segs of st.supply) o.push(`<path d="${pathD(segs)}" fill="none" stroke="${INK}" stroke-width="1.4" opacity="0.6" filter="url(#${key}-dry)"/>`);
  for (const a of st.alloc) o.push(`<path d="${pathD(a.segs)}" fill="none" stroke="${a.chosen ? INK : PALE}" stroke-width="${a.chosen ? 3 : 1.2}" opacity="${a.chosen ? 0.85 : 0.5}" filter="url(#${key}-dry)"/>`);
  if (st.directive) o.push(`<path d="${pathD(st.directive)}" fill="none" stroke="${PALE}" stroke-width="1.6" filter="url(#${key}-dry)"/>`);
  if (st.lever) {
    const lv = st.lever;
    o.push(`<g transform="translate(${lv.x},${lv.y}) rotate(${lv.aAct})" filter="url(#${key}-bleed)"><path d="M0,0H${lv.len + 4}" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/><circle r="4.5" fill="${INK}"/></g>`);
  }

  // the people: 焦墨, dense ink, whatever their fate. The pool says the fate.
  for (const gd of st.groups) {
    o.push(`<g fill="${INK}" filter="url(#${key}-bleed)">${gd.slots.map(figure).join("")}</g>`);
    if (gd.bracket) {
      const top = Math.min(...gd.slots.map((s) => s.y)) - (gd.slots[0]?.pose === "lie" ? 22 : 38);
      const l = gd.left - 11, r = gd.right + 11, b = gd.base + 7;
      o.push(`<path d="M${n2(l + 7)},${n2(top)}Q${n2(l)},${n2(top)} ${n2(l)},${n2(top + 8)}V${n2(b)}M${n2(r - 7)},${n2(top)}Q${n2(r)},${n2(top)} ${n2(r)},${n2(top + 8)}V${n2(b)}" fill="none" stroke="${SEAL_RED}" stroke-width="2" opacity="0.85" filter="url(#${key}-dry)"/>`);
    }
  }

  if (st.resource) {
    const r = st.resource;
    o.push(`<g transform="translate(${r.x},${r.y}) scale(1.6)" filter="url(#${key}-bleed)"><path d="${GLYPH[r.glyph].body}" fill="${INK}" opacity="0.88"/></g>`);
  }
  if (st.hazard) {
    const h = st.hazard, gl = GLYPH[h.glyph];
    o.push(`<g transform="translate(${h.x},${h.y}) scale(1.2)" filter="url(#${key}-bleed)"><path d="${gl.body}" fill="${INK}"/>${gl.cut ? `<path d="${gl.cut}" fill="${PAPER}" opacity="0.85"/>` : ""}${(gl.wheels ?? []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.8" fill="${INK}"/>`).join("")}</g>`);
  }
  return o.join("\n");
}

/** two vertical columns, right to left, split at the comma; the seal closes the last */
function inscription(p: Plan, key: string): string {
  const cols = zhLine(p).split(/[，,]/).filter(Boolean);
  const size = 30, step = 38, top = 74;
  let s = "", x = W - MX - 18, lastEnd = top;
  for (const col of cols) {
    const chars = [...col];
    chars.forEach((ch, i) => {
      s += `<text x="${x}" y="${top + i * step + size}" text-anchor="middle" font-family="${FONT.cjk}" font-size="${size}" fill="${INK}" filter="url(#${key}-bleed2)">${esc(ch)}</text>`;
    });
    lastEnd = top + chars.length * step;
    x -= 46;
  }
  const sx = x + 46 - 18, sy = lastEnd + 14;
  s += `<g transform="translate(${sx},${sy})" filter="url(#${key}-bleed2)"><rect width="36" height="36" rx="3" fill="${SEAL_RED}"/><text x="18" y="27.5" text-anchor="middle" font-family="${FONT.cjk}" font-size="25" fill="${PAPER}">${esc(SEAL[p.shape])}</text></g>`;
  return s;
}

export function renderInkwash(d: Dilemma, opts: { choiceId?: string } = {}): string {
  const p = plan(d, opts.choiceId);
  const st = stage(p);
  const key = keyOf("ink", d, p.act);

  // the drawing sits low; the sky above it is the point
  const sc = (W - MX * 2 + 24) / STAGE_W;
  const sy = 392;
  const place = `translate(${n2(MX - 12)},${sy}) scale(${n2(sc)})`;

  // the title sets on one line where it can, else two balanced lines; the ledger stays anchored to the foot
  const titleSize = fit(d.title, W - MX * 2, 24, 18, "serif");
  const titleLines = textW(d.title, titleSize, "serif") <= W - MX * 2 ? [d.title] : wrap(d.title, W - MX * 2, 21, "serif", 2);
  const titleY = H - 92 - (titleLines.length - 1) * 26;
  const ledger = p.outcomes.map((o) => `${o.choice.label}: ${o.phrase}.`).join("  ");
  const ledgerLines = wrap(ledger, W - MX * 2, 14, "serif", 2);
  const wm = cn(Math.round(p.edWait));

  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="${key}-t ${key}-d">
<title id="${key}-t">${esc(d.title)}</title>
<desc id="${key}-d">${esc(describe(p, "An ink-wash scroll"))}</desc>
<defs>
<filter id="${key}-bleed" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="0.45"/></filter>
<filter id="${key}-bleed2" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="${key}-dry" x="-5%" y="-30%" width="110%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="0.02 0.55" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -4.2 0 0 0 3.1" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in" result="c"/><feDisplacementMap in="c" in2="n" scale="3.5" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="${key}-fibre" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9 0.25" numOctaves="2" seed="9" result="f"/><feColorMatrix in="f" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.25 1.0"/></filter>
<radialGradient id="${key}-pool" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="${WASH}" stop-opacity="0.78"/><stop offset="55%" stop-color="${WASH}" stop-opacity="0.42"/><stop offset="100%" stop-color="${WASH}" stop-opacity="0"/></radialGradient>
<radialGradient id="${key}-ghost" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="${PALE}" stop-opacity="0.32"/><stop offset="70%" stop-color="${PALE}" stop-opacity="0.12"/><stop offset="100%" stop-color="${PALE}" stop-opacity="0"/></radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="${PAPER}"/>
<text x="${MX - 6}" y="372" font-family="${FONT.cjk}" font-size="250" fill="${INK}" opacity="0.045">${esc(wm)}</text>
${inscription(p, key)}
<g transform="${place}">
${paint(p, st, key)}
</g>
${textBlock(titleLines, { x: MX, y: titleY, size: titleLines.length > 1 ? 21 : titleSize, lh: 26, face: "serif", fill: INK, extra: `letter-spacing="-0.01em"` })}
${textBlock(ledgerLines, { x: MX, y: H - 64, size: 14, lh: 19, face: "serif", fill: "#5E5A53", extra: `font-style="italic"` })}
<rect width="${W}" height="${H}" fill="#6B5E45" opacity="0.07" filter="url(#${key}-fibre)"/>
</svg>`;
}
