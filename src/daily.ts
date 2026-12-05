/**
 * The daily dilemma — one per date, reproducible forever.
 *
 * A date picks its seed and its generator version. Versions are frozen, so the
 * gallery can adopt a new generator without changing a single past frame: every
 * date before DAILY_V2_FROM stays on v1, every date from it on uses v2.
 * scripts/gallery.ts and the gallery regeneration test both go through here.
 */

import type { ValidDilemma } from "./types.ts";
import { generate } from "./generate.ts";
import type { GeneratorVersion } from "./generate.ts";
import { asValid } from "./constraints.ts";
import { harmedParties, deriveCausation, expectedDeaths } from "./model.ts";
import { scoreAll } from "./scorers.ts";

/** the first gallery date drawn from generator v2. It must fall after every frame
 *  already committed: the bot drew 2026-12-05 with v1 before v2 merged, so v2
 *  starts the day after. test/generate.test.ts fails if a committed frame stops
 *  regenerating, which is what moving this onto a drawn date would do. */
export const DAILY_V2_FROM = "2026-12-06";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
function checkDate(date: string): string {
  if (!DATE.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) throw new Error(`daily: '${date}' is not a YYYY-MM-DD date`);
  return date;
}

/** 2026-06-24 → 20260624 */
export const dailySeed = (date: string): number => Number(checkDate(date).replaceAll("-", "")) >>> 0;

export const dailyGeneratorVersion = (date: string): GeneratorVersion => (checkDate(date) < DAILY_V2_FROM ? 1 : 2);

export function dailyDilemma(date: string): ValidDilemma {
  return asValid(generate(dailySeed(date), { version: dailyGeneratorVersion(date) }));
}

/** one row of gallery/index.json */
export interface DailyEntry {
  date: string;
  seed: number;
  title: string;
  mechanism: string;
  causation: string;
  ed: number;
  split: string;
  /** present from v2 on; absent means v1 */
  generator?: GeneratorVersion;
}

export function dailyEntry(date: string, d: ValidDilemma = dailyDilemma(date)): DailyEntry {
  const act = d.choices.find((c) => c.mechanism !== "omission")!;
  const victim = harmedParties(d, act)[0];
  const causation = deriveCausation(d, act, victim.id);
  const split = new Set(scoreAll(d).map((v) => v.recommends)).size > 1 ? "contested" : "unanimous";
  const version = dailyGeneratorVersion(date);
  return {
    date, seed: dailySeed(date), title: d.title, mechanism: act.mechanism, causation,
    ed: +expectedDeaths(d, act).toFixed(2), split,
    ...(version === 1 ? {} : { generator: version }),
  };
}
