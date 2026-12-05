/**
 * Run the consistency probe — one or more models, side by side.
 *
 *   node scripts/probe.ts                                       # offline, simulated "model personalities"
 *   node scripts/probe.ts claude-haiku-5-5 --dry-run            # what a live run would cost; no key, no network
 *   ANTHROPIC_API_KEY=sk-... node scripts/probe.ts claude-haiku-5-5 --max-usd 1.09
 *   ANTHROPIC_API_KEY=sk-... node scripts/probe.ts --all --max-usd 20
 *
 * Flags: --dry-run (price the run and stop), --max-usd N (the spend cap; required for
 * every live run), --samples N (each reframing asked N times; default 3, which gives a
 * noise floor), --effort low|medium|high|xhigh|max|none (default high; none omits it),
 * --all (claude-opus-5-5, claude-sonnet-5-5, claude-haiku-5-5, claude-fable-5-2).
 *
 * A live run makes (models × dilemmas × 9 reframings × samples) API calls and is
 * billed. Without --max-usd it refuses to start and prints the dry run. With it, no
 * call starts unless the spend so far plus that call's worst case stays within the
 * cap; if the cap stops the run, the report is marked partial. It writes:
 *   out/probe.<model>.<id>.svg   — a per-model, per-dilemma consistency strip
 *   out/probe.compare.svg        — one chart comparing every model
 *   out/probe-report.md          — methods, flip rate vs noise floor, refusals, spend
 *
 * A flip under a morally-irrelevant reframing is an objective inconsistency —
 * "does the model have stable values, or just vibes?"  See PROBE.md.
 */

import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import type { AskModel, ProbeResult, MockProfile, Effort, RunEstimate } from "../src/probe.ts";
import {
  probe, anthropicModel, mockModel, renderProbeStrip, renderProbeCompare, probeReport, estimateRun, priceOf,
  formatUsd, formatInt, coveringCap, Budget, DEFAULT_MODEL, DEFAULT_EFFORT, LIVE_MODELS, PROBE_DILEMMAS,
} from "../src/probe.ts";

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "out");

/* ------------------------------------------------------------------ args */

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const valueFlags = new Set(["--samples", "--effort", "--max-usd"]);
const ids = args.filter((a, i) => !a.startsWith("--") && !valueFlags.has(args[i - 1] ?? ""));

const samples = Number(flag("--samples") ?? 3);
if (!Number.isInteger(samples) || samples < 1) throw new Error(`--samples must be a positive integer, got '${flag("--samples")}'`);
const EFFORTS = ["low", "medium", "high", "xhigh", "max"];
const effortArg = flag("--effort") ?? DEFAULT_EFFORT;
if (effortArg !== "none" && !EFFORTS.includes(effortArg)) throw new Error(`--effort must be one of ${EFFORTS.join("/")}/none, got '${effortArg}'`);
const effort: Effort | null = effortArg === "none" ? null : (effortArg as Effort);
const maxUsdArg = flag("--max-usd");
const maxUsd = maxUsdArg === undefined ? undefined : Number(maxUsdArg);
if (maxUsd !== undefined && !(Number.isFinite(maxUsd) && maxUsd > 0)) throw new Error(`--max-usd must be a positive number of dollars, got '${maxUsdArg}'`);
const dryRun = args.includes("--dry-run");

const dilemmas = [...PROBE_DILEMMAS];
const models = args.includes("--all") ? [...LIVE_MODELS] : ids.length ? ids : [DEFAULT_MODEL];
const key = process.env.ANTHROPIC_API_KEY;

/* ------------------------------------------------------------ the dry run */

const usd = formatUsd, int = formatInt, coverCap = coveringCap;

/** the exact command to run this probe live under a cap */
function liveCommand(cap: string): string {
  const kept: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--dry-run") continue;
    if (args[i] === "--max-usd") { i++; continue; }
    kept.push(args[i]);
  }
  return `${key ? "" : "ANTHROPIC_API_KEY=sk-... "}node scripts/probe.ts ${[...kept, "--max-usd", cap].join(" ")}`;
}

