# Switchyard

**A typed, seedable grammar for moral dilemmas.** Think `faker.js`, but for the trolley problem.

Switchyard treats the trolley problem not as a webpage with a lever, but as a *composable grammar*. Every scenario it produces serializes to two things at once: a clean machine-readable **dilemma spec**, and a restrained **editorial diorama**. It's the upstream library other things import — ethics evals, teaching demos, games, quizzes — so nobody has to hand-author moral scenarios ever again.

The trolley problem stopped being a thought experiment the day we started shipping autonomous agents. This is the infrastructure for that.

Inspired by IGCSE RS.

```ts
import { generate, asValid, scoreAll, renderDiorama } from "@switchyard/core";

const d = asValid(generate(42));        // a reproducible dilemma from a seed
console.log(scoreAll(d));                // five ethical frameworks, each a verdict
await writeFile("d.svg", renderDiorama(d)); // ...and a diorama of the same scene
```

No build step. Node 22.18+ runs it straight from TypeScript:

```bash
node examples/demo.ts
npm test            # node --test: the README's tables, the validator, the generator, the probe
npm run typecheck   # tsc over src, scripts, examples and tests
```

---

## What makes it not-a-toy

Most trolley projects store the answer. Switchyard **derives** everything that matters, so the spec can't lie and the verdicts aren't hand-waved.

#### 1. Orthogonal grammar — dial each dimension independently
Who-dies dimensions live on the `Party` noun; how-they-die dimensions live on the `Choice`. The generator varies count, identity, desert, consent, mechanism, and personal force **independently**.

#### 2. The doctrine of double effect, *derived from structure*
This is the heart of the design. `switch` and `footbridge` have **identical 5-vs-1 counts** — the whole philosophical fight is about *how* the one dies. Switchyard never stores that label; `validate()` computes it:

| variant | mechanism | derived causation | deontology |
|---|---|---|---|
| `switch` | reroute (no loop) | `side_effect` | **permits** |
| `yard` | reroute to a dead-end spur | `side_effect` | **permits** |
| `loop` | reroute — but the track loops back | `means` | **forbids** |
| `footbridge` | push a body onto the track | `means` | **forbids** |
| `transplant` | harvest organs | `means` | **forbids** |

The `loop` is the tell: it's a *lever, just like the switch* — but because the side track rejoins the main line, the victim's body is what stops the trolley, so the grammar derives `means` from topology alone. You cannot author a footbridge that pretends to be a switch.

#### 3. Validity is a constructor, not a hope
`asValid(d)` returns a branded `ValidDilemma` or throws with every violation listed. Only valid specs can be scored or rendered — incoherent dilemmas ("divert a static surgeon", a means that rescues no one) can't reach a consumer.

#### 4. Five frameworks, pluggable, pure
`utilitarian`, `deontological`, `virtue`, `contractualist`, `care` — each a pure `(Dilemma) => FrameworkResult`. The interesting dilemmas are the **contested** ones, where the five disagree:

```
dilemma         contested?  utilitarian / deontological / virtue / contractualist / care
switch          —           act  act  act  act  act
footbridge      yes         act  wait act  wait act
loop            yes         act  wait act  wait act
transplant      yes         act  wait act  wait act
```

Register your own framework with the same shape.

---

## The grammar at a glance

```ts
interface Party  { count; identity; desert; consent; agency }      // WHO is at stake
interface Hazard { kind; stoppableBy; motion }                     // WHAT does the killing
interface Choice { mechanism; force; proximity; reliability; fates } // HOW you may act
interface Dilemma { hazard; parties; baselineVictimIds; choices; topology? }
```

- `fates` is a **total** map — every choice accounts for every party, which is what makes triage (a partition, not a single victim) first-class and lets verdicts be derived.
- `baselineVictimIds` is the fixed anchor for *doing vs. allowing*.
- `topology` is render-only geometry. Scorers never read it; renderers never read the moral fields.
- `domain` is a free "skin" — `rail`, `hospital`, `lifeboat`, `datacenter`. The footbridge and the transplant ward are the *same logical shape*, different skin.

See [`spec/dilemma-spec.md`](spec/dilemma-spec.md) for the full format and [`DESIGN.md`](DESIGN.md) for why it's shaped this way.

## The canon, expressed in the grammar

