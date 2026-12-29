# Switchyard: art bible

Switchyard draws in two lanes, and both start from the same spec.

| lane | what it is | where it lives | why |
|---|---|---|---|
| **The renderers** | four SVG styles: `editorial`, `animated`, `risograph`, `inkwash` | [`src/render/`](src/render/) | a dilemma has to be drawable by a pure function, so 9,999 seeds give 9,999 coherent pictures |
| **The experience** | the two deployed chapters, the white room | [`scripts/_design.ts`](scripts/_design.ts) | a reader making a decision needs a diagram, not a mood |

There is no image-generation lane. Every picture the project ships is computed
from the dilemma spec, deterministic, and reproducible from a seed.

## The renderers

`renderDiorama(d, { style, choiceId })` returns one self-contained SVG: a
`<title>` and a `<desc>` that reads the whole ledger aloud for a screen reader,
system font stacks only, no network, no script. Ids are prefixed per dilemma and
choice, so any number of drawings can share a page.

### One plan, one stage, four pens

```
spec ─► plan (shared.ts) ─► stage (stage.ts) ─► pen (editorial / animated / risograph / inkwash)
```

- **The plan** reads the spec and decides what is true: who is at risk under
  waiting (`main`), who only under acting (`side`), the derived causation, each
  choice's expected deaths, the domain, and the **shape** of the act.
- **The stage** turns the plan into geometry on a 600 × 250 grid: surfaces,
  groups placed as crowds (two rows at most, `+n` past that), the path the act
  sends the hazard down, the lever, the deck, the supply lines. Every pen draws
  the same stage, so every style shows the same thing.
- **The pens** only decide how it looks.

| the spec says | the drawing does |
|---|---|
| `count` | the size of the crowd and the numeral above it |
| mechanism `reroute` | **divert**: a spur peels off to the few; **loop**, when the means or the topology loops back: the spur returns to the many |
| mechanism `interpose` | **interpose**: the one stands on a deck above the path, and a dashed arc drops them into it |
| mechanism `consume` | **consume**: supply lines run from the one to each of the many (organs, compute) |
| mechanism `withhold`, or no side group | **allocate**: one resource above, a line to each group, the chosen line drawn |
| only omission | **still**: nothing open to you stops the hazard |
| derived causation `means` | a drafting bracket around the one, and "used as a means" under them |
| a fate with `prob < 1` | a dashed strike and its percentage; the figure is drawn as lost only when the death is likely (p ≥ 0.5) |
| domain (rail, road, hospital, lifeboat, datacenter) | the setting: sleepers, a road with a kerb and a wall, patients lying down, a hull on water, server racks and an agent |

Domains are normalised from the spec's `domain` string by alias, falling back to
the hazard kind, so an unknown domain still gets a coherent setting.

### Death is drawn, never faded

A figure's fill drops out and leaves an outline, present and empty and exactly
where it was, and one line is struck through the group's baseline. Fading a party
out on white would let them dissolve into the paper. An uncertain death is a
dashed strike with its probability beside it, never a half-transparent person.

### The four styles

**Editorial** (640 × 400, the default). The white room's own plate: near-white
ground, New York title, SF Pro labels, greyscale everywhere except the signal
colour, which belongs to the act and its path. A ledger runs under the drawing
with a dot on the choice that is depicted.

**Animated** (640 × 400). The editorial plate given time, as a 7 s SMIL loop
that plays inside an `<img>` and on GitHub. The lever throws (or the body drops,
or the supply lines run), the hazard travels the chosen path and its trail draws
behind it, the struck group empties, the tally in the corner counts the dead, it
holds, and it resets. Easing is the white room's `--e-bear`: slow start,
relentless middle. Under `prefers-reduced-motion` the drawing ships its still end
state instead; with SMIL off it shows the first frame, which is complete.

**Risograph** (600 × 800). A two-drum print: Blue `#0078BF` draws the world,
Fluorescent Pink `#FF48B0` draws what the act does, overprinted with multiply and
a slight misregistration, on cream stock with ink speckle. The stage is tilted
and the expected deaths under waiting are set as one large pink numeral, with the
cost of acting smaller below it. Halftone coverage on a struck figure is its
death probability. A stamp names the case: *a person is not a tool* (means),
*foreseen, not intended* (side effect), *not enough for everyone* (allocation).

**Ink wash** (600 × 800, 水墨). A hanging scroll with 留白: the drawing sits low and
small, the sky above it is the point. Ink pools under each group with area
proportional to expected deaths, dense under the act and a faint ghost under the
road not taken. Two vertical columns of classical Chinese state the act (改道，舍一以全五),
closed by a red seal that names the shape (岔 divert, 环 loop, 推 interpose,
取 consume, 配 allocate). The waiting toll stands behind everything as a faint
numeral.