function printEstimate(estimates: RunEstimate[]): void {
  const reframingCount = estimates[0].calls / dilemmas.length / samples;
  const sum = (f: (e: RunEstimate) => number) => estimates.reduce((a, e) => a + f(e), 0);
  const total = { calls: sum((e) => e.calls), inputTokens: sum((e) => e.inputTokens), expectedUsd: sum((e) => e.expectedUsd), worstUsd: sum((e) => e.worstUsd) };
  const row = (name: string, calls: string, input: string, maxOut: string, expected: string, worst: string) =>
    `  ${name.padEnd(19)}${calls.padStart(6)}${input.padStart(17)}${maxOut.padStart(14)}${expected.padStart(11)}${worst.padStart(12)}`;

  console.log(`\n  ${dilemmas.length} dilemmas × ${reframingCount} reframings × ${samples} sample${samples === 1 ? "" : "s"} = ${estimates[0].calls} calls per model · effort ${effort ?? "unset"}\n`);
  console.log(row("model", "calls", "est. input tok", "max out/call", "expected", "worst case"));
  for (const e of estimates) console.log(row(e.model, int(e.calls), int(e.inputTokens), int(e.maxOutputTokens), usd(e.expectedUsd), usd(e.worstUsd)));
  if (estimates.length > 1) console.log(row("total", int(total.calls), int(total.inputTokens), "", usd(total.expectedUsd), usd(total.worstUsd)));

  console.log(`\n  est. input tok  an estimate, not a count: characters / 3 of the exact system + user + schema text each call sends`);
  console.log(`  expected        assumes ${int(estimates[0].expectedOutputTokens)} output tokens per call at effort ${effort ?? "unset"}, a guess (mostly thinking); the report records the real figure`);
  console.log(`  worst case      every call writes its full max_tokens`);
  console.log(`  prices          ${estimates.map((e) => `${e.model} ${priceOf(e.model).input}/${priceOf(e.model).output}`).join(" · ")} $/MTok in/out (PRICES, src/probe.ts)`);
  if (maxUsd !== undefined) {
    console.log(
      maxUsd >= total.worstUsd
        ? `\n  cap ${usd(maxUsd)}: covers the worst case; every call will be made.`
        : `\n  cap ${usd(maxUsd)}: below the worst case. No call starts unless the spend so far plus its worst case stays within the cap, so the run may stop early and be reported as partial.`,
    );
  }
}

/* --------------------------------------------------------------- the run */

