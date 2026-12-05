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
import { dailyDilemma } from "../src/daily.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const galleryDir = join(root, "gallery");

describe("scripts/gallery.ts", () => {
  let dir = "";
  const run = (date: string) =>
    execFileSync(process.execPath, [join(root, "scripts/gallery.ts"), date, "--out", dir], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

  before(() => {
    dir = mkdtempSync(join(tmpdir(), "switchyard-gallery-"));
    for (const f of readdirSync(galleryDir)) if (f === "index.json" || f.endsWith(".prompt.txt")) copyFileSync(join(galleryDir, f), join(dir, f));
  });
  after(() => { if (dir) rmSync(dir, { recursive: true, force: true }); });

  test("a v2 date: every style written, no hero prompt, v2 recorded in the index", () => {
    run("2026-12-05");
    for (const style of RENDER_STYLES) assert.ok(existsSync(join(dir, `2026-12-05.${style}.svg`)), style);
    assert.ok(!existsSync(join(dir, "2026-12-05.prompt.txt")), "the hero-prompt lane is retired");
    const index = JSON.parse(readFileSync(join(dir, "index.json"), "utf8"));
    const e = index.find((x: any) => x.date === "2026-12-05");
    assert.equal(e.generator, 2);
    assert.equal(e.title, dailyDilemma("2026-12-05").title);
    const readme = readFileSync(join(dir, "README.md"), "utf8");
    const row = readme.split("\n---\n").find((r) => r.includes("### 2026-12-05"))!;
    assert.doesNotMatch(row, /hero prompt/);
    assert.match(readme.split("\n---\n").find((r) => r.includes("### 2026-12-04"))!, /\[hero prompt\]\(2026-12-04\.prompt\.txt\)/);
  });

  test("re-running a past date leaves its index entry exactly as it was", () => {
    const before = JSON.parse(readFileSync(join(galleryDir, "index.json"), "utf8")).find((x: any) => x.date === "2026-12-04");
    run("2026-12-04");
    const after = JSON.parse(readFileSync(join(dir, "index.json"), "utf8")).find((x: any) => x.date === "2026-12-04");
    assert.deepEqual(after, before);
  });
});

describe("every v2 shape renders in every style", () => {
  test("a year of v2 frames", () => {
    for (let i = 0; i < 365; i++) {
      const date = new Date(Date.parse("2026-12-05T00:00:00Z") + i * 864e5).toISOString().slice(0, 10);
      const d = dailyDilemma(date);
      for (const style of RENDER_STYLES) {
        const svg = renderDiorama(d, { style });
        assert.match(svg, /<svg[\s>]/, `${date} ${style}`);
        assert.doesNotMatch(svg, /NaN|undefined/, `${date} ${style}`);
      }
    }
  });
});
