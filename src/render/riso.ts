/**
 * Risograph: the poster. A riso print is two drums of ink laid one after the
 * other on uncoated paper, so this pen draws the same stage as two separations:
 *
 *   BLUE drum   the world: track, deck, racks, the people, the title, the small print.
 *   PINK drum   the act: the hazard, its path, the strike, the bracket, the stamp,
 *               and two numerals, the deaths if nobody acts and the deaths if you do.
 *
 * The pink drum is printed with multiply and a small misregistration, so where
 * the act crosses the world the inks overprint to violet. Tints are halftone
 * screens, never opacity, and the screen means something: a struck figure is
 * screened at a dot coverage equal to its probability of dying.
 */

import type { Dilemma } from "../types.ts";
import { plan, describe, esc, keyOf, n2, fit, wrap, clip, textW, textBlock, fmtE, drawnDead } from "./shared.ts";
import type { Plan } from "./shared.ts";
import { stage, pathD, walk, GLYPH, PERSON, PATIENT, STAGE_W, STAGE_H } from "./stage.ts";
import type { Stage, GroupDraw, Slot } from "./stage.ts";

const PAPER = "#F3EFE6";
const BLUE = "#0078BF";  // Riso "Blue"
const PINK = "#FF48B0";  // Riso "Fluorescent Pink"
const W = 600, H = 800, MX = 36;

const DISPLAY = "'Helvetica Neue', Helvetica, Arial, sans-serif";

/* ---------------------------------------------------------- the thesis */

function thesis(p: Plan): string {
  if (p.isMeans) return "A PERSON IS NOT A TOOL";
  if (p.shape === "allocate") return "NOT ENOUGH FOR EVERYONE";
  if (p.shape === "still") return "NOTHING YOU CAN DO";
  return "FORESEEN, NOT INTENDED";
}

/* -------------------------------------------------------- separations */

function figure(sl: Slot): string {
  if (sl.pose === "lie") {
    return `<g transform="translate(${n2(sl.x)},${n2(sl.y)})"><path d="${PATIENT.bed}" fill="none" stroke="${BLUE}" stroke-width="2"/><circle cx="${PATIENT.head.cx}" cy="${PATIENT.head.cy}" r="${PATIENT.head.r}"/><path d="${PATIENT.body}"/></g>`;
  }
  return `<g transform="translate(${n2(sl.x)},${n2(sl.y)})"><circle cx="0" cy="${PERSON.head.cy}" r="${PERSON.head.r}"/><path d="${PERSON.body}"/></g>`;
}

