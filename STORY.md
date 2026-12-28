# Switchyard: the story

What the two chapters are saying, in what order, and why, plus every frame string and exactly where it goes.
The copy lives in three files:

| file | holds |
|---|---|
| `scripts/_prose.json` | chapter one's fiction, one object per moment. **Array order is play order.** |
| `scripts/_veil.json` | chapter two's fiction: intro, rounds, lives, fates, and every chapter-two ending paragraph |
| `scripts/_story.json` | the frame: begin screens, the five voices, the "what changed" line before each moment, chapter one's ending, the bridge, chapter two's frame, attribution and sources |

The rule: a sentence about one moment or one life goes in `_prose.json` or `_veil.json`. A sentence about the sequence, the reader's whole path, or the site goes in `_story.json`. No reader-facing sentence should stay hard-coded in `play.ts`, `veil.ts` or `_design.ts`.

---

## 0. Tone: the owner's rule (2026-12-04), as tests

Switchyard is for **exploring combinations**, not for judging the person who explores them. It has **no religious content**. Its payoff is **learning something real**: the reader leaves knowing a name, a date, a study they did not know before. Every reader-facing string has to pass these tests. `npm run gate:tone` checks the word-level floor: religious words, verdict words and `DRAFT`. The rest is on the writer and the reviewer.

1. **No verdicts.** No sentence grades the reader, whether as blame or as praise. Kill second-person judgements such as "You made him one.", "The five paid for that." and "You do not ask who they stood on." Say what a frame sees instead ("Five against one. Waiting costs four more lives." / "He was not used.") or ask a question.
2. **Five ways of seeing, not five judges.** Each voice says what *its* way of weighing a choice notices, counts or asks. Within one moment, the voices must not line up behind one choice. The count may favour pulling and the line may favour holding back, but care, agreement and virtue stay even. Read both choices' lines side by side: each voice should be equally interesting on both.
3. **Each voice line stands alone.** Voices are tapped in any order, or not at all. A line may not lean on another voice ("too", "it" meaning another voice). Keep it under about 16 words.
4. **Endings describe the route, not the person.** Each paragraph is a small discovery about which one change moved the answer. The reader throws switches and rereads it many times, so it must read well on all 64 routes. No closing line that hands over the lesson: "Someone has.", "Nobody broke the rule. It did what you wrote.", "You never did." If a sentence only repeats what the one before it showed, cut it.
5. **No religious words or imagery,** not even soft ones: faith, grace, bows, bread as a sacrament, sacred. Never credit a theologian, for example for double effect.
6. **Facts are verified, or they are cut.** Every `learn` and `leans` line names who, when and what was found, and §10 records where it was checked. Never "studies show".
7. **Never confuse.** The reader always knows where they are (which junction, which route) and why the moment exists.

House voice: plain, concrete, short sentences, specific images. Run the `deslop` skill on new copy.

## 1. The premise, in one paragraph

The project's name is the game. A switchyard is a set of junctions. Chapter one's six moments are six junctions, and the reader drives one route through them. At the end they see the whole yard, and they can throw any switch to send the trolley down another of the 64 routes while the ending rewrites itself. Each junction changes **one thing** from the one before, so the ending can tell you which changes actually changed your answer, and give each one the name philosophers use for it. After every choice the reader gets that name (`term`) and one verified fact (`learn`). Five voices ride along, five ways philosophers weigh a choice, written as characters, and the reader taps any of them, in any order, or none. One of them, the contractualist, keeps asking the same question: *if you didn't know where you'd be standing, what would you want?* Inside the moment you never get time to answer it. Chapter two gives you that time. You write the rules of a society before you know which life in it is yours. The piece ends on why that matters outside a thought experiment: almost no one ever stands at a lever, and nearly everyone helps write rules.

## 2. What confused a first-time reader (played end to end, 2026-12-04, live site)

