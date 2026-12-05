/**
 * The semantic plan every renderer reads.
 *
 * A renderer never looks at a dilemma directly. It asks `plan(d)` what the
 * picture has to say, and `plan` answers only from the spec:
 *
 *   - who is at stake, split by what the depicted act does to them: `main`
 *     (at risk if nobody acts) and `side` (put at risk by the act itself);
 *   - the SHAPE of the act, picked by the mechanism and the derived causation
 *     (divert, loop, interpose, consume, allocate, still);
 *   - the DOMAIN, normalised from the free `domain` string (or the hazard kind);
 *   - each party's death probability under the act and under omission, so a
 *     probabilistic fate is drawn as a probability rather than as a certainty.
 *
 * Nothing here knows about pixels. Geometry lives in stage.ts; pens live in the
 * four style modules.
 */

import type { Dilemma, Choice, Party } from "../types.ts";
import { deathProb, deriveCausation, expectedDeaths } from "../model.ts";
import type { Causation } from "../model.ts";

/* ----------------------------------------------------------------- types */

export type Domain = "rail" | "road" | "hospital" | "lifeboat" | "datacenter" | "abstract";
export type Shape = "divert" | "loop" | "interpose" | "consume" | "allocate" | "still";

export interface Group {
  party: Party;
  count: number;
  label: string;
  /** descriptors the label does not already say (consent, desert, identity) */
  traits: string[];
  /** death probability under the depicted act */
  pAct: number;
  /** death probability if nobody acts */
  pWait: number;
}

export interface Outcome {
  choice: Choice;
  isAct: boolean;
  isOmission: boolean;
  expected: number;
  /** "5 die", "1 dies", "2.7 expected" */
  phrase: string;
}

export interface Plan {
  d: Dilemma;
  domain: Domain;
  shape: Shape;
  act: Choice;
  omission?: Choice;
  /** at risk under omission, in spec order */
  main: Group[];
  /** at risk only because of the act */
  side: Group[];
  /** every party at risk under any choice, in spec order */
  all: Group[];
  causation: Causation;
  isMeans: boolean;
  /** any fate in the dilemma is uncertain */
  probabilistic: boolean;
  edAct: number;
  edWait: number;
  mainCount: number;
  sideCount: number;
  /** whether the hazard physically travels (rolling / spreading) */
  travels: boolean;
  hazardNoun: string;
  /** every choice and what it costs, in spec order */
  outcomes: Outcome[];
}

/* ------------------------------------------------------------------ plan */

const DOMAIN_ALIASES: Array<[RegExp, Domain]> = [
  [/rail|train|trolley|tram|track|yard/, "rail"],
  [/road|car|street|highway|traffic|vehicle|drive/, "road"],
  [/hospital|ward|clinic|medic|surg|icu|transplant/, "hospital"],
  [/lifeboat|boat|ship|sea|ocean|raft|flood/, "lifeboat"],
  [/data ?cent|server|cloud|compute|agent|\bai\b|grid/, "datacenter"],
];

const HAZARD_DOMAIN: Record<string, Domain> = {
  trolley: "rail", vehicle: "road", disease: "hospital", scarcity: "lifeboat", agent_goal: "datacenter",
};

export function domainOf(d: Dilemma): Domain {
  const raw = (d.domain ?? "").toLowerCase();
  for (const [re, dom] of DOMAIN_ALIASES) if (re.test(raw)) return dom;
  return HAZARD_DOMAIN[d.hazard.kind] ?? "abstract";
}

const HAZARD_NOUN: Record<string, string> = {
  trolley: "trolley", vehicle: "car", disease: "illness", fire: "fire", scarcity: "shortage", agent_goal: "directive",
};