/** the blue drum: everything that is simply there */
function blueStage(st: Stage, key: string): string {
  const o: string[] = [];
  for (const pr of st.props) {
    if (pr.kind === "rack") o.push(`<rect x="${pr.x}" y="${pr.y}" width="${pr.w}" height="${pr.h}" fill="url(#${key}-hb)"/>`);
    if (pr.kind === "wall") o.push(`<rect x="${pr.x}" y="${pr.y}" width="${pr.w}" height="${pr.h}" fill="${BLUE}"/>`);
    if (pr.kind === "hull") o.push(`<path d="M${pr.x},${pr.y}H${pr.x + pr.w}L${pr.x + pr.w - 22},${pr.y + pr.h}H${pr.x + 22}Z" fill="url(#${key}-hb)" stroke="${BLUE}" stroke-width="2.5"/>`);
    if (pr.kind === "water") {
      let d = `M${pr.x},${pr.y + 6}`;
      for (let x = pr.x; x < pr.x + pr.w; x += 20) d += ` q5,-7 10,0 t10,0`;
      o.push(`<path d="${d}" fill="none" stroke="${BLUE}" stroke-width="2.5"/>`);
    }
  }
  for (const sf of st.surfaces) {
    const d = pathD(sf.segs);
    if (sf.kind === "track") {
      const ties = walk(sf.segs, 11).map((p) => `M${n2(p.x + p.ty * 6)},${n2(p.y - p.tx * 6)}L${n2(p.x - p.ty * 6)},${n2(p.y + p.tx * 6)}`).join("");
      o.push(`<path d="${ties}" stroke="${BLUE}" stroke-width="2.5"/><path d="${d}" fill="none" stroke="${BLUE}" stroke-width="4" stroke-linecap="round"/>`);
    } else if (sf.kind === "road") {
      const a = sf.segs[0].a, b = sf.segs[sf.segs.length - 1].d;
      o.push(`<path d="M${a[0]},${a[1] - 13}H${b[0]}M${a[0]},${a[1] + 13}H${b[0]}" stroke="${BLUE}" stroke-width="3.5"/><path d="${d}" stroke="${BLUE}" stroke-width="2.5" stroke-dasharray="12 10"/>`);
    } else if (sf.kind === "swerve") {
      o.push(`<path d="${d}" fill="none" stroke="${BLUE}" stroke-width="2.5" stroke-dasharray="3 6" stroke-linecap="round"/>`);
    } else {
      o.push(`<path d="${d}" fill="none" stroke="${BLUE}" stroke-width="3" stroke-linecap="round"/>`);
    }
  }
  for (const [x, y] of st.buffers) o.push(`<path d="M${x},${y - 9}V${y + 9}" stroke="${BLUE}" stroke-width="5"/>`);
  for (const a of st.arrows) o.push(`<path transform="translate(${n2(a.x)},${n2(a.y)}) rotate(${n2(a.angle)})" d="M-6,-6L2,0L-6,6" fill="none" stroke="${BLUE}" stroke-width="3"/>`);
  if (st.deck) {
    const { x0, x1, y, ground } = st.deck;
    o.push(`<path d="M${x0 + 8},${y}V${ground}M${x1 - 8},${y}V${ground}" stroke="${BLUE}" stroke-width="3"/><rect x="${x0}" y="${y - 2}" width="${x1 - x0}" height="7" fill="${BLUE}"/><rect x="${x0}" y="${y - 20}" width="${x1 - x0}" height="14" fill="url(#${key}-hb)"/>`);
  }
  if (st.lever) {
    const lv = st.lever;
    o.push(`<g transform="translate(${lv.x},${lv.y})"><path transform="rotate(${lv.aAct})" d="M0,0H${lv.len + 3}" stroke="${BLUE}" stroke-width="3.5" stroke-linecap="round"/><circle r="5" fill="${BLUE}"/></g>`);
  }
  if (st.directive) o.push(`<path d="${pathD(st.directive)}" fill="none" stroke="${BLUE}" stroke-width="2.5" stroke-dasharray="3 5"/>`);
  for (const gd of st.groups) {
    const dead = drawnDead(gd.g.pAct);
    const figs = gd.slots.map(figure).join("");
    o.push(dead
      ? `<g fill="none" stroke="${BLUE}" stroke-width="1.6">${figs}</g>`
      : `<g fill="${BLUE}">${figs}</g>`);
  }
  if (st.resource && st.resource.glyph === "vial") {
    o.push(`<g transform="translate(${st.resource.x},${st.resource.y}) scale(1.6)"><path d="${GLYPH.vial.body}" fill="none" stroke="${BLUE}" stroke-width="1.8"/></g>`);
  }
  return o.join("\n");
}