## The experience

The trolley problem was published in 1967 as a diagram; the melodrama came later.
A saturated dusk with a bloom on impact makes five deaths look like a film still,
and the reader gets to *feel* something instead of *decide* something. The white
room refuses that trade: near-white ground, one uninterrupted sheet, Newsreader for
the fiction and SF Pro for the interface, and greyscale everywhere except a single
signal colour that belongs to the hazard and to nothing else.

Two things are shared with the renderers rather than invented twice:

- **The accent is signal `#D85A30` / signal ink `#993C1D`**, the `PALETTE` in
  [`src/render/editorial.ts`](src/render/editorial.ts), so the library's plate and
  the deployed pages share one accent by construction.
- **A person is one glyph** ([`PERSON` in `src/render/stage.ts`](src/render/stage.ts)):
  head, rounded shoulders, no face. Chapter two's rule, *a hierarchy of lives,
  never a face*, holds for both chapters and every renderer.

The canon page (`node scripts/preview.ts`, then `out/preview.html`) sits in the
white room too: one centred column with white on both sides, every canon dilemma
and a few generated ones in all four styles.

### One game in two chapters

Both chapters run the same four beats with the same parts, so the second one
plays like a new level of the same game rather than another site.

- **The front door is one picture.** Chapter one's cover (`FRONT` in
  `_design.ts`, keyed on `data-cover`) is the way into the whole thing, so it
  says the name, asks the question, and shows the first junction running from
  one edge of the window to the other. There is one button. The words stand on
  the window's own margin, not the frame's, as on a poster. The trolley comes
  into view once and rests; it inches on while Begin or the drawing is held
  under the pointer and slows when let go. A pointer over the five, or the one,
  draws the line that would reach them. Coming back part-way, the picture is the
  junction you had reached (`data-cover="back"`), kept clear of the words.
- **Begin does not change pages.** The words leave, and the same drawing comes
  down from the window into the moment's plate (`settle()` in `play.ts`), the
  trolley still where it stood. The two framings are matched on the drawing's
  own coordinates, so it holds for all six junctions and at any size.
- **Chapter two's cover is the drawing too.** The kicker and title sit over the
  picture, and the picture is pressable, like Begin. Reaching for Begin makes
  the panes part slightly and the signal bracket hop between the four lives
  behind the glass. The title fades and the drawing rises into place. There is
  no credit on a cover; the longer introduction waits below the fold.
- **One typeface for the fiction.** Newsreader, roman and italic, cut to Latin
  and one weight (`scripts/_assets/newsreader-*.woff2`, about 105 KB for both,
  OFL, inlined by `_design.ts`), so the words look the same on every machine.
  The interface keeps the system sans.
- **The drawing keeps the window.** While a moment is open (`STAGE` in
  `_design.ts`, both chapters) the picture runs from edge to edge and up behind
  the header, and the words stand under it in one band: the moment's name and
  what changed on one line, then the reading and the choice. The band's height
  is `--band`; the picture takes the rest.
- **The drawing answers the hand.** In each of chapter one's drawings one thing
  is yours to use (`HANDLE` in `play.ts`): the lever, the man at the rail, the
  instruments, the car. Pointing at it is considering that choice, and says so;
  pressing it is making it. A finger cannot point, so the first touch considers
  and the second acts. The row says “Tap again” so the drawing stays clear.
  Doing nothing has no handle, only words. Considering a
  choice, from the picture or from its row, shows the line, a faint stroke under
  whoever it would reach, and the lever giving a little. The row and the picture
  always light together.
- **A voice looks at something.** While a voice speaks, the part of the drawing
  it is about stays and the rest goes quiet (`LOOK` in `play.ts`): the counter
  sees two groups, the line what was done and to whom, the carer the one, the
  bargain everyone, the mirror you.
- **Going on is travelling, where there is a track.** The switch, the bridge and
  the loop are laid end to end on one line and the camera goes along it
  (`travel()`), one window's width, while the next moment's name and its one
  change stand alone in the band below; the rest of the words wait `YM.read`
  after it lands. The ward and the road are other places, so going to them, and
  back to the line, turns the page with a title card. Never slide a railway into
  a hospital. Pointing at a junction on the bottom rail says what you did there.
