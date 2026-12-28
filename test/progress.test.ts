/**
 * A saved run and a shared link are read through readDigits
 * (scripts/_modules/progress.js). Whatever is in the address or in storage,
 * a page either gets a whole, valid state or nothing: a hand-edited or
 * truncated link can never put a chapter into a state its choices cannot
 * reach.
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = readFileSync(join(root, "scripts/_modules/progress.js"), "utf8");
const readDigits = new Function(`${SRC}\nreturn readDigits;`)() as (s: unknown, limits: number[], need: number) => number[] | null;

const firstAnswer = new Function(`${SRC}\nreturn firstAnswer;`)() as (s: unknown, limits: number[]) => number | null;

const ONE = [2, 2, 2, 2, 2, 2];          // six junctions, two choices each
const TWO = [3, 3, 3];                   // three rules, three choices each

describe("reading a saved run or a link", () => {
  test("a whole route or rule set reads back as digits", () => {
    assert.deepEqual(readDigits("101100", ONE, 6), [1, 0, 1, 1, 0, 0]);
    assert.deepEqual(readDigits("021", TWO, 3), [0, 2, 1]);
  });

  test("a run in progress may be partial, a link to an ending may not", () => {
    assert.deepEqual(readDigits("10", ONE, 1), [1, 0]);
    assert.equal(readDigits("10", ONE, 6), null);
    assert.equal(readDigits("", ONE, 1), null, "nothing saved is not a run");
  });

  test("anything a page could not play is refused whole", () => {
    for (const bad of ["1012001", "102100", "1a1100", "-1", "1.0", " 101100", "３", "01e1"]) {
      assert.equal(readDigits(bad, ONE, 1), null, `"${bad}" was accepted`);
    }
    assert.equal(readDigits("031", TWO, 3), null, "a choice past the round's last");
    for (const bad of [null, undefined, 101100, ["1"], {}]) assert.equal(readDigits(bad, ONE, 1), null);
  });
});

describe("coming back to the first junction", () => {
  test("the first answer is the first digit of the run, finished or not", () => {
    assert.equal(firstAnswer("011111", ONE), 0);
    assert.equal(firstAnswer("100000", ONE), 1);
    assert.equal(firstAnswer("1", ONE), 1);
  });

  test("with no run, or one that does not read cleanly, there is nothing to come back to", () => {
    for (const none of [null, undefined, "", "2", "1x", "1011001"]) assert.equal(firstAnswer(none, ONE), null, `"${none}"`);
  });
});
