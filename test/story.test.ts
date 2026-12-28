/**
 * The endings read correctly on every route a reader can drive.
 *
 * Chapter one's ending is three paragraphs assembled from _story.json by
 * composeEnding (scripts/_modules/story.js); chapter two reads each of four
 * lives under the rules the reader wrote, through lifeUnder in the same file. The ending page lets a reader throw
 * any switch, so all 64 routes are reachable and every one must read as prose:
 * no missing key, no unfilled {placeholder}, no doubled space. The module is
 * evaluated from the same text the page inlines, so this tests the page's copy.
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

const STORY = JSON.parse(read("scripts/_story.json"));
const E = STORY.one.ending;
const ORDER: string[] = STORY.one.order;
type Log = Array<{ id: string; diesMany: boolean }>;
const STORYJS = read("scripts/_modules/story.js");
const composeEnding = new Function(`${STORYJS}\nreturn composeEnding;`)() as (log: Log, E: unknown) => string[];

/** every route through the six junctions: bit k set = acted at junction k */
const ROUTES: Log[] = Array.from({ length: 2 ** ORDER.length }, (_, r) =>
  ORDER.map((id, k) => ({ id, diesMany: !((r >> k) & 1) })),
);

describe("chapter one ending", () => {
  test("the six junctions are the ones the page plays", () => {
    assert.deepEqual(ORDER, ["switch", "footbridge", "loop", "ward", "beloved", "passenger"]);
    assert.equal(ROUTES.length, 64);
  });

  test("every route composes three paragraphs of finished prose", () => {
    const words: number[] = [];
    for (const log of ROUTES) {
      const route = log.map((e) => (e.diesMany ? "0" : "1")).join("");
      const paras = composeEnding(log, E);
      assert.equal(paras.length, 3, `route ${route}`);
      for (const [i, p] of paras.entries()) {
        const at = `route ${route}, paragraph ${i + 1}`;
        assert.equal(typeof p, "string", at);
        assert.ok(p.trim().length > 20, `${at} is empty or a fragment: "${p}"`);
        assert.doesNotMatch(p, /undefined|null|NaN|\[object/, `${at} has a missing value: "${p}"`);
        assert.doesNotMatch(p, /[{}]/, `${at} has an unfilled placeholder: "${p}"`);
        assert.doesNotMatch(p, / {2}|^\s|\s$/, `${at} has stray spaces: "${p}"`);
      }
      words.push(paras.join(" ").split(/\s+/).length);
    }
    // the ending is read again on every switch thrown: it has to stay short enough to reread
    assert.ok(Math.max(...words) <= 140, `longest ending is ${Math.max(...words)} words`);
    assert.ok(Math.min(...words) >= 40, `shortest ending is ${Math.min(...words)} words`);
  });

  test("the tally covers all six choices and the bridge comparison stays on the tracks", () => {
    const times = ["", "once", "twice", "three times", "four times", "five times"];
    for (const log of ROUTES) {
      const route = log.map((e) => (e.diesMany ? "0" : "1")).join("");
      const acted = log.filter((e) => !e.diesMany).length;
      const [tally, how, who] = composeEnding(log, E);
      if (acted === 0) assert.match(tally, /each time you let it stand/i, route);
      else if (acted === 6) assert.match(tally, /you changed it every time/i, route);
      else assert.ok(tally.includes(`changed it ${times[acted]} and let it stand ${times[6 - acted]}`), route);

      // 010111 includes four interventions. Only the first three choices
      // can be summarised as a single intervention on the bridge.
      if (route.startsWith("010")) assert.match(how, /of the first three[^.]*bridge/i, route);
      if (acted > 1) assert.doesNotMatch(how, /your only yes/i, route);
      assert.equal(who.includes("the only time in six"), route === "000001", route);
    }
  });

  test("throwing a switch rewrites the paragraph about that junction", () => {
    // The tally ("you changed it twice…") moves on every throw, so it proves
    // nothing. The paragraph that reasons about the junction must move too:
    // the first four junctions are paragraph 2 (how), the last two paragraph 3 (who).
    const about: Record<string, number> = { switch: 1, footbridge: 1, loop: 1, ward: 1, beloved: 2, passenger: 2 };
    for (const log of ROUTES) {
      const base = composeEnding(log, E);
      for (let k = 0; k < log.length; k++) {
        const flipped = log.map((e, j) => (j === k ? { ...e, diesMany: !e.diesMany } : e));
        const p = about[log[k].id];
        const route = log.map((e) => (e.diesMany ? "0" : "1")).join("");
        assert.notEqual(composeEnding(flipped, E)[p], base[p], `route ${route}: throwing ${log[k].id} left paragraph ${p + 1} unchanged`);
      }
    }
  });
});

/* ------------------------------------------------------------ chapter two */

type Pick = { round: string; lean: string };
type Life = { pos: string; round: string; lean: string; protects: boolean; fate: string; ending: string; learn: { name: string; who: string; line: string } };
const VEIL = JSON.parse(read("scripts/_veil.json"));
const lifeUnder = new Function(`${STORYJS}\nreturn lifeUnder;`)() as (picks: Pick[], pos: unknown, D: unknown) => Life;
const ROUNDS: Array<{ id: string; choices: Array<{ id: string; lean: string }> }> = VEIL.rounds;
const POSITIONS: Array<{ id: string; rule: string }> = VEIL.positions;

/** every rule set a reader can write: one choice per round */
const RULESETS: Pick[][] = (function all(i: number): Pick[][] {
  if (i === ROUNDS.length) return [[]];
  return ROUNDS[i].choices.flatMap((c) => all(i + 1).map((rest) => [{ round: ROUNDS[i].id, lean: c.lean }, ...rest]));
})(0);
const named = (picks: Pick[]) => picks.map((p) => `${p.round}:${p.lean}`).join(" ");

function finished(text: unknown, at: string, min = 20) {
  assert.equal(typeof text, "string", `${at} is missing`);
  const t = text as string;
  assert.ok(t.trim().length > min, `${at} is empty or a fragment: "${t}"`);
  assert.doesNotMatch(t, /undefined|null|NaN|\[object|[{}]|DRAFT/, `${at} is unfinished: "${t}"`);
  assert.doesNotMatch(t, / {2}|^\s|\s$/, `${at} has stray spaces: "${t}"`);
}

describe("chapter two lives", () => {
  test("27 rule sets, four lives, each life governed by one rule", () => {
    assert.equal(RULESETS.length, 27);
    assert.deepEqual(POSITIONS.map((p) => p.id), ["weakest", "stranger", "average", "fortunate"]);
    for (const pos of POSITIONS) assert.equal(ROUNDS.filter((r) => r.id === pos.rule).length, 1, `${pos.id} names no round`);
  });

  test("every life under every rule set reads as finished prose", () => {
    for (const picks of RULESETS) for (const pos of POSITIONS) {
      const at = `${named(picks)} → ${pos.id}`;
      const life = lifeUnder(picks, pos, VEIL);
      assert.equal(life.round, pos.rule, at);
      finished(life.fate, `${at} fate`);
      finished(life.ending, `${at} ending`);
      finished(life.learn?.name, `${at} learn name`, 2);
      // `who` names the thinker; strict equality has none to name, so it may be empty
      assert.equal(typeof life.learn?.who, "string", `${at} learn who is missing`);
      if (life.learn.who) finished(life.learn.who, `${at} learn who`, 2);
      finished(life.learn?.line, `${at} learn line`);
    }
  });

  test("each life's ending turns on whether its rule protects it", () => {
    for (const pos of POSITIONS) {
      const kept = new Set<string>(), left = new Set<string>();
      for (const picks of RULESETS) { const l = lifeUnder(picks, pos, VEIL); (l.protects ? kept : left).add(l.ending); }
      assert.equal(kept.size, 1, `${pos.id}: a protecting rule gives ${kept.size} endings`);
      assert.equal(left.size, 1, `${pos.id}: a non-protecting rule gives ${left.size} endings`);
      assert.notDeepEqual([...kept], [...left], `${pos.id} reads the same ending either way`);
    }
  });

  test("every fate line is one some reader can reach", () => {
    // A life reads only the leans its own rule offers, so a fate line for any
    // other lean is copy no reader sees. It would be edited, toned and trusted
    // for nothing, so the table holds exactly the reachable cells.
    const reach = new Set(RULESETS.flatMap((picks) => POSITIONS.map((pos) => `${lifeUnder(picks, pos, VEIL).lean}.${pos.id}`)));
    const held = Object.entries(VEIL.fate as Record<string, Record<string, string>>).flatMap(([lean, row]) => Object.keys(row).map((id) => `${lean}.${id}`));
    assert.deepEqual(held.filter((k) => !reach.has(k)), [], "fate lines no reader can reach");
    assert.equal(held.length, reach.size);
  });

  test("switching a rule changes the lives it governs, and only those", () => {
    // the ending's promise: switch any rule and watch whose life changes
    for (const r of ROUNDS) assert.ok(POSITIONS.some((p) => p.rule === r.id), `rule '${r.id}' governs no life, so switching it shows nothing`);
    for (const picks of RULESETS) {
      const before = POSITIONS.map((pos) => lifeUnder(picks, pos, VEIL));
      picks.forEach((p, k) => {
        for (const c of ROUNDS[k].choices) {
          if (c.lean === p.lean) continue;
          const after = POSITIONS.map((pos) => lifeUnder(picks.map((q, j) => (j === k ? { ...q, lean: c.lean } : q)), pos, VEIL));
          POSITIONS.forEach((pos, i) => {
            const at = `${named(picks)}: switching ${p.round} to ${c.lean}, ${pos.id}`;
            if (pos.rule === p.round) assert.notEqual(after[i].fate, before[i].fate, `${at} reads the same`);
            else assert.deepEqual(after[i], before[i], `${at} changed though another rule governs it`);
          });
        }
      });
    }
  });
});

describe("chapter two drawing", () => {
  type Leans = { harvest: string | null; floor: string | null; stranger: string | null };
  type State = { sacks: Record<string, number>; floor: string; door: string };
  const chamberState = new Function(`${STORYJS}\nreturn chamberState;`)() as (l: Leans) => State;
  const VEIL = JSON.parse(read("scripts/_veil.json"));
  const leansOf = (id: string): string[] =>
    VEIL.rounds.find((r: { id: string }) => r.id === id).choices.map((c: { lean: string }) => c.lean);

  test("before any rule the harvest is one pile, the ground is bare and the door is shut", () => {
    assert.deepEqual(chamberState({ harvest: null, floor: null, stranger: null }), {
      sacks: { pile: 9 }, floor: "none", door: "shut",
    });
  });

  test("all 27 societies keep the same nine sacks, even after admitting a stranger", () => {
    for (const harvest of leansOf("harvest")) {
      const first = chamberState({ harvest, floor: null, stranger: null });
      assert.equal(first.sacks.weakest! + first.sacks.average! + first.sacks.fortunate!, 9);
      for (const floor of leansOf("floor")) for (const stranger of leansOf("stranger")) {
        const { sacks, door } = chamberState({ harvest, floor, stranger });
        assert.deepEqual(sacks, first.sacks);
        assert.equal(Object.values(sacks).reduce((a,b) => a+b, 0), 9);
        if (stranger === "equal") assert.equal(door, "open");
      }
    }
  });

  test("each rule a reader can write changes the drawing, and has a part drawn for it", () => {
    const scene = read("scripts/_modules/scene.js");
    for (const round of ["harvest", "floor", "stranger"] as const) {
      const none: Leans = { harvest: null, floor: null, stranger: null };
      const seen = leansOf(round).map((lean) => {
        const s = chamberState({ ...none, [round]: lean });
        if (round === "floor") assert.ok(scene.includes(`fl-${s.floor}`), `ground for ${lean}`);
        if (round === "stranger") assert.ok(scene.includes(`dr-${s.door}`), `door for ${lean}`);
        return JSON.stringify(s);
      });
      assert.equal(new Set([...seen, JSON.stringify(chamberState(none))]).size, 4, round);
    }
  });
});
