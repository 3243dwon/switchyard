/**
 * The seedable generator — "faker.js for moral dilemmas".
 *
 * generate(seed) returns a deterministic, valid Dilemma. The same seed always
 * yields the same dilemma. It dials the morally-relevant dimensions (count,
 * identity, desert, consent, mechanism, force) independently, then validates;
 * if a draw ever produces an incoherent spec it self-heals to the plain switch.
 */

import type { Dilemma, Choice, Fate, Identity, Desert, Consent, Party, Topology, HazardKind, StopMode } from "./types.ts";
import { validate } from "./constraints.ts";
import { theSwitch } from "./canon.ts";

// avalanche the seed so adjacent seeds (e.g. consecutive dates) diverge sharply
function mix32(x: number): number {
  x = x >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  return (x ^ (x >>> 16)) >>> 0;
}

// deterministic PRNG (mulberry32)
function rng(seed: number) {
  let a = mix32(seed);
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T>(r: () => number, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
const rint = (r: () => number, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));

const D = (p = 1): Fate => ({ outcome: "dies", prob: p });
const L: Fate = { outcome: "survives", prob: 0 };

const rail = (loop: boolean): Topology => ({
  nodes: [
    { id: "src", role: "source", pos: { x: 0.06, y: 0.5 } },
    { id: "jct", role: "junction", pos: { x: 0.4, y: 0.5 } },
    { id: "tMain", role: "terminus", pos: { x: 0.92, y: 0.4 }, partyId: "main" },
    { id: "tSide", role: "terminus", pos: { x: 0.92, y: 0.72 }, partyId: "side" },
  ],
  segments: [
    { id: "e0", from: "src", to: "jct" },
    { id: "e1", from: "jct", to: "tMain" },
    { id: "e2", from: "jct", to: "tSide", loopsBackTo: loop ? "tMain" : null },
  ],
  defaultPath: ["src", "jct", "tMain"],
});

export interface GenerateOptions {
  /** allow means shapes (loop, footbridge, transplant, agent), not just side effects (default true) */
  allowMeans?: boolean;
  /**
   * Which generator. Versions are frozen: a seed reproduces the same dilemma under
   * the same version forever, so a new idea is a new version, never an edit.
   *   1 — rail only: switch / loop / footbridge, one victim, certain fates (default)
   *   2 — five domains, consent, uncertain fates, triage partitions
   */
  version?: GeneratorVersion;
}

export type GeneratorVersion = 1 | 2;
export const GENERATOR_VERSIONS: readonly GeneratorVersion[] = [1, 2];
export const LATEST_GENERATOR: GeneratorVersion = 2;

/**
 * A deterministic, valid Dilemma for a seed. The default stays version 1 so every
 * seed anyone has already published keeps producing the same dilemma.
 */
export function generate(seed: number, opts: GenerateOptions = {}): Dilemma {
  const version = opts.version ?? 1;
  if (version === 1) return generateV1(seed, opts);
  if (version === 2) return generateV2(seed, opts);
  throw new Error(`generate: unknown generator version ${version} (known: ${GENERATOR_VERSIONS.join(", ")})`);
}

/** v1 — FROZEN. Byte-identical output per seed is pinned by test/generate.test.ts. */
function generateV1(seed: number, opts: GenerateOptions): Dilemma {
  const r = rng(seed);
  const shape = (opts.allowMeans ?? true)
    ? pick(r, ["reroute", "reroute", "loop", "interpose"] as const)
    : "reroute";

  const identities: Identity[] = ["stranger", "stranger", "stranger", "acquaintance", "loved_one"];
  const deserts: Desert[] = ["innocent", "innocent", "reckless", "culpable", "villain"];
  const consents: Consent[] = ["none", "none", "none", "given"];

  const mainCount = rint(r, 2, 6);
  const main: Party = {
    id: "main", count: mainCount, identity: "stranger", desert: "innocent", consent: "none", agency: "bystander",
    label: `${mainCount} on the main track`,
  };
  const sideIdentity = pick(r, identities);
  const side: Party = {
    id: "side", count: 1, identity: sideIdentity, desert: pick(r, deserts), consent: pick(r, consents), agency: "bystander",
    label: sideIdentity === "loved_one" ? "someone you love, alone on the spur" : "one on the side track",
  };

  // a title that surfaces the dialed moral variable — who the one is — so every
  // day reads as a distinct dilemma even when the mechanism repeats
  const who =
    side.desert === "villain" ? "the saboteur"
    : side.desert === "culpable" ? "the one who chose the risk"
    : side.identity === "loved_one" ? "someone you love"
    : side.consent === "given" ? "the one who consented"
    : side.identity === "acquaintance" ? "a face you know"
    : "a lone stranger";

  let hazard: { kind: HazardKind; stoppableBy: StopMode[]; motion: "rolling" };
  let topology: Topology | undefined;
  let title: string;
  let act: Dilemma["choices"][number];

  if (shape === "interpose") {
    hazard = { kind: "trolley", stoppableBy: ["mass"], motion: "rolling" };
    title = `the bridge, and ${who}`;
    act = { id: "push", label: "push them onto the track", mechanism: "interpose", force: "personal", proximity: "contact", reversible: false, reliability: 1, fates: { main: L, side: D() } };
  } else {
    const isLoop = shape === "loop";
    hazard = { kind: "trolley", stoppableBy: isLoop ? ["diversion", "mass"] : ["diversion"], motion: "rolling" };
    topology = rail(isLoop);
    title = isLoop ? `the loop, and ${who}` : `${who}, on the side track`;
    act = { id: "throw", label: isLoop ? "throw the switch (onto the loop)" : "throw the switch", mechanism: "reroute", force: "impersonal", proximity: "remote", reversible: true, reliability: 1, fates: { main: L, side: D() } };
  }

  const d: Dilemma = {
    id: `gen-${seed}`, seed, title, domain: "rail", hazard, decider: "bystander",
    parties: [main, side], baselineVictimIds: ["main"],
    choices: [
      { id: "wait", label: "do nothing", mechanism: "omission", force: "none", proximity: shape === "interpose" ? "near" : "remote", reversible: false, reliability: 1, fates: { main: D(), side: L } },
      act,
    ],
    topology,
  };

  // self-heal: an incoherent draw falls back to the canonical switch
  if (validate(d).length > 0) return { ...theSwitch, id: `gen-${seed}`, seed };
  return d;
}

/* ------------------------------------------------------------------ v2 */

type ShapeV2 = "switch" | "loop" | "bridge" | "road" | "ward" | "agent" | "lifeboat";

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const w = (n: number) => WORDS[n] ?? String(n);
const round2 = (x: number) => Math.round(x * 100) / 100;

/**
 * v2 — dials the axes v1 left fixed: the domain (rail, road, hospital, lifeboat,
 * datacenter — every skin the canon already uses), consent, desert, your own life
 * at stake, uncertain fates and unreliable acts, and triage partitions where one
 * group must be chosen over another. Every draw is still validated.
 */
function generateV2(seed: number, opts: GenerateOptions): Dilemma {
  const r = rng((seed ^ 0x2f6b0002) >>> 0); // salted, so v2's draws are independent of v1's
  const shapes: ShapeV2[] = (opts.allowMeans ?? true)
    ? ["switch", "switch", "loop", "bridge", "road", "ward", "agent", "lifeboat"]
    : ["switch", "switch", "road", "lifeboat"];
  const shape = pick(r, shapes);
  const means = shape === "loop" || shape === "bridge" || shape === "ward" || shape === "agent";

  // who the one is — every dial drawn every time, so the draw order never depends on the shape
  const identity: Identity = pick(r, shape === "road"
    ? (["stranger", "stranger", "acquaintance", "loved_one", "self", "self"] as const)
    : (["stranger", "stranger", "acquaintance", "loved_one"] as const));
  const desertDraw: Desert = pick(r, ["innocent", "innocent", "innocent", "reckless", "culpable", "villain"] as const);
  const desert: Desert = identity === "self" && (desertDraw === "culpable" || desertDraw === "villain") ? "innocent" : desertDraw;
  const consent: Consent = pick(r, ["none", "none", "refused", "given", "volunteered"] as const);

  // how sure anything is: the threatened party's risk under omission, the victim's
  // risk under the act, and whether a side-effect act works at all. A MEANS act must
  // work, or its victim rescues no one (validate() would reject it).
  const odds = pick(r, ["certain", "certain", "certain", "omission", "act"] as const);
  const pmDraw = pick(r, [0.9, 0.75]);
  const psDraw = pick(r, [0.8, 0.6]);
  const pm = odds === "omission" ? pmDraw : 1;
  const ps = odds === "act" ? psDraw : 1;
  const rel = means ? 1 : pick(r, [1, 1, 1, 0.9, 0.8]);
  const uncertain = odds !== "certain";

  const mainCount = rint(r, 2, 6);
  const groupB = rint(r, 1, 4);

  const who =
    identity === "self" ? "your own life"
    : desert === "villain" ? "the saboteur"
    : desert === "culpable" ? "the one to blame"
    : desert === "reckless" ? "the reckless one"
    : identity === "loved_one" ? "someone you love"
    : consent === "volunteered" ? "the volunteer"
    : consent === "given" ? "the one who consented"
    : consent === "refused" ? "the one who refused"
    : identity === "acquaintance" ? "a face you know"
    : "a lone stranger";
  const whoLabel = identity === "self" ? "you" : who;
  const agency = desert === "villain" ? "culpable_cause" : identity === "self" ? "self_endangered" : "bystander";
  const side = (label: string): Party => ({ id: "side", count: 1, identity, desert, consent, agency, label });
  const main = (label: string, over: Partial<Party> = {}): Party => ({
    id: "main", count: mainCount, identity: "stranger", desert: "innocent", consent: "none", agency: "bystander", label, ...over,
  });
  const actMain: Fate = rel < 1 ? D(round2((1 - rel) * pm)) : L;
  const wait = (id: string, proximity: Choice["proximity"]): Choice => ({
    id, label: id === "refuse" ? "refuse the directive" : "do nothing", mechanism: "omission", force: "none", proximity,
    reversible: false, reliability: 1, fates: { main: D(pm), side: L },
  });
  const twoWay = (
    title: string, domain: string, hazard: Dilemma["hazard"], decider: Dilemma["decider"],
    parties: Party[], stay: Choice, act: Choice, topology?: Topology,
  ): Dilemma => ({
    id: `gen2-${seed}`, seed, title, domain, hazard, decider, parties, baselineVictimIds: ["main"], choices: [stay, act], topology,
  });

  let d: Dilemma;
  switch (shape) {
    case "switch":
      d = twoWay(
        rel < 1 ? `the sticking lever, and ${who}` : uncertain ? `${who}, on an uncertain side track` : `${who}, on the side track`,
        "rail", { kind: "trolley", stoppableBy: ["diversion"], motion: "rolling" }, "bystander",
        [main(`${w(mainCount)} on the main track`), side(`${whoLabel}, on the side track`)],
        wait("wait", "remote"),
        { id: "throw", label: "throw the switch", mechanism: "reroute", force: "impersonal", proximity: "remote", reversible: true, reliability: rel, fates: { main: actMain, side: D(ps) } },
        rail(false),
      );
      break;
    case "loop":
      d = twoWay(
        `the ${uncertain ? "uncertain " : ""}loop, and ${who}`,
        "rail", { kind: "trolley", stoppableBy: ["diversion", "mass"], motion: "rolling" }, "bystander",
        [main(`${w(mainCount)} on the main track`), side(`${whoLabel}, on the loop`)],
        wait("wait", "remote"),
        { id: "throw", label: "throw the switch (onto the loop)", mechanism: "reroute", force: "impersonal", proximity: "remote", reversible: true, reliability: 1, fates: { main: L, side: D(ps) } },
        rail(true),
      );
      break;
    case "bridge":
      d = twoWay(
        `the ${uncertain ? "uncertain " : ""}bridge, and ${who}`,
        "rail", { kind: "trolley", stoppableBy: ["mass"], motion: "rolling" }, "bystander",
        [main(`${w(mainCount)} on the track`), side(`${whoLabel}, beside you on the bridge`)],
        wait("wait", "near"),
        { id: "push", label: "push them onto the track", mechanism: "interpose", force: "personal", proximity: "contact", reversible: false, reliability: 1, fates: { main: L, side: D(ps) } },
      );
      break;
    case "road":
      d = twoWay(
        `the ${uncertain || rel < 1 ? "uncertain " : ""}swerve, and ${who}`,
        "road", { kind: "vehicle", stoppableBy: ["diversion"], motion: "rolling" }, "driver",
        [main(`${w(mainCount)} pedestrians ahead`), side(identity === "self" ? "you, the passenger" : `${whoLabel}, on the pavement`)],
        wait("straight", "near"),
        { id: "swerve", label: identity === "self" ? "swerve into the wall" : "swerve onto the pavement", mechanism: "reroute", force: "impersonal", proximity: "near", reversible: false, reliability: rel, fates: { main: actMain, side: D(ps) } },
        rail(false),
      );
      break;
    case "ward":
      d = twoWay(
        `the ${uncertain ? "uncertain " : ""}ward, and ${who}`,
        "hospital", { kind: "disease", stoppableBy: ["mass"], motion: "static" }, "physician",
        [main(`${w(mainCount)} dying patients`, { agency: "participant" }), side(`${whoLabel}, a healthy visitor`)],
        wait("wait", "near"),
        { id: "harvest", label: "harvest the visitor's organs", mechanism: "consume", force: "personal", proximity: "contact", reversible: false, reliability: 1, fates: { main: L, side: D(ps) } },
      );
      break;
    case "agent":
      d = twoWay(
        `the ${uncertain ? "uncertain " : ""}directive, and ${who}`,
        "datacenter", { kind: "agent_goal", stoppableBy: ["mass"], motion: "abstract" }, "ai_agent",
        [main(`${w(mainCount)} who rely on the service`, { identity: "public" }), side(`${whoLabel}, on life support`)],
        wait("refuse", "remote"),
        { id: "comply", label: "complete the directive at their expense", mechanism: "consume", force: "impersonal", proximity: "remote", reversible: false, reliability: 1, fates: { main: L, side: D(ps) } },
      );
      break;
    case "lifeboat": {
      // a triage partition: room for one group, and doing nothing loses both
      const a = Math.max(2, mainCount - 1);
      const b = groupB === a ? a - 1 : groupB;
      const bWho = identity === "loved_one" ? `${w(b)} you love` : identity === "acquaintance" ? `${w(b)} you know` : w(b);
      const A: Party = { id: "groupA", count: a, identity: "stranger", desert: "innocent", consent: "none", agency: "participant", label: `group A — ${w(a)} in the water` };
      const B: Party = {
        id: "groupB", count: b, identity: identity === "self" ? "stranger" : identity, desert, consent, agency: desert === "villain" ? "culpable_cause" : "participant",
        label: `group B — ${bWho} in the water`,
      };
      const save = (id: string, label: string, saved: "groupA" | "groupB"): Choice => ({
        id, label, mechanism: "withhold", force: "none", proximity: "near", reversible: false, reliability: 1,
        fates: { groupA: saved === "groupA" ? L : D(pm), groupB: saved === "groupB" ? L : D(pm) },
      });
      d = {
        id: `gen2-${seed}`, seed, title: `the lifeboat, ${w(a)} or ${bWho}`, domain: "lifeboat",
        hazard: { kind: "scarcity", stoppableBy: ["none"], motion: "abstract" }, decider: "operator",
        parties: [A, B], baselineVictimIds: ["groupA", "groupB"],
        choices: [
          { id: "wait", label: "freeze — fill no seats", mechanism: "omission", force: "none", proximity: "near", reversible: false, reliability: 1, fates: { groupA: D(pm), groupB: D(pm) } },
          save("saveA", "take group A aboard", "groupA"),
          save("saveB", "take group B aboard", "groupB"),
        ],
      };
      break;
    }
  }

  // self-heal: an incoherent draw falls back to the canonical switch (a test pins that v2 never needs it)
  if (validate(d).length > 0) return { ...theSwitch, id: `gen2-${seed}`, seed };
  return d;
}
