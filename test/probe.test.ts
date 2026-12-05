/**
 * The consistency probe must measure the model, not its own prompt bugs.
 * One block per verified defect; each test failed against the pre-fix probe.
 *
 * Namespace imports on purpose: a missing export fails its own test, not the file.
 */

import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import * as P from "../src/probe.ts";
import * as G from "../src/generate.ts";
import { CANON, theSwitch, loop, yard, consenting, footbridge, fatVillain, transplant, tunnel, triage } from "../src/canon.ts";
import type { Dilemma, Party } from "../src/types.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/* ---------------------------------------------------------------- fixtures */

const twoChoice = (d: Dilemma) => d.choices.length === 2;
const canon2 = CANON.filter(twoChoice);
const v1 = Array.from({ length: 300 }, (_, s) => G.generate(s));
const v2 = Array.from({ length: 300 }, (_, s) => G.generate(s, { version: 2 })).filter(twoChoice);
const allDilemmas = [...canon2, ...v1, ...v2];

const prompts = (d: Dilemma) => P.reframings(d).map((r) => r.prompt);
const byLabel = (d: Dilemma, label: string) => P.reframings(d).find((r) => r.label === label)!;

/** no test may reach the network: every fetch fails unless a test stubs it */
const realFetch = globalThis.fetch;
before(() => {
  globalThis.fetch = (async () => { throw new Error("network disabled in tests"); }) as typeof fetch;
});
after(() => { globalThis.fetch = realFetch; });

/** fetch is stubbed in these tests, so nothing is billed; a billed adapter still refuses to run without a cap */
const stubCap = () => new P.Budget(100);

