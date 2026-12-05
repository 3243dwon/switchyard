/**
 * Switchyard — a typed grammar for moral dilemmas.
 *
 * @example
 *   import { generate, asValid, scoreAll, renderDiorama } from "@switchyard/core";
 *   const d = asValid(generate(42));
 *   console.log(scoreAll(d));          // five frameworks, each a recommendation
 *   await Bun.write("d.svg", renderDiorama(d));
 */

export * from "./types.ts";
export { partyById, deathProb, harmedParties, expectedDeaths, isDoing, rescued, deriveCausation, fingerprint } from "./model.ts";
export type { Causation } from "./model.ts";
export { validate, isValid, asValid } from "./constraints.ts";
export type { Violation } from "./constraints.ts";
export { utilitarian, deontological, virtue, contractualist, care, SCORERS, scoreAll, isContested } from "./scorers.ts";
export type { Scorer, Verdict, FrameworkResult } from "./scorers.ts";
export { generate, GENERATOR_VERSIONS, LATEST_GENERATOR } from "./generate.ts";
export type { GenerateOptions, GeneratorVersion } from "./generate.ts";
export { DAILY_V2_FROM, dailySeed, dailyGeneratorVersion, dailyDilemma, dailyEntry } from "./daily.ts";
export type { DailyEntry } from "./daily.ts";
export { renderDiorama, renderEditorial, renderRisograph, renderInkwash, renderAnimated, RENDER_STYLES } from "./render/index.ts";
export type { RenderOptions, RenderStyle } from "./render/index.ts";
export {
  CANON, theSwitch, footbridge, loop, fatVillain, yard, consenting, transplant, tunnel, triage, alignment,
} from "./canon.ts";
export {
  probe, reframings, causalClause, isProbeable, anthropicModel, readAnswer, mockModel,
  renderProbeStrip, renderProbeCompare, probeReport, DEFAULT_MODEL, DEFAULT_EFFORT, LIVE_MODELS,
  Budget, estimateRun, coveringCap, PRICES, PROBE_DILEMMAS,
} from "./probe.ts";
export type {
  AskModel, ModelAnswer, ModelConfig, Effort, AnthropicOptions, Reframing, ProbeOptions, ProbeAnswer, AnswerStatus,
  ReframingResult, ProbeResult, MockProfile, RunEstimate, ModelSpend,
} from "./probe.ts";