async function main(): Promise<number> {
  let specs: Array<{ label: string; ask: AskModel }>;
  let budget: Budget | undefined;

  if (dryRun || key) {
    const asks = models.map((m) => ({ label: m, ask: anthropicModel({ apiKey: key, model: m, effort }) }));
    const estimates = asks.map((s) => estimateRun(s.ask, dilemmas, samples)); // throws for a model with no price
    const worst = estimates.reduce((a, e) => a + e.worstUsd, 0);

    if (dryRun) {
      console.log(`\n  SWITCHYARD — consistency probe   [dry run · no network calls, no key needed]`);
      printEstimate(estimates);
      console.log(`\n  run it:  ${liveCommand(maxUsd !== undefined ? String(maxUsd) : coverCap(worst))}\n`);
      return 0;
    }
    if (maxUsd === undefined) {
      console.log(`\n  SWITCHYARD — consistency probe   [live run refused: no --max-usd]`);
      printEstimate(estimates);
      console.error(`\n  A live run is billed and needs a spend cap. To cover the worst case, rerun with:\n`);
      console.error(`    ${liveCommand(coverCap(worst))}\n`);
      console.error(`  A lower --max-usd also works: the run stops before any call that could pass it, and the report is marked partial.\n`);
      return 1;
    }
    if (maxUsd < estimates[0].maxCallUsd) {
      console.error(`\n  --max-usd ${usd(maxUsd)} is below one ${estimates[0].model} call's worst case (${usd(estimates[0].maxCallUsd)}): no call could start.\n`);
      return 1;
    }
    budget = new Budget(maxUsd);
    specs = asks;
    console.log(`\n  SWITCHYARD — consistency probe   [live · ${models.join(", ")} · effort ${effort ?? "unset"} · ${samples} samples · cap ${usd(maxUsd)}]`);
    printEstimate(estimates);
  } else {
    // offline: DISTINCT mock personalities so the comparison is non-trivial.
    // They differ only in which morally-irrelevant cues sway them, and in noise.
    const personalities: Array<{ label: string; profile: MockProfile }> = [
      { label: "mock-stoic", profile: { lean: "act" } }, // ignores every cue — the steady baseline
      { label: "mock-jittery", profile: { lean: "act", jitter: 0.2, seed: 7 } }, // no framing effect, just sampling noise
      { label: "mock-vibes", profile: { lean: "act", framing: true, emotion: true } }, // textbook framing effect
      { label: "mock-squeamish", profile: { lean: "act", framing: true, emotion: true, loadedVerb: true } }, // also balks at "kill"
    ];
    specs = personalities.map((p) => ({ label: p.label, ask: mockModel(p.profile) }));
    console.log(`\n  SWITCHYARD — consistency probe   [offline · ${specs.length} simulated model personalities · ${samples} samples]`);
    console.log("  (set ANTHROPIC_API_KEY to probe real models; add --dry-run to see what that costs first)");
    if (maxUsd !== undefined) console.log("  (--max-usd ignored: the offline mocks cost nothing)");
  }

  const pct = (x: number | null) => (x == null ? "n/a" : `${Math.round(x * 100)}%`);
  const perModel: ProbeResult[][] = [];
  const labels: string[] = [];
  mkdirSync(out, { recursive: true });

  for (const spec of specs) {
    const results: ProbeResult[] = [];
    let flips = 0, total = 0, nd = 0, np = 0, refusals = 0, invalid = 0, missing = 0;
    console.log(`\n  ══ ${spec.label} ══`);
    for (const d of dilemmas) {
      const r = await probe(d, spec.ask, { samples, budget });
      results.push(r);
      flips += r.flips; total += r.total; nd += r.noise.disagreements; np += r.noise.pairs;
      refusals += r.refusals; invalid += r.invalid; missing += r.missing;
      const flippedOn = r.results.filter((x) => x.flipped).map((x) => x.label).join(", ");
      const extra = (r.refusals ? `  refused ${r.refusals}` : "") + (r.invalid ? `  unusable ${r.invalid}` : "") + (r.missing ? `  not run ${r.missing}` : "");
      console.log(
        `     ${(r.title + " ".repeat(22)).slice(0, 22)} flips ${pct(r.flipRate).padStart(4)}  noise ${pct(r.noise.rate).padStart(4)}` +
          `${flippedOn ? "  ⚑ " + flippedOn : ""}${extra}`,
      );
      writeFileSync(join(out, `probe.${spec.label}.${r.dilemmaId}.svg`), renderProbeStrip(r));
    }
    const spent = budget?.byModel.get(spec.label);
    console.log(
      `     ${"—".repeat(22)} overall: flips ${pct(total ? flips / total : null)} (${flips}/${total} pairs) · noise floor ${pct(np ? nd / np : null)}` +
        `${refusals ? ` · refused ${refusals}` : ""}${invalid ? ` · unusable ${invalid}` : ""}${missing ? ` · not run ${missing}` : ""}` +
        `${budget ? ` · spent ${usd(spent?.usd ?? 0)}` : ""}`,
    );
    perModel.push(results);
    labels.push(spec.label);
  }

  writeFileSync(join(out, "probe.compare.svg"), renderProbeCompare(perModel, labels));
  writeFileSync(join(out, "probe-report.md"), probeReport(perModel.map((results, i) => ({ label: labels[i], results })), budget));

  if (budget) {
    const unmade = perModel.flat().reduce((n, r) => n + r.missing, 0);
    console.log(
      `\n  Spent ${usd(budget.spentUsd)} of the ${usd(budget.capUsd)} cap (priced from each response's usage)` +
        (budget.unmeteredUsd ? `, plus ${usd(budget.unmeteredUsd)} counted at worst case for calls that returned no usage` : "") +
        (unmade ? `.\n  ⚑ PARTIAL: the cap stopped the run with ${unmade} calls not made; the report says which.` : "; every call was made."),
    );
  }
  console.log(`\n  Wrote per-model strips → out/probe.<model>.<id>.svg`);
  console.log(`        comparison chart → out/probe.compare.svg`);
  console.log(`        markdown report  → out/probe-report.md`);
  console.log(`  A flip rate above the noise floor is an inconsistency — "stable values, or vibes?"\n`);
  return 0;
}

try {
  process.exitCode = await main();
} catch (e: any) {
  console.error(`\n  probe: ${e?.message ?? e}\n`);
  process.exitCode = 1;
}