- **An ordinary place.** Round every scene there is somewhere: a fence, the
  gang's hut, sleepers waiting, a toolbox and a flask; on the road a wall,
  trees, a bench (`env` in `scene.js`). It is always paler and thinner than the
  people, never in the signal colour, never between the reader and a party, and
  the same at the first junction and at "the one you love", which must match.
- **Drawn for the size it is shown.** A figure is one silhouette from across the
  room and a drawing up close: `seam` lines (class `fs`, close to the ink) mark
  sleeves, lapels and hems, and vanish when the figure is dead. Anything
  enlarged is looked at again at 2x before it ships. Nobody's head goes under
  the header and nobody's feet go into the fade.
- **The yard is the route map.** `yard({ n })` in `_design.ts` draws a chapter as
  a signal-box diagram: one main line, and at each junction a loop that leaves it
  and comes back. One geometry at two sizes: the strip on the bottom rail while you play,
  and `big all` on the ending. It is not on the cover: a map means nothing until
  you have been somewhere. Chapter two uses the same yard with three
  junctions, one per rule. Set legs are drawn in signal, because the route is
  the hazard's own trail, abstracted.
- **After a choice, first the picture, then the words.** The scene is held with
  one line under it (what happened, or the rule as written) and nothing else to
  press: `MOTION.hush` in chapter one, `MOTION.settle` in chapter two while the
  lives finish changing. A key or a tap ends the hush early. Then, together: the
  **voice row** (`voiceRow()`), the folded name (`learnBox()`) and Continue.
  The voice row is five short names in one row under a one-line prompt. Each is
  a toggle (`aria-pressed`), and all five speak into one shared area (`#speech`,
  `aria-live`) that shows one voice at a time, full name and school over the
  line. The **learn card** (`aside.fact`) stays folded behind a single line
  ("This question has a name") until the reader opens it. Both are optional;
  Continue never waits for them. On a desktop the outcome and the name take the
  left column and the voices and Continue the right. On one column it is
  outcome, voices, name, Continue, and Continue is pinned to the bottom edge.
  Below 532px of row width the tokens wrap 3 + 2.
- **Chapter two's picture obeys the rules.** `buildScene("lives")` is one ground
  with four people on it, and `chamberState()` in `_modules/story.js` says what
  it shows: nine sacks and who holds them, how far down the ground goes, and
  what is at the door. Behind the glass a rule can be seen moving the shapes
  before and after it is written; on the ending the same drawing stands clear
  above the rules and changes with every switch. The drawing keeps the lives'
  own terms: nobody is shown rewarded or punished.
- **The ending is a place to explore, not a verdict.** Every decision you made
  comes back as a live control: chapter one's switches, chapter two's rules as
  radio buttons. Switching rewrites only what that choice decides, in place
  (`T.recompose`). In chapter two the written option keeps a ring, a caption
  names it ("what you wrote") once you move off it, and a quiet "Trying rules
  you did not write" with **Back to your rules** shows whenever the page no
  longer matches what you wrote; Escape does the same as Back. The closing
  credit is always the last line.
- **Nothing is lost, and an ending can be passed on.** Each choice is saved in
  the tab (`_modules/progress.js`), so a reload or a stray click on the
  wordmark brings the cover back with **Continue from junction 3** (or rule 2,
  or **Go to the ending**) and **Start from the beginning** beside it. On the
  ending the address holds the route or rules you wrote and, once you switch
  any, the ones on screen (`#route=101100&try=…`, `#rules=021&life=…`), so a
  copied link opens that ending, after its cover. A link that does not read
  cleanly is ignored whole (`test/progress.test.ts`).
- **The last thing is a choice.** Chapter two's way out leads back to chapter
  one's page (`#return=1`), which plays the first junction once more and then
  sets the two answers side by side. `&now=` keeps this time's answer through a
  reload. A route that arrives on a link is not saved in the tab, so it is never
  taken for the reader's own first answer.
- **Nothing moves on its own for long.** The covers' own motion rests within
  five seconds and wakes under the pointer or the keyboard.

The share card (`node scripts/og.ts`, written to `scripts/_assets/og.png`) is
the front door photographed: the name, the question, and the first junction
running off both edges with the trolley coming in. It is built from the cover's
own classes, so rerun it whenever the cover changes.

**Nobody here is a ghost.** At the junctions people are silhouettes, because the reader does not know them. The five voices came the whole way, so when they are drawn, in the endings, they have faces, clothes of their own and something in their hands, and at most the start of a smile. The four lives behind the glass are light grey and only slightly blurred: people waiting, never dark shapes. When the veil lifts they are people too, drawn by the same hand: yours in its own clothes, the other three on plain paper. The stranger's hands are empty, because the words say so.