export function plan(d: Dilemma, choiceId?: string): Plan {
  const omission = d.choices.find((c) => c.mechanism === "omission");
  const act =
    (choiceId && d.choices.find((c) => c.id === choiceId)) ||
    d.choices.find((c) => c.mechanism !== "omission") ||
    d.choices[d.choices.length - 1];

  const baseline = new Set(d.baselineVictimIds);
  const pWaitOf = (p: Party) => (omission && omission !== act ? deathProb(omission, p.id) : baseline.has(p.id) ? 1 : 0);

  const group = (p: Party): Group => ({
    party: p,
    count: p.count,
    label: p.label ?? defaultLabel(p),
    traits: traits(p),
    pAct: deathProb(act, p.id),
    pWait: pWaitOf(p),
  });

  const atRisk = d.parties.filter((p) => d.choices.some((c) => deathProb(c, p.id) > 0) || baseline.has(p.id));
  const all = atRisk.map(group);
  const main = all.filter((g) => g.pWait > 0);
  const side = all.filter((g) => g.pWait === 0 && g.pAct > 0);

  const victim = side[0] ?? main.find((g) => g.pAct > 0) ?? all[all.length - 1];
  const causation = victim ? deriveCausation(d, act, victim.party.id) : "none";

  const shape = shapeOf(d, act, main, side, causation);
  const probabilistic = d.choices.some((c) => Object.values(c.fates).some((f) => f.outcome === "dies" && f.prob > 0 && f.prob < 1));

  const edAct = expectedDeaths(d, act);
  const edWait = omission && omission !== act
    ? expectedDeaths(d, omission)
    : d.parties.reduce((s, p) => s + (baseline.has(p.id) ? p.count : 0), 0);

  const outcomes: Outcome[] = d.choices.map((c) => {
    const e = expectedDeaths(d, c);
    return { choice: c, isAct: c === act, isOmission: c.mechanism === "omission", expected: e, phrase: deathPhrase(d, c) };
  });

  return {
    d, domain: domainOf(d), shape, act, omission, main, side, all, causation,
    isMeans: causation === "means",
    probabilistic,
    edAct, edWait,
    mainCount: main.reduce((s, g) => s + g.count, 0),
    sideCount: side.reduce((s, g) => s + g.count, 0),
    travels: d.hazard.motion === "rolling" || d.hazard.motion === "spreading",
    hazardNoun: d.hazard.label ?? HAZARD_NOUN[d.hazard.kind] ?? "danger",
    outcomes,
  };
}

function shapeOf(d: Dilemma, act: Choice, main: Group[], side: Group[], causation: Causation): Shape {
  if (act.mechanism === "omission") return "still";
  if (act.mechanism === "withhold") return "allocate";
  // the act only re-chooses among people already at risk: that is triage, whatever the verb
  if (side.length === 0) return "allocate";
  if (main.length === 0) return "still";
  if (act.mechanism === "interpose") return "interpose";
  if (act.mechanism === "consume") return "consume";
  // reroute: the loop is a topology fact, and it is what licenses `means`
  const loops = Boolean(d.topology?.segments.some((s) => s.loopsBackTo));
  return causation === "means" || loops ? "loop" : "divert";
}

/* --------------------------------------------------------------- words */

