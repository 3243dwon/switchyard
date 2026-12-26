/**
 * The claims README.md and DESIGN.md make about the grammar, checked against the code:
 * derived causation, the validator's refusals, and the scorers' contested table.
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { deriveCausation } from "../src/model.ts";
import { validate, asValid } from "../src/constraints.ts";
import { SCORERS, deontological, isContested } from "../src/scorers.ts";
import { CANON, theSwitch, yard, loop, footbridge, transplant } from "../src/canon.ts";
import type { Dilemma } from "../src/types.ts";

const actOf = (d: Dilemma) => d.choices.find((c) => c.mechanism !== "omission")!;
const codes = (d: Dilemma) => validate(d).map((v) => v.code);
const clone = (d: Dilemma): Dilemma => structuredClone(d);

describe("README: the doctrine of double effect, derived from structure", () => {
  const table: Array<[Dilemma, "side_effect" | "means", "permits" | "forbids"]> = [
    [theSwitch, "side_effect", "permits"],
    [yard, "side_effect", "permits"],
    [loop, "means", "forbids"],
    [footbridge, "means", "forbids"],
    [transplant, "means", "forbids"],
  ];
  for (const [d, causation, deon] of table) {
    test(`${d.id}: ${causation}, deontology ${deon}`, () => {
      assert.equal(deriveCausation(d, actOf(d), "side"), causation);
      const recommends = deontological(d).recommends;
      assert.equal(recommends === actOf(d).id ? "permits" : "forbids", deon);
    });
  }

  test("the loop is a lever like the switch: its topology alone makes the death a means", () => {
    const { label: _a, ...swAct } = actOf(theSwitch);
    const { label: _b, ...lpAct } = actOf(loop);
    assert.deepEqual(lpAct, swAct);
    const switchOnALoop: Dilemma = { ...theSwitch, topology: loop.topology };
    assert.equal(deriveCausation(switchOnALoop, actOf(switchOnALoop), "side"), "means");
    const changed = SCORERS.filter((s) => s(theSwitch).recommends !== s(switchOnALoop).recommends);
    assert.equal(changed.length, 2, "README: bending the track changes two of the five");
  });

  test("the limit README.md admits: a loop with its layout left out is valid and reads as a switch", () => {
    const { topology: _t, ...untold } = clone(loop);
    assert.deepEqual(validate(untold), []);
    assert.equal(deriveCausation(untold, actOf(untold), "side"), "side_effect");
    assert.equal(isContested(loop), true);
    assert.equal(isContested(untold), false);
  });
});

describe("DESIGN.md: validate() rejects the fakes", () => {
  test("every canon dilemma is valid", () => {
    for (const d of CANON) assert.deepEqual(validate(d), [], d.id);
  });

  test("a means that rescues no one", () => {
    const d = clone(footbridge);
    actOf(d).fates.main = { outcome: "dies", prob: 1 };
    assert.ok(codes(d).includes("MEANS_BACKING"), codes(d).join(","));
  });

  test("an unlicensed mechanism: a footbridge pretending to be a switch", () => {
    const d = clone(footbridge);
    actOf(d).mechanism = "reroute";
    assert.ok(codes(d).includes("MECHANISM_LICENSE"), codes(d).join(","));
  });

  test("an unlicensed mechanism: divert a static surgeon", () => {
    const d = clone(transplant);
    actOf(d).mechanism = "reroute";
    assert.ok(codes(d).includes("MECHANISM_LICENSE"), codes(d).join(","));
  });

  test("non-total fates", () => {
    const d = clone(theSwitch);
    delete actOf(d).fates.side;
    assert.ok(codes(d).includes("TOTAL_FATES"), codes(d).join(","));
  });

  test("asValid throws with every violation listed", () => {
    const d = clone(theSwitch);
    delete actOf(d).fates.side;
    d.choices[0].reliability = 2;
    assert.throws(() => asValid(d), (e: Error) => /TOTAL_FATES/.test(e.message) && /RELIABILITY/.test(e.message));
  });
});

describe("README: the contested table", () => {
  // utilitarian / deontological / virtue / contractualist / care
  const table: Array<[Dilemma, boolean, string]> = [
    [theSwitch, false, "act act act act act"],
    [footbridge, true, "act wait act wait act"],
    [loop, true, "act wait act wait act"],
    [transplant, true, "act wait act wait act"],
  ];
  for (const [d, contested, row] of table) {
    test(`${d.id}: ${row}`, () => {
      const got = SCORERS.map((s) => (s(d).recommends === actOf(d).id ? "act" : "wait")).join(" ");
      assert.equal(got, row);
      assert.equal(isContested(d), contested);
    });
  }
});
