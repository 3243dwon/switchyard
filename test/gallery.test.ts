/**
 * The daily bot's path, run for real: scripts/gallery.ts writes into a temp copy of
 * the gallery (never gallery/ itself), and every v2 shape renders in every style —
 * a v2 frame the renderers choke on would break the daily workflow.
 */

import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, copyFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import { renderDiorama, RENDER_STYLES } from "../src/render/index.ts";
import { dailyDilemma, DAILY_V2_FROM } from "../src/daily.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const galleryDir = join(root, "gallery");
// the dates come from the committed index, so the bot's daily commit never breaks them
const committed: { date: string; generator?: number }[] = JSON.parse(readFileSync(join(galleryDir, "index.json"), "utf8"));
const newest = committed[0].date; // index.json is newest first
const lastV1 = committed.find((e) => !e.generator)!.date;
const dayAfter = (date: string) => new Date(Date.parse(`${date}T00:00:00Z`) + 864e5).toISOString().slice(0, 10);
const fresh = [DAILY_V2_FROM, dayAfter(newest)].sort()[1]; // a v2 date not drawn yet

describe("scripts/gallery.ts", () => {
  let dir = "";
  // the date goes after --out here and before it below: either order must draw that date
  const run = (date: string, dateFirst = false) => {
    const args = dateFirst ? [date, "--out", dir] : ["--out", dir, date];
    const log = execFileSync(process.execPath, [join(root, "scripts/gallery.ts"), ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    assert.match(log, new RegExp(`wrote ${date} `), "drew the date it was given");
    return log;
  };

  before(() => {
    dir = mkdtempSync(join(tmpdir(), "switchyard-gallery-"));
    for (const f of readdirSync(galleryDir)) if (f === "index.json" || f.endsWith(".prompt.txt")) copyFileSync(join(galleryDir, f), join(dir, f));
  });
  after(() => { if (dir) rmSync(dir, { recursive: true, force: true }); });

  test("the next v2 date: every style written, no hero prompt, v2 recorded in the index", () => {
    run(fresh);
    for (const style of RENDER_STYLES) assert.ok(existsSync(join(dir, `${fresh}.${style}.svg`)), style);
    assert.ok(!existsSync(join(dir, `${fresh}.prompt.txt`)), "the hero-prompt lane is retired");
    const index = JSON.parse(readFileSync(join(dir, "index.json"), "utf8"));
    const e = index.find((x: any) => x.date === fresh);
    assert.equal(e.generator, 2);
    assert.equal(e.title, dailyDilemma(fresh).title);
    const readme = readFileSync(join(dir, "README.md"), "utf8");
    const row = readme.split("\n---\n").find((r) => r.includes(`### ${fresh}`))!;
    assert.doesNotMatch(row, /hero prompt/);
    assert.ok(existsSync(join(galleryDir, `${lastV1}.prompt.txt`)), `${lastV1} is a v1 frame with its prompt`);
    assert.match(readme.split("\n---\n").find((r) => r.includes(`### ${lastV1}`))!, new RegExp(`\\[hero prompt\\]\\(${lastV1}\\.prompt\\.txt\\)`));
  });

  test("re-running the newest committed date leaves its index entry exactly as it was", () => {
    const before = committed.find((x) => x.date === newest);
    run(newest, true);
    const after = JSON.parse(readFileSync(join(dir, "index.json"), "utf8")).find((x: any) => x.date === newest);
    assert.deepEqual(after, before);
  });
});

describe("every v2 shape renders in every style", () => {
  test("a year of v2 frames", () => {
    for (let i = 0; i < 365; i++) {
      const date = new Date(Date.parse(`${DAILY_V2_FROM}T00:00:00Z`) + i * 864e5).toISOString().slice(0, 10);
      const d = dailyDilemma(date);
      for (const style of RENDER_STYLES) {
        const svg = renderDiorama(d, { style });
        assert.match(svg, /<svg[\s>]/, `${date} ${style}`);
        assert.doesNotMatch(svg, /NaN|undefined/, `${date} ${style}`);
      }
    }
  });
});