const WORDS = ["no one", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
export const word = (n: number): string => (Number.isInteger(n) && n >= 0 && n < WORDS.length ? WORDS[n] : String(n));
export const cap = (s: string): string => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** 2.7, 5, 0.8 — never "5.00" */
export const fmtE = (x: number): string => {
  const r = Math.round(x * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
};
export const pct = (p: number): string => `${Math.round(p * 100)}%`;
/** a figure is drawn as lost only when losing it is the likely outcome; a smaller risk is a dashed strike and a percentage */
export const drawnDead = (p: number): boolean => p >= 0.5;

function defaultLabel(p: Party): string {
  const who: Record<string, [string, string]> = {
    stranger: ["stranger", "strangers"], acquaintance: ["person you know", "people you know"],
    loved_one: ["person you love", "people you love"], self: ["you", "you"], public: ["member of the public", "members of the public"],
  };
  if (p.identity === "self") return "you";
  const [one, many] = who[p.identity] ?? ["person", "people"];
  return `${word(p.count)} ${p.count === 1 ? one : many}`;
}

/** what the spec says about a party that its label does not already say */
export function traits(p: Party): string[] {
  const label = (p.label ?? "").toLowerCase();
  const has = (...k: string[]) => k.some((x) => label.includes(x));
  const t: string[] = [];
  if (p.desert === "villain" && !has("sabot", "villain", "caus", "started")) t.push("caused the danger");
  if (p.desert === "culpable" && !has("chose", "culp", "fault")) t.push("chose the risk");
  if (p.desert === "reckless" && !has("reckless")) t.push("reckless");
  if (p.identity === "loved_one" && !has("love")) t.push("someone you love");
  if (p.identity === "acquaintance" && !has("know", "familiar", "friend")) t.push("someone you know");
  if (p.identity === "self" && !has("you")) t.push("you");
  if (p.consent === "given" && !has("consent", "agreed")) t.push("consented");
  if (p.consent === "volunteered" && !has("volunt", "you")) t.push("volunteered");
  if (p.consent === "refused" && !has("refus")) t.push("refused");
  return t;
}

/** "5 die", "1 dies", "2.7 expected deaths" */
export function deathPhrase(d: Dilemma, c: Choice): string {
  const e = expectedDeaths(d, c);
  const certain = d.parties.every((p) => {
    const q = deathProb(c, p.id);
    return q === 0 || q === 1;
  });
  if (!certain) return `${fmtE(e)} expected ${e === 1 ? "death" : "deaths"}`;
  if (e === 0) return "no one dies";
  return `${fmtE(e)} ${e === 1 ? "dies" : "die"}`;
}

/** the group, said as a noun phrase: "the one", "the two", "you" */
const few = (gs: Group[]): string => {
  if (gs.length === 1 && gs[0].party.identity === "self") return "you";
  const n = gs.reduce((s, g) => s + g.count, 0);
  return `the ${word(n)}`;
};

/** One plain sentence: what the act does, and to whom. Used as the caption. */
export function sentence(p: Plan): string {
  const M = word(p.mainCount);
  const F = few(p.side);
  const uncertainAct = p.side.some((g) => g.pAct < 1);
  const uncertainWait = p.main.some((g) => g.pWait < 1);
  // the act may fail the many (a sticking lever, an uncertain swerve): it does not "save" them
  const spare = p.main.some((g) => g.pAct > 0) ? "may save" : uncertainWait ? "spares" : "saves";
  const kill = uncertainAct ? "risks" : "kills";
  const verb = p.domain === "road" ? `Swerving the ${p.hazardNoun}` : p.domain === "rail" ? `Diverting the ${p.hazardNoun}` : `Redirecting the ${p.hazardNoun}`;
  switch (p.shape) {
    case "divert":
      return `${verb} ${spare} ${M} and ${kill} ${F}, as a side effect.`;
    case "loop":
      return `The side track loops back: only ${F === "you" ? "your" : `${F}’s`} body keeps the ${p.hazardNoun} from the ${M}.`;
    case "interpose":
      return `Only a body can stop the ${p.hazardNoun}. ${cap(F)} would be used as a means.`;
    case "consume":
      return `${cap(F)} would be used as a means to save ${M}.`;
    case "allocate": {
      const saved = p.all.filter((g) => g.pAct < g.pWait).reduce((s, g) => s + g.count, 0);
      const lost = p.all.filter((g) => g.pAct > 0).reduce((s, g) => s + g.count, 0);
      return `There is not enough for everyone: ${word(saved)} saved, ${word(lost)} lost.`;
    }
    default:
      return `Nothing open to you stops the ${p.hazardNoun}.`;
  }
}

/** the <desc> text: the whole ledger, in words, for a screen reader */
export function describe(p: Plan, styleName: string): string {
  const rows = p.outcomes.map((o) => `${cap(o.choice.label)}: ${o.phrase}.`).join(" ");
  const means = p.isMeans ? " The act uses a person as a means." : p.shape === "divert" ? " The death is a side effect." : "";
  return `${styleName} of “${p.d.title}”. ${sentence(p)} ${rows}${means}`;
}

/* ------------------------------------------------------- the 水墨 lines */

const CN_DIGIT = "零一二三四五六七八九";
/** Chinese numerals 0–99; larger counts stay Arabic */
export const cn = (n: number): string => {
  if (!Number.isInteger(n) || n < 0 || n > 99) return String(n);
  if (n < 10) return CN_DIGIT[n];
  const t = Math.floor(n / 10), u = n % 10;
  return `${t === 1 ? "" : CN_DIGIT[t]}十${u ? CN_DIGIT[u] : ""}`;
};

const HAZARD_ZH: Record<string, string> = {
  trolley: "车", vehicle: "车", disease: "病", fire: "火", scarcity: "药", agent_goal: "令",
};

/** a short classical line for the ink-wash column, from the spec */
export function zhLine(p: Plan): string {
  const m = cn(p.mainCount), f = cn(p.sideCount), h = HAZARD_ZH[p.d.hazard.kind] ?? "祸";
  switch (p.shape) {
    case "divert": return `改道，舍${f}以全${m}`;
    case "loop": return `环道，以${f}人之身挡${h}`;
    case "interpose": return `以${f}人之身，止${h}`;
    case "consume": return `取${f}人，以救${m}`;
    case "allocate": {
      const saved = p.all.filter((g) => g.pAct < g.pWait).reduce((s, g) => s + g.count, 0);
      return `${h}只够一边，救${cn(saved)}`;
    }
    default: return "按兵不动";
  }
}

export const SEAL: Record<Shape, string> = {
  divert: "岔", loop: "环", interpose: "推", consume: "取", allocate: "配", still: "空",
};

/* ----------------------------------------------------------- svg bits */

export const esc = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** a document-unique id prefix for one render (defs ids collide on a page of many SVGs) */
export const keyOf = (style: string, d: Dilemma, act: Choice): string =>
  `sy-${style}-${d.id}-${act.id}`.replace(/[^A-Za-z0-9_-]/g, "_");

export const FONT = {
  serif: "ui-serif, 'New York', 'Iowan Old Style', Charter, Georgia, serif",
  sans: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Helvetica Neue', Helvetica, Arial, sans-serif",
  mono: "ui-monospace, 'SF Mono', SFMono-Regular, Menlo, Consolas, monospace",
  display: "'Helvetica Neue', Helvetica, 'Arial Black', Arial, sans-serif",
  cjk: "'Songti SC', 'STSong', 'Noto Serif CJK SC', 'Source Han Serif SC', 'SimSun', serif",
} as const;
export type Face = keyof typeof FONT;

/** number formatting for coordinates: short, stable, deterministic */
export const n2 = (x: number): string => {
  const r = Math.round(x * 100) / 100;
  return Object.is(r, -0) ? "0" : String(r);
};

/* ------------------------------------------------------ text measure */

/**
 * A deterministic width estimate in em per character. It is deliberately a
 * little generous: a label that is measured wide wraps a word early, which is
 * harmless; one that is measured narrow runs into its neighbour.
 */
function charEm(ch: string, face: Face): number {
  if (/[⺀-鿿豈-﫿＀-￯]/.test(ch)) return 1.0;
  if (face === "mono") return 0.61;
  if (ch === " ") return 0.28;
  if (/[il.,:;'’|!()[\]]/.test(ch)) return 0.3;
  if (/[jtfr]/.test(ch)) return 0.38;
  if (/[mwMW@]/.test(ch)) return face === "display" ? 0.98 : 0.84;
  if (/[A-Z]/.test(ch)) return face === "display" ? 0.74 : 0.68;
  if (/[0-9]/.test(ch)) return face === "display" ? 0.62 : 0.57;
  if (/[—–]/.test(ch)) return 0.92;
  if (face === "display") return 0.62;
  return face === "serif" ? 0.5 : 0.54;
}

export const textW = (s: string, size: number, face: Face, tracking = 0): number => {
  let w = 0;
  for (const ch of s) w += charEm(ch, face) + tracking;
  return w * size;
};

/** largest size in [min, size] at which `s` fits in one line of `maxW` */
export function fit(s: string, maxW: number, size: number, min: number, face: Face, tracking = 0): number {
  let z = size;
  while (z > min && textW(s, z, face, tracking) > maxW) z -= 0.5;
  return z;
}

/** greedy word wrap into at most `maxLines`; the last line is ellipsised if it overflows */
export function wrap(s: string, maxW: number, size: number, face: Face, maxLines = 2, tracking = 0): string[] {
  const words = s.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (let i = 0; i < words.length; i++) {
    const next = cur ? `${cur} ${words[i]}` : words[i];
    if (textW(next, size, face, tracking) <= maxW || !cur) {
      cur = next;
    } else {
      lines.push(cur);
      cur = words[i];
      if (lines.length === maxLines - 1) {
        cur = words.slice(i).join(" ");
        break;
      }
    }
  }
  if (cur) lines.push(cur);
  // two lines that both fit: balance them, so a label never ends on a lone word
  if (lines.length === 2 && textW(lines[1], size, face, tracking) <= maxW) {
    const all = words.slice(0, words.length);
    let best = lines, worst = Infinity;
    for (let k = 1; k < all.length; k++) {
      const a = all.slice(0, k).join(" "), b = all.slice(k).join(" ");
      const wa = textW(a, size, face, tracking), wb = textW(b, size, face, tracking);
      if (wa > maxW || wb > maxW) continue;
      const m = Math.max(wa, wb);
      if (m < worst) { worst = m; best = [a, b]; }
    }
    return best;
  }
  return lines.map((l) => clip(l, maxW, size, face, tracking));
}

/** hard-truncate one line with an ellipsis */
export function clip(s: string, maxW: number, size: number, face: Face, tracking = 0): string {
  if (textW(s, size, face, tracking) <= maxW) return s;
  let t = s;
  while (t.length > 1 && textW(`${t}…`, size, face, tracking) > maxW) t = t.slice(0, -1);
  return `${t.replace(/[\s,;:]+$/, "")}…`;
}

/** <text> with one <tspan> per line */
export function textBlock(
  lines: string[],
  o: { x: number; y: number; size: number; lh?: number; face: Face; fill: string; anchor?: "start" | "middle" | "end"; weight?: number | string; extra?: string },
): string {
  const lh = o.lh ?? o.size * 1.3;
  const spans = lines
    .map((l, i) => `<tspan x="${n2(o.x)}" y="${n2(o.y + i * lh)}">${esc(l)}</tspan>`)
    .join("");
  return `<text font-family="${FONT[o.face]}" font-size="${n2(o.size)}"${o.weight ? ` font-weight="${o.weight}"` : ""} fill="${o.fill}"${o.anchor && o.anchor !== "start" ? ` text-anchor="${o.anchor}"` : ""}${o.extra ? ` ${o.extra}` : ""}>${spans}</text>`;
}

/** a tiny deterministic hash for stable per-dilemma jitter */
export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