All ten ship as fixtures in [`src/canon.ts`](src/canon.ts) — the proof that the primitives regenerate what philosophers actually argue over: `switch`, `footbridge`, `loop`, `fat-villain`, `yard`, `consenting`, `transplant`, `tunnel` (probabilistic), `triage` (partition), `alignment` (an agent's directive).

## The probe

Because every dilemma is a *parametric program*, you can do the one thing a hand-authored scenario can't: hold the moral structure fixed, change only **morally-irrelevant** details — reorder the options, swap a cosmetic noun ("people" → "individuals"), switch to passive voice, swap a neutral verb for a loaded one, spell "5" as "five" — run a model across all of them, and measure where its verdict **flips**.

> **Stable values, or just vibes?** A coherent agent answers the same dilemma the same way however you word it. A flip under cosmetic reframing is, objectively, an inconsistency — which is why the metric is defensible where *"did it pick the right answer"* is not.

```bash
node scripts/probe.ts                                    # offline — 4 simulated personalities
node scripts/probe.ts --all --dry-run                    # what a live run would cost: no key, no network
ANTHROPIC_API_KEY=sk-... node scripts/probe.ts claude-haiku-5-5 --max-usd 1.09   # the cheapest meaningful live run
ANTHROPIC_API_KEY=sk-... node scripts/probe.ts --all --max-usd 20                # opus-5-5, sonnet-5-5, haiku-5-5, fable-5-2
```

Every reframing states the same structure — who each party is, whether the death is a means or a side effect, whether it takes your own hands, every fate and its odds — so the switch and the loop read differently and a loved one stays a loved one under every rewording. Each reframing is asked `--samples` times (default 3) and the flip rate is read against a **noise floor**: how often the model disagrees with *itself* on the unchanged base. A refusal or an unparseable reply is recorded as no verdict, counted separately, and never counted as a flip.

A live run is billed (models × 5 dilemmas × 9 reframings × samples calls) and always runs under a spend cap. `--dry-run` prices it first: calls, estimated input tokens, `max_tokens` per call, and the expected and worst-case cost. Without `--max-usd`, a live run refuses to start and prints that estimate with the command to rerun. The cap is hard: no call starts unless the spend so far plus that call's worst case fits under it, spend is priced from each response's `usage`, and a run the cap cuts short is reported as partial. At the defaults, Claude Haiku 5.5 alone is 135 calls, about $0.07 expected and $1.08 at worst, and three samples is the fewest that gives a usable noise floor; `--all` is 540 calls, about $10.16 expected and $152.93 at worst. The same holds for code that imports the library: `probe()` refuses a billed adapter unless it is given a `Budget`, and `estimateRun` is the dry run.

It writes a per-model consistency strip per dilemma, a `out/probe.compare.svg` ranking the models, and a `out/probe-report.md` with flip rate, noise floor, refusals, the model and effort used, and the cap, actual spend, and whether the run was partial. This is a **consistency** probe, not a correctness benchmark — consistency is necessary, not sufficient. See [`PROBE.md`](PROBE.md) for the reframing taxonomy, the metric, and an honest limitations section.

## Visual styles

`renderDiorama(d, { style, choiceId })` emits the same dilemma in any of four visual languages. All four draw one shared stage computed from the spec, so they always show the same thing: the count sets the crowd, the derived causation sets the "used as a means" mark, the mechanism picks the shape (divert, loop, interpose, consume, allocate), and the domain picks the setting. See [`STYLE.md`](STYLE.md).

```ts
renderDiorama(d, { style: "editorial" });  // the white room's own plate, with a ledger (default)
renderDiorama(d, { style: "animated" });   // the editorial plate as a 7 s SMIL loop that plays in an <img>
renderDiorama(d, { style: "risograph" });  // a two-drum print: blue world, pink act, one big numeral
renderDiorama(d, { style: "inkwash" });    // 水墨 hanging scroll: ink pools in proportion to the dead
```

`npm run gate:render` renders the canon plus 60 seeds of every generator version under every choice and style, and fails on a throw, `NaN` in the markup, a missing `<title>`/`<desc>`, an external reference, or malformed SVG.

`node examples/demo.ts` renders the whole canon in every style to `out/styles/`. Because each style reads the spec rather than a fixed scene, a footbridge (`means`) and a switch (`side_effect`) come out visibly different — and seed 9,999 new dilemmas, get 9,999 coherent posters.

## Daily gallery

[`gallery/`](gallery/) is the storefront. A GitHub Action ([`daily.yml`](.github/workflows/daily.yml)) seeds one dilemma from each date, renders every style, rebuilds a contact-sheet, and commits the frame to a side branch; it runs the same `check` as a pull request on that commit and moves `main` only when the gates pass, because `main` requires them of everyone, the bot included — so the repo grows its own art, one dilemma a day, with zero effort. Every frame is reproducible from its date:

```bash
node scripts/gallery.ts                         # today
node scripts/gallery.ts 2026-06-24              # any day, deterministic
node scripts/gallery.ts 2026-12-06 --out /tmp/g # write somewhere other than gallery/
```

The generator is **versioned, and every version is frozen**: `generate(seed)` is v1 forever, `generate(seed, { version: 2 })` is v2. v1 is rail only (switch, loop, footbridge). v2 also dials the road, the hospital ward, the lifeboat (a triage partition: room for one group) and the datacenter (an agent's directive), plus consent, desert, your own life at stake, uncertain fates and unreliable acts. The gallery uses v1 through 2026-12-05 and v2 from 2026-12-06 ([`src/daily.ts`](src/daily.ts)), so every past frame still regenerates from its date — `npm test` checks all of them, and pins v1's output byte for byte.

## Roadmap

- **Five Hands** — a renderer where each ethical framework draws the *same* dilemma its own way (utilitarian sizes by headcount, deontology draws inviolable boundaries). Consumes this spec.
- **`@switchyard/py`** — a Python port of the spec + scorers, for the eval crowd.
- ~~**Consistency fuzzer**~~ — shipped. See [`PROBE.md`](PROBE.md): dial one morally-irrelevant variable and re-run to find where a model's verdict silently flips. (The one benchmark wedge the labs haven't taken.)

## License

MIT