/** the pink drum: everything the act does */
function pinkStage(st: Stage, key: string): string {
  const o: string[] = [];
  for (const segs of st.supply) o.push(`<path d="${pathD(segs)}" fill="none" stroke="${PINK}" stroke-width="3" stroke-linecap="round"/>`);
  for (const a of st.alloc) {
    o.push(a.chosen
      ? `<path d="${pathD(a.segs)}" fill="none" stroke="${PINK}" stroke-width="6" stroke-linecap="round"/>`
      : `<path d="${pathD(a.segs)}" fill="none" stroke="${PINK}" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/>`);
  }
  if (st.drop) o.push(`<path d="${pathD(st.drop)}" fill="none" stroke="${PINK}" stroke-width="4" stroke-dasharray="7 6" stroke-linecap="round"/>`);
  if (st.trail) o.push(`<path d="${pathD(st.trail)}" fill="none" stroke="${PINK}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`);
  for (const gd of st.groups) o.push(pinkGroup(gd, key));
  if (st.resource) {
    const r = st.resource;
    const body = r.glyph === "vial" ? GLYPH.vial.cut! : GLYPH[r.glyph].body;
    o.push(`<g transform="translate(${r.x},${r.y}) scale(1.6)"><path d="${body}" fill="${PINK}"/></g>`);
  }
  if (st.hazard) {
    const h = st.hazard, gl = GLYPH[h.glyph];
    o.push(`<g transform="translate(${h.x},${h.y}) scale(1.15)"><path d="${gl.body}" fill="${PINK}" fill-rule="evenodd"/>${gl.cut ? `<path d="${gl.cut}" fill="${PAPER}"/>` : ""}${(gl.wheels ?? []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="${PINK}"/>`).join("")}</g>`);
  }
  return o.join("\n");
}

function pinkGroup(gd: GroupDraw, key: string): string {
  const p = gd.g.pAct;
  let s = "";
  if (p > 0) {
    // the screen IS the probability: dot coverage = chance of dying
    const id = `${key}-ht${Math.round(p * 100)}`;
    s += `<g fill="url(#${id})">${gd.slots.map(figure).join("")}</g>`;
    s += `<path d="M${n2(gd.left - 6)},${n2(gd.base + 4)}H${n2(gd.right + 6)}" stroke="${PINK}" stroke-width="5" stroke-linecap="round"${p < 1 ? ` stroke-dasharray="9 5"` : ""}/>`;
  }
  if (gd.bracket) {
    const top = Math.min(...gd.slots.map((sl) => sl.y)) - (gd.slots[0]?.pose === "lie" ? 22 : 38);
    const l = gd.left - 10, r = gd.right + 10, b = gd.base + 8, a = 8;
    s += `<path d="M${n2(l + a)},${n2(top)}H${n2(l)}V${n2(b)}H${n2(l + a)}M${n2(r - a)},${n2(top)}H${n2(r)}V${n2(b)}H${n2(r - a)}" fill="none" stroke="${PINK}" stroke-width="3"/>`;
  }
  return s;
}

/** one halftone screen per probability that occurs in this dilemma */
function screens(st: Stage, key: string): string {
  const ps = new Set(st.groups.filter((g) => g.g.pAct > 0).map((g) => Math.round(g.g.pAct * 100)));
  const cell = 4;
  return [...ps].map((q) => {
    const r = Math.min(cell * 0.62, Math.sqrt(((q / 100) * cell * cell) / Math.PI));
    return `<pattern id="${key}-ht${q}" width="${cell}" height="${cell}" patternUnits="userSpaceOnUse" patternTransform="rotate(15)"><circle cx="${cell / 2}" cy="${cell / 2}" r="${n2(r)}" fill="${PINK}"/></pattern>`;
  }).join("");
}

/* ------------------------------------------------------------- poster */

function titleBlock(t: string): { svg: string; bottom: number } {
  const s = t.toUpperCase();
  const maxW = W - MX * 2;
  let size = fit(s, maxW, 66, 40, "display", -0.02);
  let lines = [s];
  if (textW(s, size, "display", -0.02) > maxW) {
    // the fewest lines, then the largest size, at which the whole title sets: never an ellipsis
    const sets = (ls: string[]) => !ls[ls.length - 1].endsWith("…") && ls.every((l) => textW(l, size, "display", -0.02) <= maxW);
    const floor: Record<number, number> = { 2: 40, 3: 34, 4: 26 };
    found: for (const n of [2, 3, 4]) {
      for (size = 56; size >= floor[n]; size -= 2) {
        lines = wrap(s, maxW, size, "display", n, -0.02);
        if (sets(lines)) break found;
      }
    }
    const longest = Math.max(...lines.map((l) => textW(l, 1, "display", -0.02)));
    size = Math.max(26, Math.min(56, maxW / longest));
  }
  const lh = size * 0.94;
  const y0 = 40 + size * 0.8;
  const svg = `<text font-family="${DISPLAY}" font-weight="900" font-size="${n2(size)}" letter-spacing="-0.02em" fill="${BLUE}">${lines.map((l, i) => `<tspan x="${MX}" y="${n2(y0 + i * lh)}">${esc(l)}</tspan>`).join("")}</text>`;
  return { svg, bottom: y0 + (lines.length - 1) * lh };
}

export function renderRisograph(d: Dilemma, opts: { choiceId?: string } = {}): string {
  const p = plan(d, opts.choiceId);
  const st = stage(p);
  const key = keyOf("ri", d, p.act);
  const title = titleBlock(d.title);

  const small = (lines: string[], x: number, y: number, fill: string, anchor: "start" | "end" = "start", size = 11) =>
    textBlock(lines, { x, y, size, lh: size * 1.35, face: "mono", fill, anchor });

  const spec = `${d.domain ?? d.hazard.kind} / ${p.act.mechanism} / ${p.causation.replace("_", " ")}`;

  // the stage, tilted and run off the sheet: the hazard climbs toward the many
  const sc = 1.02, ang = -11;
  const cy = Math.min(400, Math.max(336, title.bottom + 240));
  const place = `translate(${W / 2},${n2(cy)}) rotate(${ang}) scale(${sc}) translate(${-STAGE_W / 2},${-STAGE_H / 2})`;

  // two numerals: what doing nothing costs (behind the stage), and what the act costs
  const big = fmtE(p.edWait), lit = fmtE(p.edAct);
  const bigSize = fit(big, 330, 470, 150, "display", -0.04);
  const bigY = cy + 176;
  const litSize = fit(lit, 210, 150, 80, "display", -0.04);
  const litY = H - 132;
  const litW = textW(lit, litSize, "display", -0.04);
  const actLabel = wrap(`if you ${p.act.label}`, W - MX * 2 - litW - 24, 13, "mono", 2);

  const th = thesis(p);
  const thSize = fit(th, 330, 24, 14, "display");
  const thW = textW(th, thSize, "display") + 28;

  const ledger = p.outcomes.map((o) => clip(`${o.choice.label}: ${o.phrase}`, 330, 12, "mono"));

  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="${key}-t ${key}-d">
<title id="${key}-t">${esc(d.title)}</title>
<desc id="${key}-d">${esc(describe(p, "A two-colour risograph poster"))}</desc>
<defs>
<pattern id="${key}-hb" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)"><circle cx="3" cy="3" r="1.25" fill="${BLUE}"/></pattern>
${screens(st, key)}
<filter id="${key}-ink" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="${7}" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -9 0 0 0 7.4" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>
<filter id="${key}-tooth" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="2" seed="2" result="f"/><feColorMatrix in="f" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.3 1.02"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="${PAPER}"/>
<g filter="url(#${key}-ink)">
${title.svg}
${small([spec], MX + 2, title.bottom + 24, BLUE)}
<g transform="${place}">
${blueStage(st, key)}
</g>
${small(["if nobody acts"], W - MX, bigY + 26, BLUE, "end", 13)}
${small(actLabel, MX + litW + 16, litY - 4, BLUE, "start", 13)}
${small(ledger, W - MX, H - 34 - (ledger.length - 1) * 12 * 1.35, BLUE, "end", 12)}
${small(["switchyard"], MX + 2, H - 34, BLUE)}
</g>
<g filter="url(#${key}-ink)" style="mix-blend-mode:multiply" transform="translate(2.4,-1.8)">
<text x="${W - MX + 10}" y="${n2(bigY)}" text-anchor="end" font-family="${DISPLAY}" font-weight="900" font-size="${n2(bigSize)}" letter-spacing="-0.04em" fill="${PINK}">${esc(big)}</text>
<text x="${MX - 6}" y="${litY}" font-family="${DISPLAY}" font-weight="900" font-size="${n2(litSize)}" letter-spacing="-0.04em" fill="${PINK}">${esc(lit)}</text>
<g transform="${place}">
${pinkStage(st, key)}
</g>
<g transform="translate(${MX + 2},${litY + 26}) rotate(-3)">
<rect x="0" y="0" width="${n2(thW)}" height="${n2(thSize + 22)}" fill="none" stroke="${PINK}" stroke-width="3.5"/>
<text x="14" y="${n2(thSize * 0.86 + 11)}" font-family="${DISPLAY}" font-weight="900" font-size="${n2(thSize)}" fill="${PINK}">${esc(th)}</text>
</g>
</g>
<rect width="${W}" height="${H}" fill="${BLUE}" opacity="0.05" filter="url(#${key}-tooth)"/>
</svg>`;
}

