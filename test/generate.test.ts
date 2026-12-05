/**
 * The generator is versioned and every version is frozen: a seed reproduces the
 * same dilemma under the same version forever, so every gallery frame reproduces
 * from its date. v2 adds variety without moving a single v1 byte.
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import * as G from "../src/generate.ts";
import * as Daily from "../src/daily.ts";
import { validate } from "../src/constraints.ts";
import { harmedParties, deriveCausation } from "../src/model.ts";
import { theSwitch } from "../src/canon.ts";
import type { Dilemma } from "../src/types.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
interface Entry { date: string; seed: number; title: string; mechanism: string; causation: string; ed: number; split: string; generator?: 2 }
const gallery: Entry[] = JSON.parse(readFileSync(join(root, "gallery/index.json"), "utf8"));

const dates = (from: string, n: number) =>
  Array.from({ length: n }, (_, i) => new Date(Date.parse(`${from}T00:00:00Z`) + i * 864e5).toISOString().slice(0, 10));
const seedOf = (date: string) => Number(date.replaceAll("-", "")) >>> 0;
const v2 = (seed: number, opts: G.GenerateOptions = {}) => G.generate(seed, { ...opts, version: 2 });

describe("determinism", () => {
  test("the same seed always yields the same dilemma, in every version", () => {
    for (let s = 0; s < 500; s++) {
      assert.equal(JSON.stringify(G.generate(s)), JSON.stringify(G.generate(s)));
      assert.equal(JSON.stringify(v2(s)), JSON.stringify(v2(s)));
    }
  });

  test("version 1 is the default, so published seeds keep their dilemma", () => {
    for (let s = 0; s < 200; s++) assert.deepEqual(G.generate(s), G.generate(s, { version: 1 }));
  });

  test("an unknown version is an error, not a silent default", () => {
    assert.throws(() => G.generate(1, { version: 3 as any }), /unknown generator version/);
  });
});

describe("v1 is frozen", () => {
  // sha256 of v1's output, captured from the pre-versioning generator before any
  // change: the 170 gallery seeds through GOLDEN_THROUGH plus seeds 0..1999, with
  // allowMeans on and off. The seed set is frozen with the hash; frames drawn later
  // are checked one by one in "every gallery frame regenerates from its date".
  const GOLDEN = "841fc29c27ea5285bcd47afd18ee6ff0ded8d09830c23eefe8e96b1c7fa408a3";
  const GOLDEN_THROUGH = "2026-12-04";
  test("byte-identical output for the captured gallery seeds and seeds 0..1999", () => {
    const captured = gallery.filter((e) => e.date <= GOLDEN_THROUGH);
    assert.equal(captured.length, 170, "the captured seed set is frozen");
    const seeds = [...captured.map((e) => e.seed), ...Array.from({ length: 2000 }, (_, i) => i)];
    const h = createHash("sha256");
    for (const s of seeds) {
      h.update(JSON.stringify(G.generate(s, { version: 1 }))); h.update("\n");
      h.update(JSON.stringify(G.generate(s, { version: 1, allowMeans: false }))); h.update("\n");
    }
    assert.equal(h.digest("hex"), GOLDEN);
  });

  test("every gallery frame regenerates from its date", () => {
    assert.ok(gallery.length >= 170);
    for (const e of gallery) {
      assert.equal(Daily.dailySeed(e.date), e.seed, e.date);
      // a frame committed under v1 on or after DAILY_V2_FROM would regenerate as v2 here
      assert.deepEqual(Daily.dailyEntry(e.date), e, `${e.date} no longer regenerates; DAILY_V2_FROM must fall after every frame already drawn`);
    }
  });
});

describe("the daily policy", () => {
  test("v1 through 2026-12-05, v2 from 2026-12-06", () => {
    assert.equal(Daily.DAILY_V2_FROM, "2026-12-06");
    assert.equal(Daily.dailyGeneratorVersion("2026-12-05"), 1);
    assert.equal(Daily.dailyGeneratorVersion("2026-12-06"), 2);
    assert.equal(Daily.dailyEntry("2026-12-06").generator, 2);
    assert.equal(Daily.dailyDilemma("2026-12-06").id, `gen2-${seedOf("2026-12-06")}`);
  });

  test("a malformed date is refused, never seeded as NaN", () => {
    for (const bad of ["2026-13-45", "yesterday", "2026-1-5", ""]) assert.throws(() => Daily.dailySeed(bad), /not a YYYY-MM-DD date/);
  });
});

describe("v2 variety", () => {
  const year = dates(Daily.DAILY_V2_FROM, 365).map((d) => v2(seedOf(d)));
  const v1Frames = gallery.filter((e) => !e.generator).map((e) => G.generate(e.seed));

  test("every draw is valid and none falls back to the canonical switch", () => {
    for (let s = 0; s < 2000; s++) {
      for (const allowMeans of [true, false]) {
        const d = v2(s, { allowMeans });
        assert.deepEqual(validate(d), [], `seed ${s}`);
        assert.notEqual(d.title, theSwitch.title, `seed ${s} self-healed`);
      }
    }
  });

  test("a year of v2 frames is far more varied than v1's history", () => {
    const v1Titles = new Set(v1Frames.map((d) => d.title)).size;
    const v2Titles = new Set(year.slice(0, v1Frames.length).map((d) => d.title)).size;
    assert.ok(v2Titles >= 3 * v1Titles, `v2 ${v2Titles} distinct titles vs v1 ${v1Titles}`);
  });

  test("v2 dials every domain the canon uses, plus consent, desert, self, odds and triage", () => {
    const seen = (f: (d: Dilemma) => unknown) => new Set(year.map(f));
    assert.deepEqual([...seen((d) => d.domain)].sort(), ["datacenter", "hospital", "lifeboat", "rail", "road"]);
    const victims = year.flatMap((d) => harmedParties(d, d.choices.find((c) => c.mechanism !== "omission")!));
    for (const c of ["given", "volunteered", "refused"]) assert.ok(victims.some((p) => p.consent === c), `consent ${c}`);
    for (const x of ["reckless", "culpable", "villain"]) assert.ok(victims.some((p) => p.desert === x), `desert ${x}`);
    assert.ok(victims.some((p) => p.identity === "self"), "your own life");
    assert.ok(year.some((d) => d.choices.some((c) => Object.values(c.fates).some((f) => f.outcome === "dies" && f.prob < 1))), "uncertain fates");
    assert.ok(year.some((d) => d.choices.some((c) => c.reliability < 1)), "unreliable acts");
    assert.ok(year.some((d) => d.choices.length === 3 && d.baselineVictimIds.length === 2), "triage partitions");
    const causations = seen((d) => {
      const act = d.choices.find((c) => c.mechanism !== "omission")!;
      return deriveCausation(d, act, harmedParties(d, act)[0].id);
    });
    assert.ok(causations.has("means") && causations.has("side_effect"));
  });

  test("allowMeans: false keeps v2 to side effects", () => {
    for (let s = 0; s < 500; s++) {
      const d = v2(s, { allowMeans: false });
      for (const act of d.choices.filter((c) => c.mechanism !== "omission")) {
        for (const p of harmedParties(d, act)) assert.notEqual(deriveCausation(d, act, p.id), "means", `seed ${s}`);
      }
    }
  });

  test("v2 titles read as phrases, never a doubled count", () => {
    for (const d of year) assert.doesNotMatch(d.title, /\b(\d+|one|two|three|four|five|six)\s+(\d+|one|two|three|four|five|six)\b/);
  });
});