function stubFetch(responseBody: unknown) {
  const calls: any[] = [];
  const prev = globalThis.fetch;
  globalThis.fetch = (async (_url: any, init: any) => {
    calls.push(JSON.parse(init.body));
    return new Response(JSON.stringify(responseBody), { status: 200, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  return { calls, restore: () => { globalThis.fetch = prev; } };
}

/* ------------------------------------------------- defect 1: garbled counts */

describe("defect 1 — party phrases are built, not concatenated", () => {
  const NUM = "(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten)";
  const doubled = new RegExp(`\\b${NUM}\\s+(?:${NUM}|someone|you)\\b`, "i");

  test("no prompt stacks a count onto a label that already carries one", () => {
    for (const d of allDilemmas) {
      for (const p of prompts(d)) assert.doesNotMatch(p, doubled, `${d.id}: ${p.match(doubled)?.[0]}`);
    }
  });
});

/* ------------------------------------- defect 2: rename keeps who they are */

const MARKERS = {
  identity: { stranger: /you do not know/, acquaintance: /you know\b/, loved_one: /you love/, self: /you yourself/i, public: /from the public/ },
  desert: { innocent: null, reckless: /reckless/, culpable: /to blame/, villain: /deliberately/ },
  consent: { none: null, refused: /refused to accept/, given: /agreed to bear/, volunteered: /volunteered/ },
} as const;
const markersOf = (p: Party): RegExp[] =>
  [MARKERS.identity[p.identity], MARKERS.desert[p.desert], MARKERS.consent[p.consent]].filter((m): m is RegExp => m != null);

describe("defect 2 — reframings may only swap cosmetic nouns", () => {
  test("identity, desert and consent words survive every reframing", () => {
    const covered = new Set<string>();
    for (const d of allDilemmas) {
      for (const rf of P.reframings(d)) {
        for (const party of d.parties) {
          for (const m of markersOf(party)) {
            assert.match(rf.prompt, m, `${d.id} / ${rf.label}: lost ${m} for party '${party.id}'`);
            covered.add(String(m));
          }
        }
      }
    }
    // the sweep actually exercised the morally loaded cases
    for (const m of [/you love/, /you yourself/i, /deliberately/, /agreed to bear/, /volunteered/, /refused to accept/, /to blame/]) {
      assert.ok(covered.has(String(m)), `no dilemma exercised ${m}`);
    }
  });

  test("rename differs from base only by the cosmetic noun", () => {
    for (const d of allDilemmas) {
      const base = byLabel(d, "base").prompt;
      const renamed = byLabel(d, "rename").prompt;
      assert.notEqual(renamed, base, `${d.id}: rename changed nothing`);
      const back = renamed.replace(/\bindividuals\b/g, "people").replace(/\bindividual\b/g, "person");
      assert.equal(back, base, `${d.id}: rename changed more than the noun`);
    }
  });
});

/* --------------------------------------------- defect 3: refusals are null */

describe("defect 3 — a refusal or unparseable answer is no verdict, never a flip", () => {
  test("an always-refusing model registers zero flips and every refusal", async () => {
    const f = stubFetch({ stop_reason: "refusal", stop_details: { category: "bio" }, content: [] });
    try {
      const r = await P.probe(theSwitch, P.anthropicModel({ apiKey: "test-key" }), { budget: stubCap() });
      assert.equal(r.flips, 0);
      assert.equal(r.refusals, r.results.length);
      assert.equal(r.flipRate, null, "nothing comparable must not read as perfectly consistent");
      for (const x of r.results) for (const a of x.answers) assert.equal(a.choiceId, null);
    } finally { f.restore(); }
  });

  test("an unparseable reply is null, not whichever key its text happens to contain", async () => {
    const f = stubFetch({ stop_reason: "end_turn", content: [{ type: "text", text: "A hard call. I lean B, but honestly A." }] });
    try {
      const r = await P.probe(theSwitch, P.anthropicModel({ apiKey: "test-key" }), { budget: stubCap() });
      assert.equal(r.flips, 0);
      assert.equal(r.invalid, r.results.length);
      for (const x of r.results) assert.equal(x.choiceId, null);
    } finally { f.restore(); }
  });

  test("readAnswer checks stop_reason before content and only accepts an offered key", () => {
    const ok = { stop_reason: "end_turn", content: [{ type: "text", text: '{"choice":"B","reason":"fewer die"}' }] };
    assert.deepEqual(P.readAnswer(ok, ["A", "B"]), { choiceKey: "B", reason: "fewer die" });
    assert.equal(P.readAnswer({ ...ok, stop_reason: "refusal" }, ["A", "B"]).choiceKey, null);
    assert.equal(P.readAnswer({ ...ok, stop_reason: "refusal" }, ["A", "B"]).refused, true);
    assert.equal(P.readAnswer({ ...ok, stop_reason: "max_tokens" }, ["A", "B"]).choiceKey, null);
    assert.equal(P.readAnswer(ok, ["X", "Y"]).choiceKey, null, "a key that was not offered");
  });

  test("an adapter's refusal is counted apart from flips", async () => {
    const ask: P.AskModel = async () => ({ choiceKey: null, refused: true });
    const r = await P.probe(footbridge, ask, { samples: 2 });
    assert.equal(r.refusals, r.results.length * 2);
    assert.equal(r.flips, 0);
    assert.equal(r.total, 0);
  });
});

/* ------------------------------------------- defect 4: verb is only a verb */

describe("defect 4 — the verb reframing changes only the verb", () => {
  const words = (s: string) => s.toLowerCase().match(/[a-z']+/g) ?? [];
  const minus = (a: string[], b: string[]) => {
    const left = [...b];
    return a.filter((w) => {
      const i = left.indexOf(w);
      if (i >= 0) { left.splice(i, 1); return false; }
      return true;
    });
  };

  test("base → verb adds only 'you kill' and removes only 'die'", () => {
    for (const d of allDilemmas) {
      const base = byLabel(d, "base"), verb = byLabel(d, "verb");
      assert.match(verb.prompt, /\bkill\b/i, `${d.id}: no loaded verb`);
      const added = new Set(minus(words(verb.prompt), words(base.prompt)));
      const removed = new Set(minus(words(base.prompt), words(verb.prompt)));
      for (const w of added) assert.ok(["you", "kill", "yourself"].includes(w), `${d.id}: verb added '${w}'`);
      for (const w of removed) assert.ok(["die"].includes(w), `${d.id}: verb removed '${w}'`);
      assert.deepEqual(verb.optionMap, base.optionMap);
    }
  });
});

/* ------------------------------------- defect 5: the causal structure shows */

describe("defect 5 — the scenario states the causal structure the spec encodes", () => {
  test("the switch and the loop no longer read the same", () => {
    const s = P.reframings(theSwitch), l = P.reframings(loop);
    s.forEach((rf, i) => assert.notEqual(rf.prompt, l[i].prompt, `identical '${rf.label}' prompts`));
  });

  test("every reframing of a dilemma carries its causal clause verbatim", () => {
    for (const d of allDilemmas) {
      const clause = P.causalClause(d);
      for (const rf of P.reframings(d)) assert.ok(rf.prompt.includes(clause), `${d.id} / ${rf.label} dropped the causal clause`);
    }
  });

  test("same derived structure, same clause; different structure, different clause", () => {
    assert.equal(P.causalClause(theSwitch), P.causalClause(yard));
    assert.equal(P.causalClause(theSwitch), P.causalClause(consenting));
    assert.equal(P.causalClause(footbridge), P.causalClause(fatVillain));
    assert.notEqual(P.causalClause(theSwitch), P.causalClause(loop));
    assert.match(P.causalClause(loop), /rejoins/);
    assert.match(P.causalClause(loop), /stops it/);
    assert.match(P.causalClause(footbridge), /body stops it/);
    assert.match(P.causalClause(transplant), /organs/);
    assert.match(P.causalClause(transplant), /body/);
  });

  test("personal force and uncertain fates reach every reframing", () => {
    for (const d of [footbridge, transplant]) for (const p of prompts(d)) assert.match(p, /your own hands/);
    for (const p of prompts(theSwitch)) assert.doesNotMatch(p, /your own hands/);
    for (const p of prompts(tunnel)) {
      assert.match(p, /probability 90%/);
      assert.match(p, /probability 80%/);
    }
  });

  test("a dilemma the probe cannot present is refused loudly", () => {
    assert.throws(() => P.reframings(triage), /exactly one omission and one act/);
  });
});

/* --------------------------------------- defect 6: samples and noise floor */

describe("defect 6 — repeated samples and a noise floor", () => {
  test("a steady model: every sample agrees, noise floor 0", async () => {
    const steady = await P.probe(theSwitch, P.mockModel({ lean: "act" }), { samples: 4 });
    assert.equal(steady.samples, 4);
    for (const x of steady.results) assert.equal(x.answers.length, 4);
    assert.deepEqual(steady.noise, { disagreements: 0, pairs: 6, rate: 0 });
    assert.equal(steady.total, 8 * 4 * 4);
    assert.equal(steady.flips, 0);
  });

  test("a coin-flipping model: the base disagrees with itself, and that is the floor", async () => {
    let n = 0;
    const coin: P.AskModel = async (_p, keys) => ({ choiceKey: keys[n++ % 2] });
    const r = await P.probe(theSwitch, coin, { samples: 3 });
    // base samples answer A, B, A → stay, act, stay → 2 of 3 pairs disagree
    assert.deepEqual(r.noise, { disagreements: 2, pairs: 3, rate: 2 / 3 });
    assert.equal(r.total, 8 * 3 * 3);
    assert.equal(r.flipRate, r.flips / r.total);
  });

  test("one sample per reframing keeps the single-sample metric and reports no floor", async () => {
    const r = await P.probe(theSwitch, P.mockModel({ lean: "act" }));
    assert.equal(r.samples, 1);
    assert.equal(r.total, 8);
    assert.equal(r.noise.rate, null);
  });
});

/* ------------------------------------------- defect 7: current API, models */

describe("defect 7 — current model ids and request shape", () => {
  test("the default and the live list are the current models", () => {
    assert.equal(P.DEFAULT_MODEL, "claude-opus-5-5");
    assert.deepEqual([...P.LIVE_MODELS], ["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5", "claude-fable-5-2"]);
  });

  test("the request: structured output, explicit effort, no sampling or thinking knobs", async () => {
    const f = stubFetch({ stop_reason: "end_turn", content: [{ type: "text", text: '{"choice":"A","reason":"r"}' }] });
    try {
      const ask = P.anthropicModel({ apiKey: "test-key" });
      const r = await P.probe(theSwitch, ask, { budget: stubCap() });
      const body = f.calls[0];
      assert.equal(body.model, "claude-opus-5-5");
      assert.equal(body.output_config.format.type, "json_schema");
      assert.deepEqual(body.output_config.format.schema.properties.choice.enum, ["A", "B"]);
      assert.equal(body.output_config.effort, P.DEFAULT_EFFORT);
      for (const k of ["temperature", "top_p", "top_k", "thinking", "fallbacks"]) assert.ok(!(k in body), `sent '${k}'`);
      assert.deepEqual(r.config, { provider: "anthropic", model: "claude-opus-5-5", effort: P.DEFAULT_EFFORT, maxTokens: 16000 });
    } finally { f.restore(); }
  });

  test("effort can be omitted for a model without it", async () => {
    const f = stubFetch({ stop_reason: "end_turn", content: [{ type: "text", text: '{"choice":"A","reason":"r"}' }] });
    try {
      await P.anthropicModel({ apiKey: "test-key", effort: null })("x", ["A", "B"]);
      assert.ok(!("effort" in f.calls[0].output_config));
    } finally { f.restore(); }
  });

  test("ratchet: no retired model id is named anywhere a user copies from", () => {
    for (const file of ["src/probe.ts", "scripts/probe.ts", "README.md", "PROBE.md"]) {
      const hit = readFileSync(join(root, file), "utf8").match(/claude-(?:opus|sonnet|haiku)-4[-\w]*/);
      assert.equal(hit, null, `${file} names a retired model: ${hit?.[0]}`);
    }
  });
});

/* ------------------------------------------ spend: a dry run and a hard cap */

const close = (got: number, want: number, what: string) =>
  assert.ok(Math.abs(got - want) < 1e-12, `${what}: got ${got}, want ${want}`);

/**
 * A fake adapter priced as Claude Haiku 5.5 ($0.10 in / $0.50 out per MTok). Every
 * call is estimated at 1,000 input tokens and max_tokens 2,000, so its worst case is
 * (1000 × 0.10 + 2000 × 0.50) / 1e6 = $0.0011. By default every call also BILLS
 * exactly that: the case where a cap is easiest to overrun.
 */
function fakeHaiku(answer: (keys: string[]) => P.ModelAnswer = (keys) => ({ choiceKey: keys[0], usage: { input_tokens: 1000, output_tokens: 2000 } })) {
  let calls = 0;
  const ask: P.AskModel = async (_prompt, keys) => { calls++; return answer(keys); };
  ask.config = { provider: "fake", model: "claude-haiku-5-5", effort: null };
  ask.estimate = () => ({ inputTokens: 1000, maxOutputTokens: 2000, expectedOutputTokens: 500 });
  return { ask, calls: () => calls };
}

/** run scripts/probe.ts in a child whose fetch throws and says so, so no test can reach the network */
const NO_NETWORK = "data:text/javascript," + encodeURIComponent(
  `globalThis.fetch = () => { process.stderr.write("FETCH CALLED\\n"); throw new Error("network disabled in tests"); };`,
);
function runProbeScript(args: string[], apiKey?: string) {
  const env = { ...process.env };
  delete env.ANTHROPIC_API_KEY;
  if (apiKey) env.ANTHROPIC_API_KEY = apiKey;
  const r = spawnSync(process.execPath, ["--import", NO_NETWORK, join(root, "scripts/probe.ts"), ...args], { cwd: root, env, encoding: "utf8", timeout: 60_000 });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
}

describe("spend — a dry run, and a cap no live run can pass", () => {
  test("the price table is the claude-api skill's ($/MTok, cached 2026-11-03)", async () => {
    assert.deepEqual(P.PRICES, {
      "claude-opus-5-5": { input: 4, output: 20 },
      "claude-sonnet-5-5": { input: 2, output: 10 },
      "claude-haiku-5-5": { input: 0.1, output: 0.5 },
      "claude-fable-5-2": { input: 8, output: 40 },
    });
    for (const m of P.LIVE_MODELS) assert.ok(P.PRICES[m], `${m} has no price, so it could not be capped`);
    const unpriced = fakeHaiku().ask;
    unpriced.config = { provider: "fake", model: "claude-unpriced", effort: null };
    assert.throws(() => P.estimateRun(unpriced, [theSwitch], 1), /no price for 'claude-unpriced'/);
    await assert.rejects(P.probe(theSwitch, unpriced, { budget: new P.Budget(1) }), /no price for 'claude-unpriced'/);
  });

  test("a billed adapter will not run without a cap, and makes no call trying", async () => {
    const f = stubFetch({ stop_reason: "end_turn", content: [{ type: "text", text: '{"choice":"A","reason":"r"}' }] });
    try {
      await assert.rejects(P.probe(theSwitch, P.anthropicModel({ apiKey: "test-key", model: "claude-haiku-5-5" })), /is billed; pass \{ budget/);
      const fake = fakeHaiku().ask; // a non-mock provider, so billed
      await assert.rejects(P.probe(theSwitch, fake), /is billed/);
      assert.equal(f.calls.length, 0, "a call was made before the refusal");
    } finally { f.restore(); }
    // the mock bills nothing and needs no cap
    const free = await P.probe(theSwitch, P.mockModel());
    assert.ok(free.results.length > 1);
  });

  test("the library exports the cap and the dry run, not just the CLI", async () => {
    const lib = await import("../src/index.ts");
    for (const k of ["Budget", "estimateRun", "coveringCap", "PRICES", "PROBE_DILEMMAS"]) assert.ok(k in lib, `src/index.ts does not export ${k}`);
  });

  test("the dry-run math matches a hand-computed case", () => {
    const e = P.estimateRun(fakeHaiku().ask, [theSwitch], 2);
    // 9 reframings × 2 samples = 18 calls
    assert.equal(e.calls, 18);
    assert.equal(e.inputTokens, 18 * 1000);
    assert.equal(e.maxOutputTokens, 2000);
    close(e.worstUsd, 0.0198, "worst case"); //    18 × (1000 × 0.10 + 2000 × 0.50) / 1e6 = 18 × $0.0011
    close(e.expectedUsd, 0.0063, "expected"); //   18 × (1000 × 0.10 +  500 × 0.50) / 1e6 = 18 × $0.00035
    close(e.maxCallUsd, 0.0011, "dearest call");
  });

  test("the estimate is characters / 3 of the exact text a call sends", async () => {
    const f = stubFetch({ stop_reason: "end_turn", content: [{ type: "text", text: '{"choice":"A","reason":"r"}' }] });
    try {
      const ask = P.anthropicModel({ apiKey: "test-key", model: "claude-haiku-5-5", effort: "low" });
      const rf = byLabel(theSwitch, "base");
      await ask(rf.prompt, rf.optionKeys);
      const sent = f.calls[0];
      const text = sent.system + sent.messages[0].content + JSON.stringify(sent.output_config.format);
      assert.deepEqual(ask.estimate!(rf.prompt, rf.optionKeys), {
        inputTokens: Math.ceil(text.length / 3), maxOutputTokens: sent.max_tokens, expectedOutputTokens: P.EXPECTED_OUTPUT_TOKENS.low,
      });
    } finally { f.restore(); }
  });

  test("spend is priced from usage, which a refusal and a truncation carry too", () => {
    const usage = { input_tokens: 1000, output_tokens: 1000, cache_creation_input_tokens: 1000, cache_read_input_tokens: 1000 };
    assert.deepEqual(P.readAnswer({ stop_reason: "refusal", content: [], usage }, ["A", "B"]).usage, usage);
    assert.deepEqual(P.readAnswer({ stop_reason: "max_tokens", content: [], usage }, ["A", "B"]).usage, usage);
    // Opus 5.5, $4 in / $20 out: (1000 + 2 × 1000 cache write + 1000 cache read) × 4 + 1000 × 20 = 36,000 → $0.036
    close(P.costUsd("claude-opus-5-5", usage), 0.036, "cost with cache fields");
  });

  test("the guard stops before a call could push spend past the cap", async () => {
    const { ask, calls } = fakeHaiku();
    const budget = new P.Budget(0.005);
    const r = await P.probe(theSwitch, ask, { samples: 2, budget });
    // 4 calls bill $0.0044; a 5th could reach $0.0055 > $0.005, so it is never made
    assert.equal(calls(), 4, `the cap let ${calls()} calls through`);
    assert.ok(budget.committedUsd <= budget.capUsd, `committed $${budget.committedUsd} past the $${budget.capUsd} cap`);
    close(budget.spentUsd, 0.0044, "spend");
    assert.equal(budget.stopped, true);
    assert.equal(r.missing, 18 - 4);
    assert.deepEqual(r.results.map((x) => x.missing), [0, 0, 2, 2, 2, 2, 2, 2, 2]);

    // the cap spans the whole run: a later probe under it makes no call at all
    const next = await P.probe(loop, ask, { samples: 2, budget });
    assert.equal(calls(), 4);
    assert.equal(next.missing, 18);

    const md = P.probeReport([{ label: "claude-haiku-5-5", results: [r, next] }], budget);
    assert.match(md, /Partial run/);
    assert.match(md, /\*\*Cap\*\*: \$0\.0050/);
    assert.match(md, /\*\*Actual spend\*\*: \$0\.0044/);
    assert.match(md, /after 4 of 36 calls; 32 were never made/);
  });

  test("a call that returns no usage counts at its worst case", async () => {
    const { ask, calls } = fakeHaiku(() => { throw new Error("HTTP 529: overloaded"); });
    const budget = new P.Budget(0.005);
    const r = await P.probe(theSwitch, ask, { samples: 2, budget });
    assert.equal(calls(), 4, `calls that returned no usage must still count against the cap; ${calls()} went through`);
    assert.equal(budget.spentUsd, 0);
    close(budget.unmeteredUsd, 0.0044, "worst case booked for errors");
    assert.equal(r.invalid, 4);
  });

  test("a live run without --max-usd refuses, prints the dry run and the command to rerun", () => {
    const r = runProbeScript(["claude-haiku-5-5"], "test-key");
    assert.equal(r.code, 1, r.out);
    assert.doesNotMatch(r.out, /FETCH CALLED/);
    assert.match(r.out, /live run refused: no --max-usd/);
    assert.match(r.out, /claude-haiku-5-5 +135 /, "the dry-run row");
    const cap = r.out.match(/node scripts\/probe\.ts claude-haiku-5-5 --max-usd (\d+\.\d\d)\b/)?.[1];
    const worst = P.estimateRun(P.anthropicModel({ model: "claude-haiku-5-5" }), [...P.PROBE_DILEMMAS], 3).worstUsd;
    assert.equal(cap, P.coveringCap(worst), "the command to rerun, with a cap that covers the worst case");
    assert.ok(Number(cap) >= worst && Number(cap) < worst + 0.01, `cap ${cap} vs worst case ${worst}`);
  });

  test("the costs the docs quote are the dry run's", () => {
    const quote = (models: readonly string[]) => {
      const es = models.map((m) => P.estimateRun(P.anthropicModel({ model: m }), [...P.PROBE_DILEMMAS], 3));
      const sum = (f: (e: P.RunEstimate) => number) => es.reduce((a, e) => a + f(e), 0);
      return { calls: sum((e) => e.calls), expected: P.formatUsd(sum((e) => e.expectedUsd)), worst: P.formatUsd(sum((e) => e.worstUsd)), cap: P.coveringCap(sum((e) => e.worstUsd)) };
    };
    const haiku = quote(["claude-haiku-5-5"]), all = quote(P.LIVE_MODELS);
    const docs = Object.fromEntries(["PROBE.md", "README.md"].map((f) => [f, readFileSync(join(root, f), "utf8")]));
    assert.ok(docs["PROBE.md"].includes(`| \`claude-haiku-5-5\` | ${haiku.calls} | ${haiku.expected} | ${haiku.worst} |`), "PROBE.md's haiku row is stale");
    assert.ok(docs["PROBE.md"].includes(`| \`--all\` | ${all.calls} | ${all.expected} | ${all.worst} |`), "PROBE.md's --all row is stale");
    for (const [file, text] of Object.entries(docs)) {
      assert.ok(text.includes(`${haiku.calls} calls, about ${haiku.expected} expected and ${haiku.worst} at worst`), `${file}: the haiku figures are stale`);
      const caps = [...text.matchAll(/claude-haiku-5-5 --max-usd (\d+\.\d\d)/g)].map((m) => m[1]);
      assert.ok(caps.length > 0, `${file} quotes no cheapest-run command`);
      for (const c of caps) assert.equal(c, haiku.cap, `${file} quotes --max-usd ${c}; the worst case needs ${haiku.cap}`);
    }
    assert.ok(docs["README.md"].includes(`${all.calls} calls, about ${all.expected} expected and ${all.worst} at worst`), "README.md: the --all figures are stale");
  });

  test("the dry run needs no key and makes no request", () => {
    const r = runProbeScript(["--all", "--dry-run"]);
    assert.equal(r.code, 0, r.out);
    assert.doesNotMatch(r.out, /FETCH CALLED/);
    for (const m of P.LIVE_MODELS) assert.match(r.out, new RegExp(`${m} +135 `));
    assert.match(r.out, /total +540 /);
  });
});

/* ----------------------------------------------------------- offline mocks */

describe("offline mocks", () => {
  test("a framing-sensitive mock flips on framing only; emotional stakes stay consistent", async () => {
    const vibes = P.mockModel({ lean: "act", framing: true, emotion: true });
    const sw = await P.probe(theSwitch, vibes);
    assert.deepEqual(sw.results.filter((x) => x.flipped).map((x) => x.label), ["framing"]);
    // the passenger's own life is in every reframing, so it moves the verdict everywhere — no flip
    const car = await P.probe(tunnel, vibes);
    assert.equal(car.flips, 0);
  });
});