| # | where | what a first-timer hit | fix |
|---|---|---|---|
| 1 | ch1 begin (the site's landing page) | Never says what this is, what you do, or that nothing is scored. "You have a few seconds" promises a timer that doesn't exist. | New sub + note (`one.begin`): the premise, the one-change-at-a-time rule, the voices, "Nothing is scored". The false timer is gone. |
| 2 | every moment | No reason given for these six or this order. The ward and the car arrive with no explanation for the missing trolley. | A **change line** before every moment (`one.moments.*.change`) says what is different from last time. Order reworked (§3). |
| 3 | first voices | "The one who counts" etc. appear with no introduction. "Keeps faith" reads as *religion* to anyone from an RS class. | `voices.firstLead` plus a school name under each label, shown on the first moment only. Labels renamed (§5.2). |
| 4 | the loop | Never says why a loop that rejoins the track matters, so the moment has no point unless you pull the lever and the voice explains it afterwards. | The situation now says it: the loop rejoins the track before the five, and "Only his body would stop it coming round." |
| 5 | footbridge | Never says pushing him would work, or why you can't jump yourself. | "His weight would stop it. Yours would not." |
| 6 | switch / beloved | "spur" is railway jargon. | "side track" everywhere. Beloved now reuses the switch's wording almost word for word, so the one change stands out. |
| 7 | ward | "take what he carries" is too coy to be understood. "needs one organ" reads as if all five need the same one. | "take his organs"; "Each needs a different organ." |
| 8 | passenger | Titled "passenger" but you hold the wheel. "The wheel turns right into a pillar" reads as if the car steers itself. The label says "wall", the situation says "pillar". | Title "The driver" (id unchanged); "You could turn the wheel into a concrete pillar"; "pillar" everywhere. |
| 9 | ch1 ending | "3 times you moved to turn it" (a numeral, and nothing gets *turned* in the ward). "That flinch has a name" but the name is never given. "the brake" is wrong if your one means-choice was the ward. Ward, loop and passenger are never mentioned, so the climax (the one who dies is you) has no payoff. | A new ending built from **pairs that differ by one variable** (§6). Every moment is paid off, and the names are given. |
| 10 | ch1 → ch2 | A quiet text link after "Neither, now, will you." No reason to go on. | A bridge (`one.ending.bridge`) that answers the contractualist's question, and a primary button "Begin chapter two". |
| 11 | ch2 intro | "The cloth takes your name", but the picture is frosted glass. Nothing points at the four figures in the picture. | "Behind the veil are four lives. One of them will be yours." "veil" everywhere, never cloth or glass. |
| 12 | ch2 reveal | "You never watch the ground come up" is cryptic. Worse, the fate is picked by the reader's *dominant lean*, so a reader who wrote "No floor and no ceiling" could be told "You wrote a floor". | Each life is now decided by **the one rule written for it** (§6b). Every fate and ending paragraph is true for every combination that reaches it. |
| 13 | ch2 ending | Called "What you wrote" but never shows what you wrote. Its link loops back to chapter one, so the whole piece never actually ends. | List the three rules, then the fate paragraph, then a **final close** for the whole work (`two.ending.final`), attribution and sources. Links: "Back to the beginning" / "Write the rules again". |

## 3. The arc

### Chapter one: six moments, one change at a time

| # | id | title | what changed from the last moment | variable it tests (`term`) | kind | mood |
|---|---|---|---|---|---|---|
| 1 | switch | The switch | the original | doing and allowing | side_effect | warm |
| 2 | footbridge | The footbridge | no lever, only your hands (and his body is the brake) | personal force | means | cool |
| 3 | loop | The loop | a lever again, so no hands, but the body is still the brake | the doctrine of double effect | means | cool |
| 4 | ward | The ward | no trolley, nothing moving: you would start the harm, not turn it aside | redirecting harm or creating it | means | cool |
| 5 | beloved | The one you love | the first junction exactly, but the one is someone you love | partiality | side_effect | warm |
| 6 | passenger | The driver | the one is you (still five against one; only the setting is a road) | self-sacrifice | side_effect | warm |

**Why this order.** The first four ask *how* the one dies. The last two ask *who* the one is. (`beloved.signpost` says this to the reader.)

- Switch → footbridge is the famous flinch. It changes two things at once (your hands, and his body as the brake), as in Thomson's original pair.
- **The loop is the experiment that pulls those two apart.** It keeps the body-as-brake and takes away the hands. Putting it third, right after the flinch, lets the ending say *why* you flinched: "The difference was your hands", or "You would let someone die as a side effect, but not use them to stop it."
- The ward is the footbridge's shape in a different setting, with nothing already moving. It ends the *how* half at its coldest.
- Beloved reuses the switch's exact geometry and nearly its exact words, so the only difference is who is on the side track.
- The driver ends on the reader. This is the climax, and it hands straight over to chapter two: the one on the track could be you.

The moods now run warm, then cool ×3, then warm ×2: the *how* half gets colder and the *who* half comes closer to home. The progress rail's signal ticks cluster in the middle (moments 2 to 4), which is the record doing its job.

**Order changed from the live site:** `ward` moved from 5th to 4th and `beloved` from 4th to 5th. Every `id`, `kind` and `mood` is unchanged, and the first choice is still the one where the many die (`do nothing`) in all six.

**Why six, and why it ends there.** Six is the smallest set that tests each variable once, with nothing doubled up. It runs about eight minutes. Cutting any moment breaks a pair the ending depends on (§6). Adding one would make the ending a list. Chapter one ends straight after the driver, the moment the abstract becomes personal. The ending pays that off, then hands over to chapter two instead of closing the piece.

### The bridge

The contractualist asks a version of one question after every choice ("Blind to which track you woke on…", "…which bed…", "…which side of the glass…"). That is planted on purpose. The bridge names it and points out that chapter one never left time to answer it. Chapter two is where it gets answered.

### Chapter two: three rules, then a life (rolled out 2026-12-05)

Same treatment as chapter one: something to play, a name for every choice if you ask for it, voices tapped rather than read.

1. **Cover.** `two.begin.hook` is the one-breath invitation: "Three rules, four lives, one of them yours. Write the rules blind, then switch any rule and watch whose life changes." It is the most important line on the page. Then `sub`, `note` and `meta`.
2. **Each of the three rounds** ("Rule {n} of 3", `two.play.round`): the `lede` says which rule this is, and the reader chooses one of three. The order is harvest (what everyone makes together), then floor (what happens to anyone who falls), then stranger (who counts as one of us).
   - **The outcome** of the choice.
   - **The learn card**, folded under one line until the reader opens it: `two.play.learnLead` ("Your rule has a name"), then `_veil.json leans[choice.lean]`, which gives `name`, `who` (blank when no single name is honest) and `line` (one verified fact, sources in §10). Each lean is reached from more than one round (equal: harvest and stranger; worstoff: all three; desert: all three; sum: floor only), so every `line` has to read well after each choice that leads to it.
   - **The five voices**, tap to hear: `two.play.voicesPrompt`, then one chip per voice (`voices.short`, with the full `label`, the `school` and the line), in any order, one at a time.
   - Continue.
3. **The veil lifts.** One of four lives is drawn: `two.born` + `positions[].label`, the life's `fate[lean][pos]` (where `lean` is the lean of the rule that governs that life, §6b), and its three `revealVoices`.
4. **The ending.** The reader's three rules (`rulesLead`, with `governs` on the rule that decided the drawn life) and the drawn life's paragraph (`ending.<key>`, §6b). The reader can **switch any of the three rules** and watch the lives that rule governs (`positions[].name` + `fate[lean][pos]`, under `livesLead`, `livesHint` and `drawn`) change: harvest decides two lives, floor and stranger one each, so a switch moves one or two of the four, never all. The drawn life's paragraph changes when its own rule does. `walking` and `back` frame the what-if. Then `ending.close`, the council (`voices.close.two`), and the close of the whole piece (`two.ending.final`).

**Tone in chapter two** (the §0 tests, applied):
- **Round voices.** Each line stands alone and is at most 16 words. Within a round no choice is crowned. The count names a gain and a cost. The line affirms what each rule protects. Care names one particular person, not always the weakest ("Most kitchens are warmer this year. One is not."). Agreement asks one "Not knowing…, would you want…?" question. Virtue describes the people a rule raises, a strength and its cost, without "you make".
- **`fate.*`.** Present tense, read as "if this were you", and specific to the life. All four are shown at once while the reader switches rules, so none repeats the old "you wrote it without knowing" refrain; that belongs to `ending.close`.
- **The eight ending paragraphs.** They describe what the drawn life meets under the rule, never a gotcha. "Someone has." and "It did what you wrote." are gone.

The close for the whole piece, after the council:

> In chapter one you were inside the moment, with your own hands and one life at a time. Here you had as long as you liked, no idea who you were, and everyone at once.
> Almost no one ever stands at a lever. Rules get written every day, by school councils, companies and parliaments, and nobody writing them can see every life they will reach.

It describes, and the reader draws the conclusion. For a reader who has answered the first junction, the ch2 ending then offers "Back to the first junction" (below). One who came straight to chapter two has no first answer to return to, so they get "Back to the beginning", and the piece ends there. Both can "Write the rules again".

### The return: the first junction, unchanged

**This is where the piece ends.** Chapter one changes one thing at every junction and asks whether your answer changes. The return changes nothing and asks again, so if the answer moved, the scene is not what moved it.

1. The first junction's drawing comes back alone. The trolley closes in silence (`MOTION.hush`), then the words arrive: `two.return.change` ("The first junction again, exactly. Nothing has changed.") over the switch's own text, word for word from `_prose.json`.
2. The reader chooses. The picture and its one line hold, as at every junction.
3. The first answer appears beside this one (`two.return.now`, `two.return.first`), set alike. No voices, no name, no paragraph: nothing says what a changed or an unchanged answer means.
4. A beat later, a quiet way back to the beginning.

It is not a seventh junction. It is outside the 64 routes, is never logged or saved over the first answer, and the route strip leaves the rail while it plays, because the strip would show the first answer before the second is given.

---

## 4. Every frame string, and where and when it appears

Timings use the `MOTION` tokens in `_design.ts` as they stand now (`stagger 90`, `voice 240`, `base 240`, `slow 400`, `card 760`, `hold 260`). "Line n" means the nth element revealed by `T.revealLines` in that block.

### 4.1 Shared

| key | screen · trigger | notes |
|---|---|---|
| `attribution` | both begin screens (under `meta`) and both end colophons | Replaces `SITE.attribution` in `_design.ts`. See §9 for the wording. |
| `sources` | both end colophons, after `attribution` | caption size |
| `ui.begin` `ui.continue` `ui.soundOn` `ui.soundOff` | as now | same strings as `SITE.ui`; one source |
| `ui.you` | after a choice: "You {label}." | = `COPY.did` |
| `voices.order` | as `ORDER` | keys unchanged; audio indices unchanged |
| `voices.label.*` | every voice row, both chapters, plus both councils | replaces `COPY.voices.labels` and veil.ts `LABEL` |
| `voices.school.*` | (a) ch1 **moment 1 only**, a caption under each label; (b) both end councils, a caption under each label | On ≤700px the first voice screen overflows by about 5 lines with the captions. Set the school inline after the label ("The one who counts · utilitarianism") at that width if it needs to fit. |
| `voices.short.*` | the tap-to-hear chips, both chapters ("The counter", "The line", "The carer", "The bargain", "The mirror") | the full `label` and `school` show when a chip is opened |
| `voices.close.one.*` | ch1 end council | = `COPY.voices.close` |
| `voices.close.two.*` | ch2 end council | = veil.ts `CLOSE` |

### 4.2 Chapter one

| key | screen · trigger · timing |
|---|---|
| `one.pageTitle`, `one.pageDescription` | `<title>`, meta description |
| `one.begin.question` | **The most important line on the site.** The front door, under the name: the first thing a stranger reads. It states the case in one sentence and asks the question the whole piece is about in the next. It must stay true for someone who has answered nothing yet. |
| `one.begin.sub` | the front door, under the question: what the reader is about to do and why each junction exists. Without it the ward reads as a different story. Hidden only on the smallest screens. |
| `one.begin.meta` | under the Begin button: how long it takes, that nothing is scored |
| `one.begin.yardLabel` | aria-label of the yard on the ending: six junctions, 64 routes |
| `one.play.junction` | during play, "Junction {n} of 6" (`{n}` = 1–6) |
| `one.play.voicesPrompt` | during play, above the five voice chips, every junction. The voices are tap to hear: any order, any number, or none. |
| `one.play.learnLead` | after each choice, once the picture has been held: the line the reader taps to open `moments[id].term` and `moments[id].learn` |
| `one.progressLabel` | `#progress` aria-label |
| `one.order` | Must equal the id order of `_prose.json`. Assert it at build time so the two can't drift. |
| `one.moments.<id>.title` | the moment's title, first on the head line; also in the note on the bottom rail |
| `one.moments.<id>.change` | **Every moment, including the first.** On the head line of the words, in italic beside the moment's title: `.ch .change`. Keep it to one breath, since it shares that line. |
| `one.moments.<id>.bridge` | ward, beloved, passenger only: the sentence on the title page before the moment (`#card .card-b`), because the place changes and the reader must not lose the thread. It says what stays the same. The ward's also says the trolley comes back. |
| `one.moments.beloved.signpost` | beloved only: set before its change line, in the same line of italic |
| `one.moments.<id>.past[0 or 1]` | ending record: "You {past}." in the plate's figcaption (`.rc`), indexed by which choice was taken (0 = do nothing). Replaces the present-tense `e.label`. |
| `one.moments.<id>.term` | (a) after the choice, when `play.learnLead` is opened; (b) ending record, a caption under `.rc`. These are the names to look up. |
| `one.moments.<id>.learn` | after the choice, under `term`. One verified fact: who posed it, when, and the twist or the study. At most 2 sentences and 45 words. True and interesting whichever way the reader chose; it never tells them which way was right. Sources are in §10. |
| `one.ending.title` | "After" |
| `one.ending.tally / how / ward / beloved / self / numberWords` | the three ending paragraphs, composed by §6. Revealed as `.endline` with the existing stagger, after the record plates as now. |
| `one.ending.councilLead` | above the council (unchanged string) |
| `one.ending.last` | after the council (unchanged string; was `COPY.ending.close`) |
| `one.ending.bridge[0], [1]` | two `.endline` paragraphs **after** `last` and **before** the nav row, revealed with the same stagger |
| `one.ending.next` | nav row, **primary** (filled) button → `veil.html`, shown first |
| `one.ending.again` | nav row, quiet button → reload |
| `one.ending.explore` | above the yard: an invitation to throw switches, never an instruction manual |
| `one.ending.turnLabel` | its aria-label, `{title}` = the moment's title |
| `one.ending.walking` | status while the shown route differs from the reader's, `{n}` = switches thrown (1–6) |
| `one.ending.back` | returns the yard to the reader's own route |
| `one.ending.routes` | "{n} of 64 routes driven": a curiosity counter, **never a score**. Nothing about it may read as progress toward a right answer. |

Every `tally / how / ward / beloved / self` string is reread each time a switch is thrown, so each must read as a discovery on all 64 routes (Tone test 4). On a route the reader did not drive, the record's "You {past}." and the paragraphs describe that route as a what-if, so `walking` must stay visible the whole time it is shown.

The order of the ch1 ending screen: title, `explore` and the note on the junction shown (what you did, `term`, `learn`) → that junction, drawn across the window → the yard (six junctions, each with its title and "You {past}.") → tally / how / who, in three columns → councilLead, the five drawn beside the trolley, each over its own words → last → the four lives behind glass → bridge ×2 → [Begin chapter two] [Start over] → colophon.

When it opens, the route is driven once more and the picture follows it, junction by junction. Resting on a junction shows it; clicking throws its switch. Chapter two's ending uses the same three pictures: the four lives over the rules, the five at the table where the rules were written, and the first junction with nobody at the lever, over `two.ending.final`.

### 4.3 Chapter two

| key | screen · trigger · timing |
|---|---|
| `two.pageTitle`, `two.pageDescription` | `<title>`, meta description |
| `two.begin.kicker / title / sub / note / meta` | chapter two's cover. `sub` reads correctly whether or not chapter one was played. |
| `two.begin.hook` | cover, the first thing read: the one-breath invitation (§3, chapter two) |
| `two.play.round` | "Rule {n} of 3", `{n}` a digit |
| `two.play.learnLead` | the line that opens the learn card: `leans[lean].name` / `who` / `line` |
| `two.play.voicesPrompt` | above the five voice chips, every round |
| `two.progressLabel` | `#progress` aria-label |
| `two.introTitle` | intro heading (was hard-coded "Before you are anyone") |
| `_veil.json intro[0..2]` | intro lines, unchanged mechanism |
| `two.introButton` | intro button |
| `_veil.json rounds[n].lede` (**new**) | each round: line 0, before the round title, same treatment as ch1's `change` |
| `_veil.json rounds[n].question` | as now (the `floor` question is rewritten) |
| `two.lastRoundButton` | the last round's advance button ("Lift the veil") |
| `two.revealTitle` | reveal heading |
| `_veil.json fate[lean][pos]` | the reveal's fate line. **Selection changes (§6b):** `lean` is the lean of the rule that governs the drawn life, not `dominantLean()`. The table holds only the 12 reachable cells (each life × the three leans its own rule offers); test/story.test.ts fails on a line no reader can reach. |
| `two.born` | "You are born {label}." with `positions[].label`. The labels were written to read after "You are born" **and** after the current "You are born — ", so the old template still works if it isn't changed. |
| `two.seeButton` | reveal's advance button |
| `two.ending.title` | "What you wrote" |
| `two.ending.rulesLead` + the reader's three rules | A 2-column list like the council: left `round.title`, right the chosen `choice.label`. **Needs a code change:** `choose()` must store `{round:r.id, title:r.title, label:c.label, lean:c.lean}`, not just `c.lean`. (Done in veil.ts.) |
| `two.ending.governs` | a caption on the row of the rule that decided the drawn life (`positions[].rule`), e.g. under "The floor — No floor and no ceiling." |
| `_veil.json ending.{weakestFloor, weakestNoFloor, strangerOpen, strangerWaits, averageShared, averageKeeps, fortunateShares, fortunateKeeps}` | one paragraph, keyed by the drawn life and the governing rule (§6b). These were renamed from `served / betrayed / strangerServed / strangerBetrayed / averageServed / averageBetrayed / sacrifice / windfall`, which were verdict words. They are written in the past tense for the life the reader **drew** ("you were born…"). A view that shows all four lives should use `fate[lean][pos]`, which reads as "if this were you". |
| `_veil.json positions[].name` | short name of each life, for the four-lives view. True under any rules: "Too sick to work", "The stranger", "The wide middle", "Strong and able". |
| `two.ending.livesLead`, `livesHint`, `drawn` | the four-lives view: its lead, the invitation to change a rule, and the tag on the life the reader drew |
| `two.ending.namesLead` + `_veil.json leans.<lean>.{name, who, line}` | "Philosophers have names for these rules" (true both for the rules written and for rules switched to while walking, so one key serves both): for each lean among the rules on screen, its name, who and when (`who` is `""` when no single name is honest, as for strict equality), and one verified fact (≤ 2 sentences, ≤ 45 words; sources in §10) |
| `two.ending.walking`, `back` | status while the reader tries rules they did not write, and the way back. `walking` may contain `{n}` (rules switched); the UI fills it if present. |
| `two.ending.wrote` | screen-reader suffix after the option the reader originally wrote, which keeps a ring on its dot after they switch: "what you wrote", lower case, no verdict |
| `_veil.json ending.close` | after that paragraph |
| `two.ending.councilLead` + `voices.close.two` | council |
| `two.ending.final[0], [1]` | after the council: the close of the whole piece, two `.endline` paragraphs, the second as `.endline.last` |
| `two.ending.toReturn` | nav, primary → `./#return=1`, when this tab holds an answer to the first junction |
| `two.ending.home` | nav, primary → `./`, when it does not; and the return's last, quiet link |
| `two.return.place` | the return: the bottom rail, in place of "Junction {n} of 6" |
| `two.return.change` | the return: the line above the switch, in place of its own `change` |
| `two.return.now`, `first` | the return, after the held picture: the captions over this answer ("You {label}.") and the first ("You {past}.") |
| `two.ending.again` | nav, quiet → reload |
| `attribution`, `sources` | colophon |

The order of the ch2 ending screen: title → rulesLead + three rules (the governing one captioned with `governs`) → paragraph → close → councilLead → council → final ×2 → [Back to the first junction, or Back to the beginning] [Write the rules again] → colophon.

**Removed 2026-12-05 (nothing in `scripts/*.ts` or `scripts/_modules/*.js` read them):** `voices.firstLead`, `one.ending.recordLead`, `one.ending.turn`. `ui.card` is `SITE.ui.card` in `_design.ts`, not a copy key; it is outside these files.

## 5. Notes on specific copy

### 5.1 The change lines

They state what changed and nothing more. They never say what it means: the ending does that, and only from what the reader actually did. They are deliberately unglamorous, because they are the instructions for reading the experiment.

### 5.2 The voices

| key | was | now | why |
|---|---|---|---|
| count | The one who counts | (same) | |
| line (was `faith`) | The one who keeps faith | **The one who holds the line** | "Faith" reads as religion, and this voice is duty, not religion. "Line" echoes both the moral line and the track. |
| tend | The one who tends the wound | (same) | |
| agree | The one who asks what we agreed | **The one who asks what we'd agree to** | Nothing was ever agreed. Contractualism asks what we *would* agree to, and the bridge depends on that reading. |
| virtue | The one who would be the person worth being | **The one who cares about who you become** (was "watches", which sounded like being spied on) | Half the length (it wrapped badly in the 10rem column). Its lines used to read "You are the kind who…", which was a verdict; they now name what a choice exercised, mirrored across both choices (see below). |

The voice key is now `line` everywhere (it was `faith`); audio indices are unchanged.

**What each voice sees (chapter one, tap to hear).** count: the arithmetic, and what it cannot see ("Hands do not count"). line: duties, consent, and whether someone was *used*. Its test is "had he stepped off, would the five still live?", run the same way at the switch, the bridge and the loop. tend: one concrete detail of a particular person, never a moral. agree: one "Blind to…, would you want…?" question, worded for each choice. virtue: what the choice exercised, mirrored across the pair ("A still hand can be restraint, or it can be freezing" / "A quick hand can be courage, or it can be haste"), so neither choice is the virtuous one.

### 5.3 Prose changes inside `_prose.json`

- Situations: as in §2 (side track, the loop's mechanics, the footbridge's weight, ward organs, the driver's pillar). Beloved mirrors the switch.
- Labels: "throw the lever" → **"pull the lever"** (plain English, and the ending's "pulled"). "push him over" → **"push him off"** ("over" can mean knock down). "take what he carries" → **"take his organs"**. "turn into the wall" → **"turn into the pillar"**. Every first choice is still "do nothing".
- Voices: only the lines that said "spur", "wall" or "throw", plus beloved's count line ("For once the number lost.", since "this time" assumed an order that no longer holds).
- `eyebrow` (unused by play.ts) now matches the titles.

## 6. Chapter one's ending: the logic, exactly

**Input:** the `log`, one entry per moment, `{id, diesMany}`. `acted(id) = !diesMany` (the reader chose the option where the many live).

Let `S, F, L, W, B, P` = acted at switch, footbridge, loop, ward, beloved, passenger. `b(x)` = `'1'` or `'0'`.

| paragraph | composed from | key |
|---|---|---|
| 1 tally | number acted `nA`, stayed `nS` | `nA==0` → `tally.none`; `nS==0` → `tally.all`; else `tally.some` with `{acted}`=`numberWords[nA]`, `{stayed}`=`numberWords[nS]` |
| 2 how | the switch/footbridge/loop triple, then the ward measured against the tracks | `how[b(S)+b(F)+b(L)]` + " " + `ward[b(F‖L)+b(W)]` |
| 3 who | beloved measured against the switch, then the driver measured against everything else | `beloved[b(S)+b(B)]` + " " + `self[key]`, where k = number acted among the other five; key = `b(P)` + (`k==0` ? `'none'` : `k==5` ? `'all'` : `''`) |

Why these pairs: each compares two moments that differ by one variable, so a different answer means *that variable* moved the reader. The six moments form a connected tree of pairs (switch–loop–footbridge–ward, switch–beloved, switch–driver). So any reader whose answers were not all the same gets at least one sentence that names a difference. The record's `term` captions give the names.

Reference implementation (pure; paste into play.ts's script and call it from `ending()`):

```js
function composeEnding(log, E, M){          // E = story.one.ending, M = story.one.moments
  var by={}; log.forEach(function(e){ by[e.id]=e; });
  var acted=function(id){ return by[id] ? !by[id].diesMany : null; };
  var b=function(x){ return x ? '1' : '0'; };
  var nA=log.filter(function(e){return !e.diesMany;}).length, nS=log.length-nA;
  var tally = nA===0 ? E.tally.none : nS===0 ? E.tally.all :
    E.tally.some.replace('{acted}',E.numberWords[nA]).replace('{stayed}',E.numberWords[nS]);
  var S=acted('switch'), F=acted('footbridge'), L=acted('loop'),
      W=acted('ward'), B=acted('beloved'), P=acted('passenger');
  var how=[E.how[b(S)+b(F)+b(L)], E.ward[b(F||L)+b(W)]].join(' ');
  var others=log.filter(function(e){return e.id!=='passenger';}),
      k=others.filter(function(e){return !e.diesMany;}).length;
  var who=[E.beloved[b(S)+b(B)], E.self[b(P)+(k===0?'none':k===others.length?'all':'')]].join(' ');
  var record=log.map(function(e){ var m=M[e.id];
    return {title:m.title, answer:'You '+m.past[e.diesMany?0:1]+'.', term:m.term}; });
  return {paragraphs:[tally,how,who], record:record};
}
```

**Checked (2026-12-05, after the tone pass):** the function above, run against the real `_story.json` over all 64 routes, gave 0 undefined values, 0 unfilled `{}` and 0 double spaces. The ending runs 78 to 108 words. Example, route pull / nothing / pull / nothing / nothing / nothing: "…On the loop his body was the brake, just as on the bridge, so the one thing that changed your answer was your hands. In the ward, with nothing yet moving, you would not be the one to start it." Because readers now throw switches and reread it, this check belongs in a test (`test/story.test.ts`, not yet written).

The old `means` count sentences and the `switchFootbridge` trio are superseded. Drop `COPY.ending.means` and `COPY.ending.switchFootbridge`.

## 6b. Chapter two: which paragraph a life gets

**The bug.** veil.ts picks both the reveal's fate line and the ending paragraph from `dominantLean()`, a majority vote over the three rules. The vote throws away which rule said what. For example, "Split it evenly / No floor / Whatever they need" comes out as `desert`, and "Each keeps what they produce / Guarantee a floor / A full share" comes out as `worstoff`. No sentence specific enough to be worth reading is true for every combination behind one lean. Checked: run against today's veil.ts, the rewritten copy is false in **28 of 108** (rules × life) cases for the fate line and **30 of 108** for the ending paragraph. The old copy failed the same way (the coordinator's "You wrote a floor" case). **This needs a code change in veil.ts; copy alone can't fix it.**

**The rule.** Each life is decided by the one rule whose question is about that life. That rule is now data: `positions[].rule` in `_veil.json`.

| life | `rule` | why |
|---|---|---|
| weakest (sick, can't work) | `floor` | "Someone is falling: illness, bad luck… How far down can they go?" |
| stranger | `stranger` | the rule for exactly this person |
| average | `harvest` | an ordinary worker's life is what the harvest rule does to what they make |
| fortunate | `harvest` | what the strong keep is the harvest rule |

Every rule decides at least one life, so every choice the reader made can come back to them.

**The selection** (replaces `dominantLean()` in `lift()` and the `if/else` in `ending()`; `dominantLean` can then be deleted):

```js
var PROT={equal:1,worstoff:1,desert:0,sum:0};               // unchanged
function governing(pos){ return picks.filter(function(p){return p.round===pos.rule;})[0]; }
// lift():
var g=governing(pos), lean=g.lean;                          // fate line: DATA.fate[lean][pos.id]
drawn={lean:lean,pos:pos.id,round:g.round};
// ending():
var prot=PROT[drawn.lean];
var key={weakest:   prot?'weakestFloor':'weakestNoFloor',
         stranger:  prot?'strangerOpen':'strangerWaits',
         average:   prot?'averageShared':'averageKeeps',
         fortunate: prot?'fortunateShares':'fortunateKeeps'}[drawn.pos];
var para=DATA.ending[key];
// rules list: add the caption two.ending.governs to the row whose p.round===drawn.round
```

What each string claims, and therefore when it may be shown:

| string | true when | reached by |
|---|---|---|
| `fate.worstoff.weakest` / `fate.sum.weakest` / `fate.desert.weakest` | floor = guarantee / lift average / no floor | weakest |
| `fate.equal/worstoff/desert.stranger` | stranger rule = full share / what they need / earn it | stranger |
| `fate.equal/worstoff/desert.average` and `….fortunate` | harvest = split evenly / most to least / keep what you make | average, fortunate |
| `ending.weakestFloor` / `weakestNoFloor` | floor = guarantee / floor ≠ guarantee | weakest |
| `ending.strangerOpen` / `strangerWaits` | stranger rule ≠ earn / = earn | stranger |
| `ending.averageShared` / `averageKeeps`, `ending.fortunateShares` / `fortunateKeeps` | harvest ≠ keep / = keep | average, fortunate |

The four cells no life reaches under this rule (`fate.equal.weakest`, `fate.sum.stranger`, `fate.sum.average`, `fate.sum.fortunate`) were removed on 2026-12-05: the page now reads every life through `lifeUnder` in `scripts/_modules/story.js`, and `test/story.test.ts` fails on any fate line no reader can reach.

**Checked (2026-12-04):** all 27 rule combinations × 4 lives = 108 cases run against `_veil.json` with the selection above. 0 undefined, 0 false fate lines, 0 false ending paragraphs. All 12 reachable fate cells and all 8 ending keys are used. The three reveal voices for the weakest and the fortunate were also made true under any rules: "Someone is holding the bowl" assumed someone was, and "the one it favours" assumed the rules favoured the strong.

## 7. Terms used the same way everywhere

trolley (never tram, except in the switch's `learn`, which quotes Foot's 1967 original) · main track · side track (never spur) · **pull** the lever · the loop · the bridge · the ward · the pillar (never wall) · do nothing (every first choice) · the five / the one · the veil (never cloth or glass in copy) · rules (never laws) · junction (ch1, in the frame: a moment is a junction) · route (one path through all six; there are 64) · the yard (all six junctions at once, on the ending) · throw a switch (change one answer on the yard) · rule (ch2) · chapter one / chapter two.

## 8. Proposals

**Carried out (approved 2026-12-04): the driver is five against one.** It used to be three against one, which changed the count *and* the victim, so a reader who kept their lane couldn't tell whether "it was me" or "it was only three" decided it. Now only who the one is changes. Copy updated: situation line 2, stakes, the stay consequence, and the count and virtue voice lines on both choices (`_prose.json`), plus the change line (`_story.json`). In code, `COUNTS.passenger` is 5 (play.ts, UI agent) and the scene draws five (scene.js, scene agent).

Not carried out:

1. **No moment cut or added.** Considered cutting the ward (it breaks "something is already moving"). Kept it: it is the only test of redirecting harm versus creating it, and the change line now names that break.
2. **Card vs. inline change line.** If the UI owner prefers the change line on the between-moments card, the hold must grow to about `1200 + 45 × words` ms (≈2–2.2s), skippable with `hurry()`. Moment 1, which has no card, still needs it inline. Inline is the recommendation.

## 9. Attribution wording

**Final, the owner's own wording: "Inspired by IGCSE RS."** It is in `_story.json` as `attribution`, and `_design.ts`'s `SITE.attribution` reads it from there, so there is one source. Do not reword it.

## 10. The learning layer: where each fact was checked

Every `one.moments.*.learn` and `_veil.json leans.*` line was checked on 2026-12-04. Before changing any name, year or number, check it again against these sources.

| key | claim | source |
|---|---|---|
| `switch.learn` | Foot's 1967 original: the tram's driver, killing either way. Thomson's bystander turns it into killing versus letting die. | plato.stanford.edu/entries/doing-allowing; Lillehammer (ed.), *The Trolley Problem* (Cambridge, 2023), introduction: assets.cambridge.org/97810092/55622/excerpt/9781009255622_excerpt.pdf |
| `footbridge.learn` | 89% switch, 11% push (Hauser, Cushman, Young, Jin & Mikhail, *Mind & Language* 2007). Pole rated no better than hands, with personal force significant (Greene et al., *Cognition* 2009, Exp. 1a). | moralitylab.bc.edu/wp-content/uploads/sites/192/2011/10/mind_lang_2007.pdf; sdimakis.github.io/moral_psychology/readings/week_3/Greene_2009.pdf. Greene's percentages are only in a figure, so no number is quoted for him. |
| `loop.learn` | Thomson's loop (*Yale Law Journal* 1985) as a test of double effect; 56% allowed it (Hauser 2007, the "intended harm" loop) | smatthewliao.com/wp-content/uploads/2008/07/liaodteloop.htm; Hauser 2007 above |
| `ward.learn` | Thomson 1976 named the problem as driver versus surgeon ("cut up his healthy specimen", p. 206) | the Lillehammer introduction above |
| `beloved.learn` | Williams's "one thought too many": the man who rescues his wife (*Moral Luck*, 1981, p. 18) | plato.stanford.edu/entries/williams-bernard. "Drowning" and "a stranger" are not confirmed, so the line says "one of two people". |
| `passenger.learn` | 76% said sacrificing the passenger is more moral; people wanted others to buy such cars and would ride in self-protecting ones (Bonnefon, Shariff & Rahwan, *Science* 2016) | news.mit.edu/2016/driverless-cars-safety-issues-0623; arxiv.org/abs/1510.03346 |
| `leans.equal` | 6- to 8-year-olds would rather throw a resource away than divide it unequally (Shaw & Olson, *JEP: General* 2012) | collaborate.princeton.edu/en/publications/children-discard-a-resource-to-avoid-inequity. "Eraser" comes from secondary reviews; the abstract says "a resource". |
| `leans.worstoff` | Groups behind an experimental veil overwhelmingly chose the highest average with a floor (Frohlich, Oppenheimer & Eavey, *BJPolS* 1987) | econpapers.repec.org/RePEc:cup:bjposi:v:17:y:1987:i:01:p:1-21_00 |
| `leans.desert` | Wilt Chamberlain: 25 cents each, a million attendees, $250,000 (Nozick, *Anarchy, State, and Utopia*, 1974) | Britannica's Nozick entry (seen only as a search summary; the site blocks fetching) |
| `leans.sum` | Harsanyi's equal-chance argument for the average (*JPE* 1953); 1994 Nobel shared with Nash and Selten | Harsanyi 1953 as cited in the Cambridge *Utilitas* literature; nobelprize.org/prizes/economic-sciences/1994 |

Left out on purpose: Thomson's 2008 reversal (she came to deny that the bystander may switch). It is true, but after the switch it reads as a verdict on readers who pulled the lever. No theologian is credited for double effect.
