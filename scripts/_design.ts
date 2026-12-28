import { readFileSync } from "node:fs";

/**
 * THE WHITE ROOM — Switchyard's design system.
 *
 * One source of truth for every page. Before this file, play.ts and veil.ts each
 * carried ~88 lines of near-identical CSS that had already drifted apart, and the
 * whole project defined exactly two custom properties.
 *
 * The premise: the trolley problem was published in 1967 as a diagram; the
 * melodrama arrived later. A dusk gradient with god-rays aestheticizes the
 * killing — golden hour makes five deaths look like a film still, and the reader
 * gets to feel something instead of decide something. The white room refuses that
 * trade. Everything here is ink on one uninterrupted sheet: the scene is a drawn
 * diagram, the prose is set on the same sheet, the progress rail is six ticks on
 * the same sheet. Nothing is behind anything.
 *
 * THE FRAME. Every page is one composition, centred, with the room left empty on
 * either side. Nothing is pinned to the viewport's edges — not the wordmark, not
 * the sound control, not the progress rail. They sit on the frame's own top and
 * bottom edges, so the chrome belongs to the drawing rather than to the browser.
 * Inside the frame the drawing is the stage: it takes the full frame width, and
 * the words are set beneath it on a two-column grid that shares its edges, so
 * scene and text read as one plate instead of a picture above a form.
 *
 * Immersion comes from scale, composition, pacing and sound — never from light.
 * No dusk, no bloom, no vignette, no shake.
 *
 * Type is Apple's own split — Newsreader sets the words of the fiction, SF Pro sets
 * the words of the interface, and nothing crosses. Both come from the system, so
 * the pages stay single-file and make zero network requests.
 */

/* ---------------------------------------------------------------------------
   C — the palette as data, so CSS, the SVG generator, and the library's own
   renderer can all read the same values. scene.js is plain browser JS and
   cannot import, so this object is also JSON-injected into the page.
   --------------------------------------------------------------------------- */
export const C = {
  ink: "#1D1D1F",       // Apple label
  ink2: "#6E6E73",      // Apple secondary label
  ink3: "#86868B",      // Apple tertiary label
  ink4: "#AEAEB2",      // struck parties, receded souls

  paper: "#FFFFFF",
  paper2: "#FBFBFD",    // the room's actual ground; pure white is harsh at full bleed
  paper3: "#F5F5F7",    // hover fills

  rule: "#D2D2D7",      // Apple separator
  ruleSoft: "#E8E8ED",

  /* The one chromatic pair. Lifted from src/render/editorial.ts (CORAL /
     CORALDARK) so the library's renderer and the deployed experience share an
     accent by construction rather than by coincidence. */
  signal: "#D85A30",    // graphics only: fills and >=3px strokes
  signalInk: "#993C1D", // text and hairlines. 6.96:1 on white — AA at every size

  /* Kept separate on purpose, so "red means something is going to kill someone"
     and "blue means the system is talking to you" never collide. */
  focus: "#0071E3",
} as const;

/* ---------------------------------------------------------------------------
   STORY — the frame's words. Every reader-facing sentence about the sequence,
   the reader's path or the site lives in scripts/_story.json (see STORY.md);
   this file only reads it, so the attribution, the button verbs and the sound
   labels have exactly one source.
   --------------------------------------------------------------------------- */
export const STORY = JSON.parse(readFileSync(new URL("./_story.json", import.meta.url), "utf8"));

/* ---------------------------------------------------------------------------
   SITE — where the site lives, and the interface's own small print: link
   labels, hints, accessible names. Nothing here is fiction.
   --------------------------------------------------------------------------- */
export const SITE = {
  name: "Switchyard",
  url: "https://3243dwon.github.io/switchyard/",
  repo: "https://github.com/3243dwon/switchyard",
  /** Visible on both begin screens and both endings. From _story.json. */
  attribution: STORY.attribution as string,
  sources: STORY.sources as string,
  canon: { href: "preview.html", label: "The canon" },
  source: { label: "The library on GitHub" },
  chapters: [
    { n: 1, word: "one", href: "./", path: "", title: "Inside the moment" },
    { n: 2, word: "two", href: "veil.html", path: "veil.html", title: "The veil of ignorance" },
  ],
  /** Social card, served from the site root. Set to "" to drop og:image. */
  image: "og.png",
  imageAlt: "Switchyard. Five people on one track, one on the other. An orange trolley is coming up to the junction, and someone stands at the lever.",
  ui: {
    begin: STORY.ui.begin as string,
    next: STORY.ui.continue as string,
    soundOn: STORY.ui.soundOn as string,
    soundOff: STORY.ui.soundOff as string,
    skip: STORY.ui.skip as string,
    fresh: STORY.ui.fresh as string,
    toEnding: STORY.ui.toEnding as string,
    choices: "Your choice",
    card: "{n} of {total}",
    hints: {
      choose: "press <kbd>1</kbd>–<kbd>{n}</kbd>",
      voices: "<kbd>esc</kbd> skip · <kbd>→</kbd> continue",
      turn: "<kbd>→</kbd> skip",
    },
  },
};

/* The curves, once. CSS reads them as --e-* tokens and the page scripts read
   them from here, so a moment and its drawing can never drift onto two
   different curves. */
export const EASE = {
  out: "cubic-bezier(.22,.61,.36,1)",
  enter: "cubic-bezier(.16,1,.3,1)",
  bear: "cubic-bezier(.32,.06,.62,1)",    /* the approach: slow start, relentless middle */
  commit: "cubic-bezier(.5,0,.9,1)",      /* the divert: accelerates into the strike */
  roll: "cubic-bezier(.45,0,.25,1)",      /* the yard trolley running a route: away gently, in settled */
  creep: "cubic-bezier(.4,0,.6,1)",       /* the cover trolley inching while Begin is held */
} as const;

const vars = (c: typeof C) =>
  `--ink:${c.ink};--ink-2:${c.ink2};--ink-3:${c.ink3};--ink-4:${c.ink4};` +
  `--paper:${c.paper};--paper-2:${c.paper2};--paper-3:${c.paper3};` +
  `--rule:${c.rule};--rule-soft:${c.ruleSoft};` +
  `--signal:${c.signal};--signal-ink:${c.signalInk};--focus:${c.focus};`;

/* ---------------------------------------------------------------------------
   TOKENS
   --------------------------------------------------------------------------- */
/* The fiction's typeface: Newsreader (Production Type), cut to Latin and one
   weight, roman and italic, inlined so the words look the same on every
   machine. SIL Open Font License 1.1, in scripts/_assets/newsreader-OFL.txt. */
const woff2 = (f: string) => "data:font/woff2;base64," + readFileSync(new URL("./_assets/" + f, import.meta.url)).toString("base64");
const FACES =
  `@font-face{font-family:'Newsreader';font-weight:400;font-style:normal;font-display:block;src:url(${woff2("newsreader-latin.woff2")}) format('woff2')}\n` +
  `@font-face{font-family:'Newsreader';font-weight:400;font-style:italic;font-display:block;src:url(${woff2("newsreader-latin-italic.woff2")}) format('woff2')}\n`;

export const TOKENS = FACES + `:root{
  color-scheme:light;
  ${vars(C)}

  /* — type. The words of the fiction are Newsreader, carried in the page.
       -apple-system resolves to SF Pro for the interface. — */
  --serif:'Newsreader',ui-serif,'New York',Charter,Georgia,serif;
  --sans:-apple-system,BlinkMacSystemFont,'SF Pro Text','Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;
  --mono:ui-monospace,'SF Mono',SFMono-Regular,Menlo,monospace;
  --font-serif:var(--serif);   /* consumed by the SVG renderers in src/render/ */

  /* — scale: two hand-set ramps, swapped once. No clamp(): a size that is a
       continuous function of the viewport is never right at any width and has
       no ratio to its neighbours. --t-body at 17px on mobile is SF Body. — */
  --t-display:56px; --t-title:40px; --t-lead:28px; --t-body:21px;
  --t-sub:17px; --t-caption:13px; --t-micro:11px;

  /* — tracking. Negative above 21px is mandatory: Newsreader, like SF Display, is
       drawn to be tightened optically at size. Positive tracking above +0.01em
       appears nowhere in this system. — */
  --tr-display:-.03em; --tr-title:-.025em; --tr-lead:-.015em;
  --tr-body:-.01em; --tr-sub:-.01em; --tr-flat:0;

  /* — 4px base — */
  --s1:4px; --s2:8px; --s3:12px; --s4:16px; --s5:24px;
  --s6:32px; --s7:48px; --s8:64px; --s9:96px; --s10:144px;
  --gutter:var(--s6);
  --measure:34rem;        /* prose — ~62 characters at --t-lead */
  --measure-wide:46rem;   /* kept for the library's pages */

  /* — the frame. 1040px is the widest the composition ever gets; past that the
       extra width is room, not page. At 1440 that leaves 200px of white on each
       side, which is the point. --side never drops below the gutter, so even a
       phone keeps a margin. — */
  --frame:65rem;
  --side:max(var(--gutter),6vw);
  --rail-h:64px;
  --scene-max:38svh;      /* the drawing yields height before it yields width */
  --room-top:var(--s5);

  /* — hairlines that stay hairlines — */
  --hair:1px;

  /* — radii: continuous-corner language. Nothing below 6px, ever; the old
       border-radius:2px was the clearest non-designer tell in the file. — */
  --r-xs:6px; --r-s:10px; --r-m:14px; --r-l:20px; --r-pill:980px;

  /* — motion. Apple speed for the interface; diegetic time for the drawing. — */
  --d-1:120ms;  /* hover, focus, toggle        */
  --d-2:240ms;  /* dot fill, chevron, state    */
  --d-3:400ms;  /* content arriving, transition*/
  --d-press:160ms;
  --d-approach:900ms;  /* the trolley closing on the junction. Diegetic travel,
                          so it keeps more time than a UI transition: at 400ms it
                          teleports instead of approaching. */
  --d-commit:450ms;    /* the trolley taking the track you set */

  --e-out:${EASE.out};
  --e-enter:${EASE.enter};
  --e-press:cubic-bezier(.23,1,.32,1);
  --e-bear:${EASE.bear};   /* the approach: slow start, relentless middle */
  --e-commit:${EASE.commit};     /* the divert: accelerates, and does NOT
                                             decelerate into the strike */
}
@media (max-width:700px){:root{
  --t-display:34px; --t-title:27px; --t-lead:21px; --t-body:17px;
  --t-sub:15px; --t-caption:13px; --t-micro:11px;
  --gutter:20px; --rail-h:52px; --room-top:var(--s2);
}}
/* a large display: the frame, the plate and the type grow together, so the
   drawing is still the size of a drawing and not a stamp on a wall */
@media (min-width:1700px) and (min-height:900px){:root{
  --frame:clamp(65rem,62vw,100rem); --scene-max:44svh;
  --t-lead:32px; --t-body:23px; --t-sub:18px; --t-caption:14px;
}}
@media (max-height:860px) and (min-width:701px){:root{--rail-h:52px;--scene-max:34svh;--room-top:var(--s2)}}
@media (-webkit-min-device-pixel-ratio:2){:root{--hair:.5px}}`;

/* ---------------------------------------------------------------------------
   RESET + the room + the frame
   --------------------------------------------------------------------------- */
export const BASE = `
*{margin:0;padding:0;box-sizing:border-box}
/* No -webkit-font-smoothing:antialiased. On light grounds it thins the strokes,
   and it is exactly what makes light-mode type look weak and washed. */
html,body{height:100%;background:var(--paper-2);color:var(--ink);
  font-family:var(--serif);font-synthesis:none;font-optical-sizing:auto;
  -webkit-text-size-adjust:100%;text-size-adjust:100%}
body{overflow:hidden}
button{font:inherit;color:inherit}

/* — the room is the viewport; the composition is the frame inside it — */
#stage{position:relative;height:100svh;overflow:hidden;background:var(--paper-2);
  display:flex;justify-content:center;
  padding:0 max(var(--side),env(safe-area-inset-right)) env(safe-area-inset-bottom) max(var(--side),env(safe-area-inset-left))}
.frame{position:relative;width:100%;max-width:var(--frame);height:100%;min-height:0;
  display:grid;grid-template-columns:minmax(0,1fr);
  grid-template-rows:var(--rail-h) minmax(0,1fr) var(--rail-h)}

/* The scene is anchored to the top of the room, not centred in it: a centred
   pair would move the drawing every time the words beneath it changed height. */
#room{grid-row:2;grid-column:1;position:relative;min-height:0;overflow-y:auto;
  overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--rule) transparent;
  overflow-x:hidden;display:flex;flex-direction:column;gap:var(--s6);
  padding:var(--room-top) 0 var(--s5)}

/* — the drawing plate. Full frame width; the height follows the drawing's own
     3.2:1 band until the viewport runs short, then 'meet' shrinks the drawing
     inside an unchanged plate. On a phone the band would be a 103px strip, so
     the plate goes 16:10 there and the drawing frames itself to it. — */
#scene{position:relative;flex:none;width:100%;min-height:0;aspect-ratio:1280/400;max-height:var(--scene-max);
  transition:opacity 640ms var(--e-enter),transform 760ms var(--e-enter)}
/* the drawing is never a target itself: its road and rails run on past the
   plate, unseen, and used to lie over the controls beneath it. The plate
   takes the press on a cover. */
#scene svg{width:100%;height:100%;display:block;overflow:visible;pointer-events:none}
@media (max-width:700px){#scene{aspect-ratio:16/10}}

/* While a moment is open the drawing stays on the sheet. When the words run
   longer than the room (a phone, a short window), they scroll under the plate
   instead of taking it with them, so the outcome is in view while the voices
   are read. The fade is the sheet's own colour, so nothing is cut hard. The
   plate holds below the room's top padding (sticky keeps to it), so a band of
   sheet covers that strip too, and no words show between the bar and the plate. */
#stage[data-phase="choose"] #scene,#stage[data-phase="voices"] #scene{position:sticky;top:0;z-index:2;background:var(--paper-2)}
#stage[data-phase="choose"] #scene::before,#stage[data-phase="voices"] #scene::before{content:"";position:absolute;
  left:0;right:0;bottom:100%;height:var(--room-top);pointer-events:none;background:var(--paper-2)}
#stage[data-phase="choose"] #scene::after,#stage[data-phase="voices"] #scene::after{content:"";position:absolute;
  left:0;right:0;top:100%;height:var(--s5);pointer-events:none;
  background:linear-gradient(var(--paper-2),rgba(251,251,253,0))}

/* — the words: two columns on the plate's edges. a = the reading, b = the act
     (choices, voices), c = what comes next. On a narrow screen they stack in
     that order, so the button always arrives after what it answers. — */
#text{flex:none;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);
  grid-template-areas:"a b" "c b";grid-template-rows:auto 1fr;column-gap:var(--s8);align-items:start;
  transition:opacity var(--d-2) var(--e-out),transform var(--d-3) var(--e-out)}
.ca{grid-area:a;min-width:0}
.cb{grid-area:b;min-width:0}
.cb.low{align-self:end}
.cc{grid-area:c;min-width:0;margin-top:var(--s5);align-self:end}
.cc:empty{display:none}
/* On a short window the reading can outrun the room. The act and the way on
   then hold at the bottom edge of what is visible instead of falling below
   it, so a choice is never off-screen while it is the thing to do. */
@media (min-width:900px){.cb.low,.cc{position:sticky;bottom:0;background:var(--paper-2)}}
@media (max-width:899px){
  #text{grid-template-columns:minmax(0,1fr);grid-template-areas:"a" "b" "c";grid-template-rows:none}
  .cc{align-self:start}
  .cb{margin-top:var(--s6)}
  .cb:empty{display:none}
  /* A pinned choice would cover the facts in the same column. Keep them
     together so a reader with larger type can scroll through both. */
  .cb.low{margin-top:var(--s4)}
}

/* — type roles — */
.title{font:400 var(--t-sub)/1.3 var(--serif);letter-spacing:var(--tr-sub);text-wrap:balance;
  color:var(--ink-2);margin-bottom:var(--s4)}
.sit{font:400 var(--t-body)/1.5 var(--serif);letter-spacing:var(--tr-body);
  color:var(--ink-2);margin-bottom:var(--s3);text-wrap:pretty}
/* A lede, then the facts. Three sentences at the same weight read as three
   equal announcements; setting the first larger makes the block a paragraph
   with a shape. */
.sit.lede{font:400 var(--t-lead)/1.36 var(--serif);
  letter-spacing:var(--tr-lead);color:var(--ink);margin-bottom:var(--s4)}
.stakes{font:500 var(--t-caption)/1.4 var(--sans);letter-spacing:var(--tr-flat);
  color:var(--ink-2);margin-bottom:var(--s3);font-variant-numeric:tabular-nums}
.did{font:400 var(--t-lead)/1.3 var(--serif);letter-spacing:var(--tr-lead);
  color:var(--ink);margin-bottom:var(--s3);text-wrap:balance}
.consequence{font:400 var(--t-body)/1.5 var(--serif);letter-spacing:var(--tr-body);
  color:var(--ink-2);text-wrap:pretty}
[tabindex="-1"]:focus{outline:none;border-radius:0}   /* a focused title keeps its square hairline */

/* What changed since the last moment: a note to the reader, not the fiction
   and not chrome — italic, quieter, and set off from the moment's title by a
   hairline. (ink-2, not ink-3: at 17px ink-3 is 3.5:1 and fails AA.) */
.change{font:italic 400 var(--t-sub)/1.45 var(--serif);letter-spacing:var(--tr-sub);
  color:var(--ink-2);text-wrap:pretty;max-width:30rem}
.change+.change{margin-top:var(--s2)}
.change+.title{margin-top:var(--s3);padding-top:var(--s3);border-top:var(--hair) solid var(--rule)}
.title{color:var(--ink)}

/* The voices are a column of margin notes beside what you did: a name in the
   interface face, the line in the fiction's. */
.voices{display:flex;flex-direction:column;gap:var(--s4)}
.voice .vn{display:block;font:600 var(--t-caption)/1.4 var(--sans);letter-spacing:var(--tr-flat);
  color:var(--ink-2);margin-bottom:2px}
/* the school a voice speaks for: inline after its name, so naming them costs
   no extra line. The span opens with a no-break space and never wraps inside,
   so a narrow line breaks within the name — never before the dot, never
   between "virtue" and "ethics". */
.vs{font-weight:400;white-space:nowrap}
.vlead{font:italic 400 var(--t-sub)/1.45 var(--serif);letter-spacing:var(--tr-sub);
  color:var(--ink-2);margin-top:var(--s5);max-width:30rem;text-wrap:pretty}
.voice .vl{display:block;font:400 var(--t-sub)/1.5 var(--serif);letter-spacing:var(--tr-sub);
  color:var(--ink-2);text-wrap:pretty}
.voice.linger .vn{color:var(--signal-ink)}
.voice.linger .vl{color:var(--ink)}

/* — the reveal. Opacity arrives a little before position, so a line is legible
     by the time it settles rather than after. — */
.line,.voice,.endline,.clead,.cvoice,.did,.consequence,.born,.fate,.rec,.vlead{
  opacity:0;transform:translateY(8px);
  transition:opacity 520ms var(--e-enter),transform 680ms var(--e-enter)}
.line.show,.voice.show,.endline.show,.clead.show,.cvoice.show,
.did.show,.consequence.show,.born.show,.fate.show,.rec.show,.vlead.show{opacity:1;transform:none}
`;

/* ---------------------------------------------------------------------------
   CONTROLS — the choice row is the primary control of the whole experience.
   --------------------------------------------------------------------------- */
export const CONTROLS = `
.choices{display:flex;flex-direction:column}
/* A row, not a card: hairline above and below. The hover fill floats inside the
   row on a radius, so the rules stay unbroken while the row lights. */
.choice{position:relative;isolation:isolate;display:grid;grid-template-columns:12px minmax(0,1fr) auto;
  align-items:center;gap:var(--s4);width:100%;min-height:64px;padding:var(--s4) var(--s3);
  text-align:left;cursor:pointer;background:none;border:0;border-top:var(--hair) solid var(--rule);
  font:400 var(--t-lead)/1.25 var(--serif);letter-spacing:var(--tr-lead);color:var(--ink);
  -webkit-tap-highlight-color:transparent;touch-action:manipulation;
  transition:opacity var(--d-3) var(--e-out)}
.choice:last-child{border-bottom:var(--hair) solid var(--rule)}
.choice::before{content:"";position:absolute;inset:5px 0;z-index:-1;border-radius:var(--r-s);
  background:var(--paper-3);opacity:0;transform:scale(.99);
  transition:opacity var(--d-1) var(--e-out),transform var(--d-press) var(--e-press),background-color var(--d-1) var(--e-out)}
.choice .lbl{display:block;transition:transform var(--d-2) var(--e-out)}

/* the dot: the only place --signal appears in the interface. It means
   "this is the one that moves." */
.choice .dot{width:8px;height:8px;border-radius:50%;background:none;
  box-shadow:inset 0 0 0 1px var(--ink-4);
  transition:background-color var(--d-2) var(--e-out),width var(--d-2) var(--e-out),transform var(--d-press) var(--e-press)}

/* the key that does it. Shown only where there is a keyboard to press it. */
.choice .key{display:inline-flex;align-items:center;justify-content:center;
  min-width:24px;height:24px;padding:0 7px;border-radius:var(--r-xs);
  font:500 12px/1 var(--sans);letter-spacing:0;color:var(--ink-2);
  box-shadow:inset 0 0 0 1px var(--rule);
  transition:color var(--d-1) var(--e-out),box-shadow var(--d-1) var(--e-out)}
.choice .chev{display:none;color:var(--ink-3)}

@media (hover:hover) and (pointer:fine){
  .choice:hover::before{opacity:1;transform:none}
  .choice:hover .key{color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink-3)}
}
@media (hover:none),(pointer:coarse){
  .choice .key{display:none}
  .choice .chev{display:flex}
}
.choice:focus-visible::before{opacity:1;transform:none}
/* considered: the dot becomes a short length of line, and the words move along it */
.choice:focus-visible .dot,.choice.lit .dot{width:26px;border-radius:4px;background:var(--signal);box-shadow:none}
.choice:focus-visible .lbl,.choice.lit .lbl{transform:translateX(16px)}
.choice.lit::before{opacity:1;transform:none}
@media (hover:hover) and (pointer:fine){
  .choice:hover .dot{width:26px;border-radius:4px;background:var(--signal);box-shadow:none}
  .choice:hover .lbl{transform:translateX(16px)}
}

/* A touch preview belongs beside the action. Leave every figure in view. */
.choice .confirm{display:none;font:500 var(--t-caption)/1.25 var(--sans);color:var(--ink-2);white-space:nowrap}
.choices:not(.decided) .armed .confirm{display:block}
.choices:not(.decided) .armed :is(.key,.chev){display:none}

/* Pressed: the row gives under the finger. The rules do not move; the fill,
   the dot and the words do. */
.choice:active::before{opacity:1;transform:none;background:var(--rule-soft)}
.choice:active .dot{width:34px}
.choice:active .lbl{transform:translateX(24px)}

/* Decided: the row you chose holds; the other one leaves the sheet. */
.choices.decided .choice{cursor:default;pointer-events:none}
.choice.chosen::before{opacity:1;transform:none}
.choice.chosen .dot{width:34px;border-radius:4px;background:var(--signal);box-shadow:none}
.choice.chosen .lbl{transform:translateX(24px)}
.choice.declined{opacity:0;transition-duration:var(--d-2)}

/* one advance control, one verb */
.advance{display:inline-flex;align-items:center;gap:var(--s2);
  min-height:48px;padding:14px var(--s6);text-decoration:none;
  font:500 var(--t-sub)/1 var(--sans);letter-spacing:var(--tr-sub);
  color:var(--paper);background:var(--ink);border:0;border-radius:var(--r-pill);cursor:pointer;
  -webkit-tap-highlight-color:transparent;touch-action:manipulation;
  opacity:0;visibility:hidden;
  transition:opacity var(--d-3) var(--e-enter),background-color var(--d-1) var(--e-out),box-shadow var(--d-2) var(--e-out),transform var(--d-press) var(--e-press)}
.advance.show{opacity:1;visibility:visible}
@media (hover:hover){.advance:hover{background:#000}
  .advance:not(.quiet):hover{box-shadow:0 1px 1px rgba(0,0,0,.08),0 14px 26px -14px rgba(0,0,0,.55)}}
.advance:active{transform:scale(.97)}
.advance.quiet{background:none;color:var(--ink-2);padding:12px var(--s1);min-height:44px}
@media (hover:hover){.advance.quiet:hover{background:none;color:var(--ink)}}
.advance svg{transition:transform var(--d-2) var(--e-out)}
@media (hover:hover){.advance:hover svg{transform:translateX(3px)}}

/* Focus is never removed. It is the primary control of the experience, and the
   old rule set outline:none on :focus-visible. */
:focus-visible{outline:2px solid var(--focus);outline-offset:4px;border-radius:var(--r-xs)}
.choice:focus-visible{outline-offset:-2px;border-radius:var(--r-s)}

kbd{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;
  padding:0 5px;border-radius:5px;font:500 11px/1 var(--sans);color:var(--ink-2);
  box-shadow:inset 0 0 0 1px var(--rule)}

/* the way past the header, for the keyboard: hidden until it has focus */
.skip{position:fixed;z-index:20;left:var(--s4);top:var(--s3);padding:var(--s2) var(--s4);border-radius:var(--r-pill);
  background:var(--ink);color:var(--paper);font:500 var(--t-caption)/1.4 var(--sans);transform:translateY(-200%)}
.skip:focus-visible{transform:none}
#room:focus{outline:none}
.vh{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;
  clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0}
`;

/* ---------------------------------------------------------------------------
   CHROME — the frame's two edges, the begin screen, the turn, the ending.
   --------------------------------------------------------------------------- */
/* what both chapters share while a moment is open */
export const STAGE = `
/* — the stage. While a moment is open, in either chapter, its drawing keeps the whole width of
     the window, as it had on the cover, and runs up behind the header; the
     words stand under it in one band. The six drawings are one place seen
     from one camera, so going on is travelling along the line. — */
#stage[data-phase="choose"] .frame,#stage[data-phase="voices"] .frame,#stage[data-phase="turn"] .frame,#stage[data-phase="pause"] .frame,#stage[data-phase="intro"] .frame{max-width:none}
.ch{grid-area:h;display:flex;flex-wrap:wrap;align-items:baseline;gap:var(--s1) var(--s4);padding-bottom:var(--s3);margin-bottom:var(--s4);
  border-bottom:var(--hair) solid var(--rule)}
.ch .title{font:400 var(--t-lead)/1.15 var(--serif);letter-spacing:var(--tr-lead);margin:0}
.ch .title+.change,.ch .change+.change{margin:0;padding:0;border:0}
.ch .change{max-width:none}
#progress .n{flex:none}
/* on a phone the reading comes first: a lower plate, a tighter head */
@media (max-width:700px){
  #stage:not([data-cover]):not([data-phase="end"]) #room{gap:var(--s3);padding-top:0}
  #stage:not([data-cover]):not([data-phase="end"]) #scene{aspect-ratio:2.25}
  .ch{padding-bottom:0;margin-bottom:var(--s3);border-bottom:0;gap:2px var(--s3)}
  .ch .change{line-height:1.35}
  #text:has(#choices) .sit{font-size:var(--t-sub);margin-bottom:var(--s2)}
  #text:has(#choices) .sit.lede{font-size:var(--t-lead);line-height:1.28}
  #text:has(#choices) .choice{min-height:54px;padding-top:var(--s3);padding-bottom:var(--s3)}
}
/* a shorter phone: nothing the reader needs may start out below the fold */
@media (max-width:559px) and (max-height:740px){
  #stage:not([data-cover]):not([data-phase="end"]) #scene{aspect-ratio:2.6}
  #stage:not([data-cover]):not([data-phase="end"]) #room{gap:var(--s2)}
  #stage #room:has(#choices){padding-bottom:var(--s1)}
  .cb.low{margin-top:var(--s2)}
  .ch{margin-bottom:var(--s2)}
  .ch .change{font-size:13px;line-height:1.32}
  #text:has(#choices) .sit{font-size:14.5px;line-height:1.38;margin-bottom:6px}
  #text:has(#choices) .sit.lede{font-size:18.5px;line-height:1.25;margin-bottom:var(--s2)}
  #text:has(#choices) .choice{min-height:46px;padding-top:var(--s2);padding-bottom:var(--s2)}
}
@media (max-width:559px) and (max-height:610px){
  #stage{--rail-h:46px;--side:16px}
  #stage:not([data-cover]):not([data-phase="end"]) #scene{aspect-ratio:3;max-height:19svh}
  .ch,.stakes{margin-bottom:var(--s1)}
  #text:has(#choices) .choice{min-height:44px}
}
#text:has(.ch){grid-template-areas:"h h" "a b" "c b";grid-template-rows:auto auto 1fr}
.sit.lede{text-wrap:pretty}
#text:has(#choices) .sit:last-child{margin-bottom:0}
@media (max-width:899px){#text:has(.ch){grid-template-areas:"h" "a" "b" "c";grid-template-rows:none}}
@media (min-width:560px) and (min-height:501px),(max-width:559px){
  #stage:not([data-cover]):not([data-phase="end"]) #room{margin:0 calc(50% - 50vw);padding-left:calc(50vw - 50%);padding-right:calc(50vw - 50%)}
  #stage:not([data-cover]):not([data-phase="end"]) #scene{width:auto;margin:0 calc(50% - 50vw)}
  #stage:not([data-cover]):not([data-phase="end"]) #sy-world{mask:none}
}
#stage:not([data-cover]):not([data-phase="end"]) #scene>svg{-webkit-mask-image:linear-gradient(transparent,#000 5%,#000 92%,transparent);mask-image:linear-gradient(transparent,#000 5%,#000 92%,transparent)}
@media (min-width:701px) and (max-width:899px){#stage:not([data-cover]):not([data-phase="end"]) #scene{aspect-ratio:2.3;max-height:44svh}}
@media (min-width:900px) and (min-height:501px){
  #stage{--band:308px}
  #stage:not([data-cover]):not([data-phase="end"]):not([data-phase="begin"]) #room{grid-row:1/3;padding-top:0;gap:var(--s4)}
  #stage:not([data-cover]):not([data-phase="end"]):not([data-phase="begin"]) .rail.top{position:relative;z-index:3}
  #stage:not([data-cover]):not([data-phase="end"]):not([data-phase="begin"]) #scene{aspect-ratio:auto;max-height:none;height:max(160px,calc(100svh - var(--rail-h) - var(--band)));padding-top:26px}
  #stage[data-phase="choose"] #scene::before,#stage[data-phase="voices"] #scene::before{display:none}
  #stage[data-phase="voices"] #text:has(.voices2){grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);column-gap:var(--s8)}
  #text:has(#choices),#stage[data-return] #text{grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);column-gap:var(--s9)}
  #text:has(#choices) .sit{font-size:var(--t-sub);line-height:1.5;margin-bottom:var(--s2);max-width:38em}
  #text:has(#choices) .sit.lede{font-size:26px;line-height:1.3;margin-bottom:var(--s3);max-width:26em}
  #text:has(#choices) .choice{min-height:58px;padding-top:var(--s3);padding-bottom:var(--s3)}
}
@media (min-width:1700px) and (min-height:900px){#stage{--band:370px}#text:has(#choices) .sit.lede{font-size:32px}}

/* A short tablet still has room for the reading and the choices side by side.
   Keep the drawing above both, at the same height through the answer. */
@media (min-width:560px) and (max-width:899px) and (min-height:501px){
  #stage:not([data-phase="begin"]):not([data-phase="end"]) #scene{max-height:clamp(116px,100svh - 426px,44svh)}
  #text:has(#choices){grid-template-areas:"h h" "a b";grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);
    grid-template-rows:auto 1fr;column-gap:var(--s5)}
  .cb.low{margin-top:0}
  #text:has(#choices) .choice{min-height:50px;font-size:19px;padding:var(--s2)}
  #text:has(#choices) .sit{font-size:16px;line-height:1.4;margin-bottom:var(--s2)}
  #text:has(#choices) .sit.lede{font-size:20px;line-height:1.28}
}
@media (min-width:560px) and (max-width:899px) and (min-height:501px) and (max-height:700px){
  #stage:not([data-phase="begin"]):not([data-phase="end"]) #room{gap:var(--s3);padding-top:0}
  .ch{border:0;margin-bottom:var(--s2);padding-bottom:0}
  .ch .change{font-size:15px;line-height:1.32}
}

/* In landscape the title sits above the drawing. The right column belongs
   to the question and its answers. The text layer lets taps reach the lever. */
@media (max-height:500px) and (min-width:560px){
  #stage:not([data-phase="begin"]):not([data-phase="end"]) #room{
    grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);column-gap:var(--s4);padding-top:var(--room-top)}
  #stage:not([data-phase="begin"]):not([data-phase="end"]) #scene{
    --head:96px;top:var(--head);margin-top:var(--head);
    height:calc(100svh - 2 * var(--rail-h) - var(--room-top) - var(--head) - env(safe-area-inset-bottom,0px))}
  #stage:not([data-phase="end"]) #text:has(.ch){display:grid;grid-column:1/-1;grid-row:1/-1;
    grid-template-columns:subgrid;column-gap:normal;grid-template-rows:auto 1fr;grid-template-areas:"h a" "h b";pointer-events:none}
  #text:has(.ch) .ch{display:block;align-self:start;border:0;margin:0;padding:0;pointer-events:auto}
  #text:has(.ch) .change{font-size:14px;line-height:1.3;margin-top:var(--s1)}
  #text:has(.ch) .ca{pointer-events:auto}
  #stage #text:has(.ch) .cb.low{align-self:end;margin-top:var(--s2);pointer-events:auto}
  #text:has(#choices) .sit{font-size:15px;line-height:1.28;margin-bottom:var(--s1)}
  #text:has(#choices) .sit.lede{font-size:18px;line-height:1.24}
  #text:has(#choices) .choice{min-height:44px;font-size:17px;line-height:1.18;padding:var(--s1) var(--s2);gap:var(--s2)}
  .stakes{margin-bottom:var(--s1)}
}
@media (max-height:355px) and (min-width:560px), (max-height:390px) and (min-width:560px) and (max-width:639px){
  #stage{--rail-h:46px;--side:14px;--room-top:6px}
  #stage:not([data-phase="begin"]):not([data-phase="end"]) .frame{grid-template-rows:var(--rail-h) minmax(0,1fr) var(--s6)}
  #stage #text:has(.ch) .cb.low{margin-top:var(--s1)}
  #stage:not([data-phase="begin"]):not([data-phase="end"]) #room{grid-template-columns:minmax(0,2fr) minmax(0,3fr)}
  #text:has(#choices) .sit{font-size:14px}
  #text:has(#choices) .sit.lede{font-size:16px}
  #text:has(#choices) .choice{font-size:16px}
  #text:has(.ch) .change{font-size:13px}
}

/* the drawing answers the hand. .tag names what the thing under the pointer
   does; .ring is drawn once, at the first junction, round the thing that can
   be used. */
#scene.can{cursor:pointer}
.tag{position:absolute;z-index:3;left:0;top:0;padding:8px 12px;border-radius:var(--r-pill);background:var(--ink);color:var(--paper);
  font:500 var(--t-caption)/1 var(--sans);white-space:nowrap;pointer-events:none;opacity:0;margin-top:4px;
  transition:opacity var(--d-1) var(--e-out),margin var(--d-2) var(--e-out)}
.tag.on{opacity:1;margin-top:0}
.ring{position:absolute;z-index:3;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;pointer-events:none;
  box-shadow:inset 0 0 0 1.5px var(--signal);opacity:0}
/* a voice looks at one part of the picture, and the rest goes quiet */
#sy-world *{transition-property:opacity,fill,stroke,transform,stroke-dashoffset,visibility}
#sy-world .dim{opacity:.16}
/* going on: the junction behind and the junction ahead, end to end */
.ghost{position:absolute;pointer-events:none}
.ghost>div{width:100%;height:100%}
.ghost svg{display:block}
#stage[data-pan] #scene .ghost svg{overflow:visible}
#stage[data-pan] #scene svg{overflow:hidden}
#stage[data-pan] .rail.top{background:linear-gradient(var(--paper-2) 62%,transparent)}
/* the words keep their band while the drawing goes by above it */
#stage[data-pan] #text{position:relative;z-index:2}
#stage[data-pan] #text::before{content:"";position:absolute;z-index:-1;left:calc(50% - 50vw);width:100vw;top:-44px;height:100vh;background:linear-gradient(transparent,var(--paper-2) 36px);pointer-events:none}
#stage[data-pan] #text>*{opacity:0;transition:opacity 180ms var(--e-out)}
#stage[data-pan="on"] #text>*{opacity:1;transition-duration:320ms}
#stage[data-pan] #scene{background:none;z-index:1}
/* the route on the rail says what it remembers */
#snote{color:var(--ink-2);opacity:0;transition:opacity var(--d-2) var(--e-out);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
#snote.on{opacity:1}
@media (max-width:899px){#snote{display:none}}
`;

export const FRONT = `
/* — the front door (chapter one's cover). The name and the question on the
     frame's left edge, the way in under them, and the first junction drawn from
     one side of the window to the other behind the words. Keyed on data-cover,
     which only chapter one sets. — */
.f-name,.f-ask{font-family:var(--serif);color:var(--ink);font-optical-sizing:auto}
.f-name{font-size:var(--f-name);line-height:1;letter-spacing:-.035em;margin-left:-.035em}
.f-ask{font-size:var(--f-ask);line-height:1.28;letter-spacing:-.012em;max-width:20em;margin-top:.55em;text-wrap:balance}
.f-sub{font:400 max(14px,calc(var(--f-ask)*.6))/1.5 var(--serif);color:var(--ink-2);margin-top:.75em;text-wrap:balance}
/* the cover is the question and nothing else: the place it happens in comes up
   round it as the words leave */
#scene .env{transition:opacity 900ms var(--e-out)}
#stage[data-cover] #scene .env{opacity:0}
/* The name and the drawing share the height of a laptop. Leave a clear
   strip of paper between the question and the roof as the trolley rolls in. */
#stage{--f-name:clamp(76px,min(14svh,18vw),168px);--f-ask:clamp(23px,3.5svh,38px);--f-under:clamp(-116px,-11svh,-52px)}
#stage[data-cover] .wordmark,#stage[data-cover] .chapters{visibility:hidden}
.to-next{display:none}
#stage[data-cover] .to-next{display:inline}
#stage[data-cover] .rail.bot,#stage[data-cover] .rail.top{position:relative;z-index:3}
/* the room takes the whole window, so the drawing can run to its edges; the
   words keep the frame's */
#stage[data-cover] #room,#stage[data-settle] #room{margin:0 calc(50% - 50vw);padding-left:calc(50vw - 50%);padding-right:calc(50vw - 50%)}
#stage[data-cover] #room{grid-row:2/4;gap:0;padding-top:0;padding-bottom:calc(var(--rail-h) + var(--s2))}
/* and stand nearer its edge than a page of reading would, as on a poster */
#stage[data-cover] .frame{max-width:none}
#stage[data-cover] #lede{text-align:left;padding-top:var(--s4);position:relative;z-index:2;pointer-events:none}
#stage[data-cover] #scene{flex:1 1 0;min-height:180px;aspect-ratio:auto;max-height:none;width:auto;
  margin:0 calc(50% - 50vw) var(--f-under);
  -webkit-mask-image:linear-gradient(#000 78%,transparent);mask-image:linear-gradient(#000 78%,transparent)}
/* back part-way: any of the six drawings, some of them tall, and two buttons.
   The drawing keeps to the space between the words and the way in. */
#stage[data-cover="back"] #scene{margin-top:var(--s2);margin-bottom:-24px;
  -webkit-mask-image:linear-gradient(transparent,#000 12%,#000 86%,transparent);mask-image:linear-gradient(transparent,#000 12%,#000 86%,transparent)}
#stage[data-cover="back"] .b-meta{display:none}
/* it runs off the window, so its own edges do not fade */
#stage[data-cover] #sy-world{mask:none}
#stage[data-cover] #text{position:relative;z-index:2;pointer-events:none}
#stage[data-cover] #text a,#stage[data-cover] #text button{pointer-events:auto}
#stage[data-cover] .front .b-go{position:static;display:flex;flex-wrap:wrap;align-items:center;gap:var(--s5);margin:0;padding:0;background:none}
#stage[data-cover] .front .b-go .advance:not(.quiet){width:auto;min-height:60px;padding:0 var(--s8);gap:var(--s3);font:600 var(--t-body)/1 var(--sans);letter-spacing:var(--tr-body);
  box-shadow:0 1px 1px rgba(0,0,0,.08),0 12px 28px -12px rgba(0,0,0,.5)}
#stage[data-cover] .front .b-go .quiet{width:auto}
.front .b-go .advance svg{width:16px;height:16px}
@media (hover:hover){.front .b-go .advance:hover svg{transform:translateX(4px)}}
.front .b-meta{margin-top:var(--s4);text-wrap:balance}
/* Begin: the words leave, then the drawing comes down into the plate */
#stage[data-leave] #lede,#stage[data-leave] .rail{opacity:0;transition:opacity 200ms var(--e-out)}
#stage .rail{transition:opacity var(--d-3) var(--e-out)}
#stage[data-settle] #scene{background:none!important;transform-origin:0 0}
#stage[data-settle] #scene::before,#stage[data-settle] #scene::after{display:none}

@media (min-width:701px) and (max-width:899px){#stage{--f-name:min(18vw,14svh);--f-ask:min(32px,3.5svh);--f-under:-40px}}
@media (min-width:701px) and (max-height:660px){
  #stage{--f-name:13svh;--f-ask:22px;--f-under:-32px}
  #stage[data-cover] #lede{padding-top:var(--s1)}
  #stage[data-cover] #scene{min-height:120px}
  #stage[data-cover] .front .b-go .advance:not(.quiet){min-height:48px;padding:0 var(--s7)}
  .f-ask{max-width:none}
  .front .b-meta{margin-top:var(--s2)}
}
/* a phone: the name is set to the width of the glass */
@media (max-width:700px){
  #stage{--f-name:calc((100vw - 2 * var(--side)) / 4.75);--f-ask:clamp(21px,5.8vw,25px);--f-under:-8px}
  #stage[data-cover] #scene{min-height:150px;margin-top:0;margin-bottom:var(--f-under)}
  #stage[data-cover] .front .b-go{gap:var(--s2)}
  #stage[data-cover] .front .b-go .advance:not(.quiet){width:100%;justify-content:center;min-height:56px;padding:0 var(--s4);white-space:nowrap}
  .front .b-go .advance.quiet{margin:0 auto}
  .front .b-meta{margin-top:var(--s3)}
}
@media (max-width:360px){#stage{--f-ask:18px}.f-sub{display:none}#stage[data-cover] #scene{min-height:130px}#stage[data-cover] .colophon{gap:var(--s3)}}
/* a phone held sideways: the same poster, cut low */
@media (max-height:500px) and (min-width:560px){
  #stage{--f-name:min(60px,15svh);--f-ask:17px;--f-under:-28px}
  .f-sub{display:none}
  .f-ask{max-width:none}
  #stage[data-cover] #room{display:flex;grid-row:1/4;padding-top:0;padding-bottom:var(--rail-h)}
  #stage[data-cover] #lede{padding-top:var(--s2)}
  #stage[data-cover] #lede .f-ask{margin-top:var(--s1)}
  #stage[data-cover] #scene{position:relative;height:auto;min-height:0;margin-top:0}
  #stage[data-cover] .front .b-go .advance:not(.quiet){width:auto;min-height:46px;padding:0 var(--s6)}
  #stage[data-cover="back"] #scene{margin-top:var(--s1);margin-bottom:-6px}
  .front .b-meta{display:none}
}
`;

export const CHROME = `
.rail{min-width:0;display:flex;align-items:center;gap:var(--s4);
  font:400 var(--t-caption)/1 var(--sans);color:var(--ink-2)}
.rail.top{grid-row:1;grid-column:1;display:grid;grid-template-columns:1fr auto 1fr}
.rail.bot{grid-row:3;grid-column:1;justify-content:space-between}
.rail a{color:inherit;text-decoration:none}

.wordmark{justify-self:start;display:inline-flex;align-items:center;min-height:44px;
  font:600 var(--t-sub)/1 var(--sans);letter-spacing:var(--tr-sub);color:var(--ink)!important}

/* The chapters, as a segmented control: where you are is always visible, and
   the other chapter is one press away. */
.chapters{justify-self:center;display:flex;gap:2px;padding:2px;border-radius:var(--r-pill);
  background:var(--paper-3)}
.chapters a{display:inline-flex;align-items:center;gap:var(--s2);min-height:32px;padding:0 var(--s4);
  -webkit-tap-highlight-color:transparent;touch-action:manipulation;
  border-radius:var(--r-pill);color:var(--ink-2);white-space:nowrap;
  transition:color var(--d-1) var(--e-out),background-color var(--d-1) var(--e-out)}
.chapters .cn{font-weight:600;font-variant-numeric:tabular-nums}
@media (hover:hover){.chapters a:not([aria-current]):hover{color:var(--ink);background:rgba(0,0,0,.04)}}
.chapters a[aria-current="page"]{color:var(--ink);background:var(--paper);
  box-shadow:0 0 0 .5px rgba(0,0,0,.08),0 1px 2px rgba(0,0,0,.06)}

/* Sound: a labelled control. A labelled control is more Ive than a clever glyph,
   and nobody ever knew which of the old diamonds meant on. */
#sound{justify-self:end;display:inline-flex;align-items:center;gap:var(--s2);min-height:44px;
  -webkit-tap-highlight-color:transparent;touch-action:manipulation;
  padding:0 var(--s1);font:400 var(--t-caption)/1 var(--sans);color:var(--ink-2);
  background:none;border:0;cursor:pointer;transition:color var(--d-1) var(--e-out)}
@media (hover:hover){#sound:hover{color:var(--ink)}}
#sound svg{width:14px;height:14px}
#sound .off{display:none}
#sound[aria-pressed="false"] .on{display:none}
#sound[aria-pressed="false"] .off{display:block}

/* Progress. Ticks that are also the record of your hands: a tick drawn in
   --signal-ink means that choice used a person as a means. By the last one the
   rail is a permanent, readable account of what you did. */
#progress{display:flex;align-items:center;gap:var(--s3)}
/* the track belongs to the play: the cover and the ending draw their own */
#stage[data-phase="begin"] #progress,#stage[data-phase="end"] #progress{display:none}
#progress .n{font-variant-numeric:tabular-nums;font-weight:500;min-width:3.2em}
#progress .ticks{display:flex;gap:6px}
#progress i{width:28px;height:2px;border-radius:1px;background:var(--rule);
  transition:background-color var(--d-2) var(--e-out),transform var(--d-2) var(--e-out)}
#progress i.now{background:var(--ink);transform:scaleY(2)}
#progress i.side{background:var(--ink-3)}   /* three lightness steps: unplayed, side, means — not hue alone */
#progress i.means{background:var(--signal-ink)}

.rail .aside{display:flex;align-items:center;gap:var(--s5);min-width:0}
#hint{display:flex;align-items:center;gap:5px;white-space:nowrap;color:var(--ink-2)}
.colophon{display:flex;align-items:center;gap:var(--s5);white-space:nowrap}
.colophon a{color:var(--ink-2);transition:color var(--d-1) var(--e-out)}
/* a quiet link draws its own line under the pointer, left to right */
.colophon a,.advance.quiet{background:linear-gradient(currentColor,currentColor) 0 calc(50% + .72em)/0 1px no-repeat}
.colophon a{padding:var(--s2) 0;transition:color var(--d-1) var(--e-out),background-size var(--d-2) var(--e-out)}
.advance.quiet{border-radius:0;transition:opacity var(--d-3) var(--e-enter),color var(--d-1) var(--e-out),background-size var(--d-2) var(--e-out)}
@media (hover:hover){.colophon a:hover,.advance.quiet:hover{color:var(--ink);background:linear-gradient(currentColor,currentColor) 0 calc(50% + .72em)/100% 1px no-repeat}}
#stage:not([data-phase="begin"]):not([data-phase="end"]) .rail .colophon{display:none}
#stage[data-phase="begin"] #hint,#stage[data-phase="end"] #hint{display:none}
@media (hover:none),(pointer:coarse){#hint{display:none}}

/* — the begin screen. It is the first moment's own plate with a title set
     where the words will be, so pressing Begin does not change pages: the
     title leaves, the drawing stays, and something starts to move. — */
.b-what{font:500 var(--t-caption)/1.4 var(--sans);color:var(--ink-2);margin-bottom:var(--s4)}
.b-title{font:400 var(--t-display)/1.04 var(--serif);letter-spacing:var(--tr-display);
  color:var(--ink);text-wrap:balance}
.b-sub{font:400 var(--t-body)/1.5 var(--serif);letter-spacing:var(--tr-body);
  color:var(--ink-2);margin-top:var(--s4);max-width:30rem;text-wrap:pretty}
.b-note{font:400 var(--t-sub)/1.5 var(--serif);letter-spacing:var(--tr-sub);
  color:var(--ink-2);margin-top:var(--s3);max-width:30rem;text-wrap:pretty}
.b-act{display:flex;flex-direction:column;align-items:flex-start;gap:var(--s5)}
.b-meta{font:400 var(--t-caption)/1.4 var(--sans);color:var(--ink-2)}
/* Begin is the one thing to do on the cover, so on one column it never falls
   below the fold: it rides the bottom edge of the room until its own place in
   the text arrives. (#text goes block, and the columns step aside with
   display:contents, so its containing block is the whole of the words.) */
@media (max-width:899px){
  #stage[data-phase="begin"] #text{display:block}
  #stage[data-phase="begin"] #text .cb,#stage[data-phase="begin"] #text .b-act{display:contents}
  #stage[data-phase="begin"] .b-go{position:sticky;bottom:0;z-index:2;margin-top:var(--s6);
    padding:var(--s5) 0 var(--s3);background:linear-gradient(rgba(251,251,253,0),var(--paper-2) var(--s5))}
  #stage[data-phase="begin"] .b-go .advance{width:100%;justify-content:center}
}

/* — the turn between moments: the words leave first, the drawing a beat after;
     a title card holds the white for a breath; the next drawing rises into
     place and only then does anything move. Driven by data-turn on #stage. — */
#card{grid-row:2;grid-column:1;align-self:center;justify-self:center;z-index:2;
  display:flex;flex-direction:column;align-items:center;gap:var(--s3);text-align:center;
  max-height:100%;overflow:auto;visibility:hidden;pointer-events:none;opacity:0;transform:translateY(8px);
  transition:opacity 280ms var(--e-out),transform 280ms var(--e-out),visibility 0s 280ms}
#card .card-n{font:500 var(--t-caption)/1 var(--sans);color:var(--ink-2);font-variant-numeric:tabular-nums}
#card .card-t{font:400 var(--t-display)/1.04 var(--serif);letter-spacing:var(--tr-display);color:var(--ink);text-wrap:balance}
#card .card-b{font:400 clamp(17px,1.5vw,22px)/1.5 var(--serif);color:var(--ink-2);max-width:31em;margin-top:var(--s2);padding:0 var(--s5);text-wrap:balance}
#card .card-b:empty{display:none}
#stage[data-card] #card{visibility:visible;pointer-events:auto;opacity:1;transform:none;
  transition:opacity 480ms var(--e-enter),transform 640ms var(--e-enter)}
#stage[data-card] #card .advance{visibility:visible;opacity:1}
#card .advance:focus-visible{outline-offset:-2px}
@media (max-height:400px){
  #card{gap:var(--s1)}
  #card .card-b{font-size:16px;line-height:1.35;padding:0 var(--s2)}
}

#stage[data-turn] #text,#stage[data-turn]:not([data-keep]) #scene{opacity:0}
#stage[data-turn="out"] #text{transform:translateY(-6px);
  transition:opacity 200ms var(--e-out),transform 240ms var(--e-out)}
#stage[data-turn="out"]:not([data-keep]) #scene{transform:scale(.985);
  transition:opacity 300ms var(--e-out) 80ms,transform 380ms var(--e-out) 80ms}
#stage[data-turn="pre"] #text,#stage[data-turn="pre"]:not([data-keep]) #scene{transform:translateY(14px);transition:none}
#stage[data-turn] #room{pointer-events:none}

/* — the ending. The plate is gone and the sheet scrolls like a document; the
     record of every moment is drawn at the top of it. — */
#stage[data-phase="end"] #scene{display:none}
#text.ending{display:block}
.end-title{font:400 var(--t-display)/1.04 var(--serif);letter-spacing:var(--tr-display);text-wrap:balance;
  color:var(--ink);margin-top:var(--s5);margin-bottom:var(--s3)}
.end-lead{font:400 var(--t-caption)/1.4 var(--sans);color:var(--ink-2);margin-bottom:var(--s6);max-width:34rem}

/* the record: every plate as you left it, with what you did and the name of
   what changed */
.record{list-style:none;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));
  gap:var(--s7) var(--s6);margin-bottom:var(--s9)}
.rec figure{margin:0}
.rec .plate{aspect-ratio:1280/400;border-bottom:var(--hair) solid var(--rule)}
.rec .plate svg{width:100%;height:100%;display:block;overflow:visible}
.rec figcaption{display:flex;flex-direction:column;gap:2px;margin-top:var(--s3)}
.rec .rt{font:600 var(--t-caption)/1.4 var(--sans);color:var(--ink-2)}
.rec .rc{font:400 var(--t-sub)/1.4 var(--serif);letter-spacing:var(--tr-sub);color:var(--ink)}
.rec.means .rc{color:var(--signal-ink)}
.rec .rterm{font:italic 400 var(--t-caption)/1.4 var(--sans);color:var(--ink-2)}
.record.one{grid-template-columns:minmax(0,1fr);margin-bottom:var(--s8)}

/* after the record, the ending uses the stage's own grid: what your path
   says on the left, the five voices on the right; then the way on, with the
   button where Begin was. */
.end-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-areas:"a b";
  column-gap:var(--s8);align-items:start}
.end-grid+.end-grid{margin-top:var(--s9);padding-top:var(--s7);border-top:var(--hair) solid var(--rule)}
.end-grid .cb.low{align-self:end}

.rules-lead{font:500 var(--t-caption)/1.4 var(--sans);color:var(--ink-2);margin-bottom:var(--s3)}
.rules{list-style:none;margin-bottom:var(--s7)}
.rules li{display:grid;grid-template-columns:8rem 1fr;gap:var(--s4);padding:var(--s3) 0;
  border-top:var(--hair) solid var(--rule)}
.rules li:last-child{border-bottom:var(--hair) solid var(--rule)}
.rules .rt{font:600 var(--t-caption)/1.6 var(--sans);color:var(--ink-2)}
.rules .rc{font:400 var(--t-sub)/1.5 var(--serif);letter-spacing:var(--tr-sub);color:var(--ink)}
.rules .rg{display:block;margin-top:var(--s1);font:400 var(--t-caption)/1.5 var(--sans);letter-spacing:0;color:var(--ink-2)}
.rules li.governs .rt{color:var(--ink)}

.endline{font:400 var(--t-body)/1.6 var(--serif);letter-spacing:var(--tr-body);
  color:var(--ink);margin-bottom:var(--s5);text-wrap:pretty}
.endline.quiet{color:var(--ink-2)}
.endline.last{color:var(--ink-2);margin-top:var(--s6);margin-bottom:0;font-size:var(--t-sub)}
.clead{font:500 var(--t-caption)/1.4 var(--sans);color:var(--ink-2);margin-bottom:var(--s3)}
.navrow{display:flex;flex-direction:column;align-items:flex-start;gap:var(--s2)}
.end-colophon{margin-top:var(--s9);padding-top:var(--s5);border-top:var(--hair) solid var(--rule);
  display:flex;flex-direction:column;gap:var(--s2);
  font:400 var(--t-caption)/1.5 var(--sans);color:var(--ink-2)}
.end-colophon .src{max-width:40rem}
.end-colophon .credit{align-self:center;margin:var(--s8) 0 var(--s6);text-align:center;
  font:italic 400 var(--t-sub)/1.5 var(--serif);letter-spacing:var(--tr-sub);color:var(--ink-2)}
.end-colophon .credit::before{content:"";display:block;width:var(--s6);height:var(--hair);margin:0 auto var(--s4);background:var(--ink-3)}

@media (max-width:899px){
  .record{grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--s6) var(--s5)}
  .end-grid{grid-template-columns:minmax(0,1fr);grid-template-areas:"a" "b"}
  .end-grid .cb{margin-top:var(--s4)}
  .end-grid+.end-grid{margin-top:var(--s8)}
}
@media (max-width:700px){
  .chapters a{padding:0 var(--s3);min-height:36px}
  .chapters .ct{display:none}
  .chapters a[aria-current="page"] .ct{display:inline}
  #sound .slabel{display:none}
  #sound{min-width:44px;justify-content:center}
  .colophon{gap:var(--s4)}
  #progress i{width:20px}
  .choice{min-height:56px;padding:var(--s3) var(--s2);grid-template-columns:10px minmax(0,1fr) auto}
  .end-title{margin-top:var(--s4)}
  .rules li{grid-template-columns:1fr;gap:0}
  .voices{gap:var(--s3)}
  .vlead{margin-top:var(--s4)}
  #card .card-t{font-size:var(--t-title)}
}
@media (max-width:420px){.chapters a[aria-current="page"] .ct{display:none}}
@media (pointer:coarse){.chapters a{min-width:44px;min-height:44px;justify-content:center}}

/* Reduced motion: no travel, no transform. A short honest fade, and the trolley
   is drawn at the junction rather than driven to it. */
@media (prefers-reduced-motion:reduce){
  *{animation-duration:1ms!important;animation-iteration-count:1!important;
    transition-duration:.01ms!important;transition-delay:0ms!important;scroll-behavior:auto!important}
  .line,.voice,.endline,.clead,.cvoice,.did,.consequence,.born,.fate,.rec,.vlead,#card,#scene,#text{transform:none!important}
  /* …but words still arrive rather than cut in: opacity only, nothing travels */
  .line,.voice,.endline,.clead,.cvoice,.did,.consequence,.born,.fate,.rec,.vlead{transition:opacity 200ms var(--e-out)!important}
}
`;

/* ---------------------------------------------------------------------------
   THE YARD — chapter one as a track diagram, the way a signal box draws its
   territory: one main line, and at each of the six moments a loop that leaves
   it at the points and comes back. Staying on the main line is letting it
   run; taking the loop is turning it. A route is one path through the
   chapter, and there are sixty-four of them.

   One geometry, drawn at three sizes: large on the cover and the ending, a
   strip on the bottom rail while you play. The page sets data-s ("stay" |
   "act") on each .yseg; the class on the svg says how a set leg is drawn:
     (none)  solid signal: the route driven so far
     .all    and every leg not taken, dashed: the routes that are still there
   Signal, because the route is the hazard's own trail, abstracted.
   --------------------------------------------------------------------------- */
export const YARD = { n: 6, W: 840, E: 112, S: 112, M: 132, T: 80, P: 10, R: 30, NY: 180, start: 56 } as const;
const yr = (v: number) => Math.round(v * 10) / 10;
/* the yard's width for n junctions: the same entry and the same run-out */
const yardW = (n: number) => YARD.W - (YARD.n - n) * YARD.S;

/** The route as path commands, for the page to join: entry + one leg per
 *  junction + exit is a whole route the trolley can be driven along. Chapter
 *  two's rail uses the same yard with three junctions, one per rule. */
export function yardPaths(n: number = YARD.n) {
  const { E, S, M, T, P, R } = YARD, W = yardW(n);
  const x0: number[] = [], stay: string[] = [], act: string[] = [], loop: string[] = [];
  for (let k = 0; k < n; k++) {
    const a = E + k * S, x1 = a + S, p = a + P, q = x1 - P;
    const up = `C${yr(p + R * .55)} ${M} ${yr(p + R * .45)} ${T} ${p + R} ${T}` +
      `H${q - R}C${yr(q - R * .45)} ${T} ${yr(q - R * .55)} ${M} ${q} ${M}`;
    x0.push(a);
    stay.push(`H${x1}`);
    act.push(`H${p}${up}H${x1}`);
    loop.push(`M${p} ${M}${up}`);
  }
  return { M, x0, stay, act, loop, entry: `M${YARD.start} ${M}H${E}`, exit: `M${E + n * S} ${M}H${W - 4}`, exitC: `H${W - 4}` };
}

export function yard(o: { cls?: string; label?: string; nums?: boolean; n?: number } = {}): string {
  const n = o.n ?? YARD.n, W = yardW(n), { S, M, P, NY } = YARD, g = yardPaths(n);
  const box = o.nums ? `0 60 ${W} 134` : `0 58 ${W} 88`;
  let legs = "";
  for (let k = 0; k < n; k++) {
    const a = g.x0[k], head = `M${a} ${M}`;
    legs += `<g class="yseg" data-k="${k}" data-s="">` +
      `<path class="yl" d="${g.loop[k]}"/>` +
      `<path class="yg ys" d="${head}${g.stay[k]}"/><path class="yg ya" d="${head}${g.act[k]}"/>` +
      `<path class="yr ys" pathLength="1" d="${head}${g.stay[k]}"/><path class="yr ya" pathLength="1" d="${head}${g.act[k]}"/>` +
      `<circle class="yp" cx="${a + P}" cy="${M}" r="4"/>` +
      (o.nums ? `<text class="yn" x="${a + S / 2}" y="${NY}">${k + 1}</text>` : "") + `</g>`;
  }
  const a11y = o.label ? `role="img" aria-label="${esc(o.label)}"` : `aria-hidden="true"`;
  return `<svg class="yard${o.cls ? " " + o.cls : ""}" viewBox="${box}" preserveAspectRatio="xMidYMid meet" ${a11y} focusable="false">` +
    `<path class="yt" d="M8 ${M}H${W}"/><path class="yt" d="M8 ${M - 9}V${M + 9}"/>` +
    `<path class="yr ye" pathLength="1" d="${g.entry}"/><path class="yr yx" pathLength="1" d="${g.exit}"/>${legs}` +
    `<g class="ytro"><rect x="-24" y="-16" width="24" height="12" rx="3.5"/>` +
    `<circle cx="-17.5" cy="-2.6" r="2.6"/><circle cx="-6.5" cy="-2.6" r="2.6"/></g></svg>`;
}

/** After a choice, in either chapter: the five voices as one row of short
 *  names under a prompt, and the one place the voice you call speaks. The
 *  page wires the taps (aria-pressed on the token, the line into #speech). */
export function voiceRow(prompt: string): string {
  const V = STORY.voices;
  return `<div class="voices2 rise"><p class="vprompt">${prompt}</p>` +
    `<div class="vrow" role="group" aria-label="${esc(prompt)}">` +
    V.order.map((k: string, i: number) =>
      `<button type="button" class="tok" data-k="${k}" data-i="${i}" aria-pressed="false" aria-controls="speech">` +
      `<span class="cd" aria-hidden="true"></span>${V.short[k]}</button>`).join("") +
    `</div><div class="speech" id="speech" aria-live="polite"></div></div>`;
}

/** After a choice, in either chapter: the name philosophers have for it, folded
 *  under one line until the reader asks. {body} is the card's words, and
 *  T.disclose wires the button. */
export function learnBox(lead: string): string {
  return `<div class="more rise"><button type="button" class="ask" id="ask" aria-expanded="false" aria-controls="fact">` +
    `<span>${lead}</span>${icon("plus")}</button><aside class="fact" id="fact" aria-label="${esc(lead)}" hidden>{body}</aside></div>`;
}

/* ---------------------------------------------------------------------------
   EXPLORE — chapter one as a yard to play in: the cover, the moment's fact
   and voices, and the ending's switches. Chapter two's rules panel follows.
   --------------------------------------------------------------------------- */
export const EXPLORE = `
/* the yard. Stroke widths are in drawing units and set per size, so the
   route reads as the same weight of line on the rail and on the cover. */
.yard{display:block;width:100%;height:auto;overflow:visible;--yw:5;--yts:1.1}
.yard .yt,.yard .yl{fill:none;stroke:var(--rule);stroke-width:1.5;stroke-linecap:round;vector-effect:non-scaling-stroke;
  transition:stroke var(--d-2) var(--e-out)}
.yard .yr{fill:none;stroke:var(--signal);stroke-width:var(--yw);stroke-linecap:round;stroke-linejoin:round;
  stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset 420ms var(--e-out)}
.yard .yg{fill:none;stroke:var(--signal);stroke-width:calc(var(--yw) * .8);stroke-linecap:round;
  stroke-dasharray:2 12;opacity:0;transition:opacity var(--d-2) var(--e-out)}
.yard .yseg[data-s="stay"] .yr.ys,.yard .yseg[data-s="act"] .yr.ya,.yard.go .ye,.yard.done .yx{stroke-dashoffset:0}
.yard.all .yseg[data-s="stay"] .yg.ya,.yard.all .yseg[data-s="act"] .yg.ys{opacity:.75}
.yard .yp{fill:var(--paper-2);stroke:var(--ink-3);stroke-width:1.5;vector-effect:non-scaling-stroke;
  transition:fill var(--d-2) var(--e-out),stroke var(--d-2) var(--e-out)}
.yard .yseg[data-s="act"] .yp{fill:var(--ink);stroke:var(--ink)}
.yard .yn{font:500 14px/1 var(--sans);fill:var(--ink-2);text-anchor:middle;font-variant-numeric:tabular-nums;
  transition:fill var(--d-2) var(--e-out)}
.yard .yseg.now .yl,.yard .yseg.hl .yl{stroke:var(--ink-3)}
.yard .yseg.now .yp,.yard .yseg.hl .yp{stroke:var(--ink)}
.yard .yseg.sel .yn{fill:var(--ink);font-weight:700}
.yard .yseg.thrown .yn{fill:var(--signal-ink);font-weight:700}
.yard .ytro{offset-path:path('M${YARD.start} ${YARD.M}H${YARD.E}');offset-distance:0%;offset-rotate:0deg;transform:scale(var(--yts))}
.yard .ytro rect{fill:var(--signal)}
.yard .ytro circle{fill:var(--ink)}
.yard.big .yp{r:6}
@media (max-width:899px){.yard.big .yn{font-size:18px}}
@media (max-width:700px){
  .yard.big{--yw:9;--yts:1.9}
  .yard.big .yp{r:9}
  .yard.big .yn{font-size:36px}
}

/* the strip on the bottom rail: the route so far, junction by junction */
#progress .ystrip{display:block;flex:1 1 13.5rem;min-width:7rem;max-width:13.5rem}
#progress .ystrip .yard{--yw:14;--yts:2.4}
#progress .ystrip .yp{display:none}
#progress .n{min-width:0;white-space:nowrap}

/* a set of words that arrives after the rest, on the same terms as .line */
.rise{opacity:0;visibility:hidden;transform:translateY(8px);transition:opacity 520ms var(--e-enter),transform 680ms var(--e-enter)}
.rise.show{opacity:1;visibility:visible;transform:none}
#text.solo{display:block}

/* — chapter two's cover: the picture, drawn large, with the title over it and
     the way in under it. Everything is centred, with the frame's white on
     both sides; the drawing is the thing to press. — */
#lede{flex:none;text-align:center}
#lede[hidden]{display:none}
#lede .b-what{margin-bottom:var(--s2)}
/* on both covers the drawing is a way in, so it takes the pointer */
#stage[data-phase="begin"] #room{gap:var(--s5)}
#stage[data-phase="begin"] #scene{cursor:pointer}
/* on a phone each drawing is limited by its width; 2:1 keeps it from standing
   over a band of empty paper above and below (both chapters) */
@media (max-width:700px){#scene{aspect-ratio:2/1}}
.cover{display:flex;flex-direction:column;align-items:center;text-align:center}
.nw{white-space:nowrap}
.b-hook{font:400 var(--t-body)/1.45 var(--serif);letter-spacing:var(--tr-body);color:var(--ink);
  max-width:36rem;margin-top:var(--s4);text-wrap:balance}
.cover .b-go{margin-top:var(--s5)}
/* Begin, the one thing to do here: larger than any other control, and lifted
   off the sheet by a shadow that only it has */
.cover .b-go .advance{min-height:60px;padding:0 var(--s8);gap:var(--s3);font:600 var(--t-body)/1 var(--sans);letter-spacing:var(--tr-body);
  box-shadow:0 1px 1px rgba(0,0,0,.08),0 12px 28px -12px rgba(0,0,0,.5)}
.cover .b-go .advance svg{width:16px;height:16px}
@media (hover:hover){.cover .b-go .advance:hover svg{transform:translateX(4px)}}
.cover .b-meta{margin-top:var(--s3)}
.b-more{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--s7);text-align:left;width:100%;max-width:55rem;
  margin-top:var(--s8);padding-top:var(--s5);border-top:var(--hair) solid var(--rule)}
.b-more p{margin:0;max-width:none}
@media (max-width:899px){
  .cover .b-go{position:sticky;bottom:0;z-index:2;align-self:stretch;margin-top:var(--s3);
    padding:var(--s4) 0 var(--s3);background:linear-gradient(rgba(251,251,253,0),var(--paper-2) var(--s4))}
  .cover .b-go .advance{width:100%;justify-content:center}
  .b-more{grid-template-columns:minmax(0,1fr);gap:var(--s4);margin-top:var(--s6)}
}
@media (max-width:700px){
  #lede .b-title{font-size:var(--t-title)}
  .b-hook{margin-top:var(--s3)}
}

/* — a moment, after the choice. First only what happened: the drawing and one
     line under it, held. Then the voices, called up one at a time, and the
     name for it, folded under a question until it is asked for. — */
.more{margin-top:var(--s5)}
.ask{display:inline-flex;align-items:center;gap:var(--s2);min-height:44px;padding:0;border:0;background:none;cursor:pointer;
  font:italic 400 var(--t-sub)/1.3 var(--serif);letter-spacing:var(--tr-sub);color:var(--ink-2);text-align:left;
  -webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:color var(--d-1) var(--e-out)}
@media (hover:hover){.ask:hover{color:var(--ink)}}
.ask[aria-expanded="true"]{color:var(--ink)}
.ask .pv{transform-origin:50% 50%;transition:transform var(--d-2) var(--e-out)}
.ask[aria-expanded="true"] .pv{transform:scaleY(0)}
.fact[hidden]{display:none}
.fact{position:relative;margin-top:var(--s2);padding:var(--s5);max-width:32rem;background:var(--paper);border-radius:var(--r-m);
  box-shadow:0 0 0 var(--hair) var(--rule),0 1px 2px rgba(0,0,0,.04),0 14px 32px -18px rgba(0,0,0,.22)}
.fact .fterm{font:400 var(--t-lead)/1.2 var(--serif);letter-spacing:var(--tr-lead);color:var(--ink);
  text-wrap:balance}
.fact .fwho{font:400 var(--t-caption)/1.4 var(--sans);color:var(--ink-2);margin-top:var(--s1)}
.fact .flearn{font:400 var(--t-sub)/1.55 var(--serif);letter-spacing:var(--tr-sub);color:var(--ink-2);
  margin-top:var(--s3);text-wrap:pretty}
.vprompt{font:400 var(--t-caption)/1.45 var(--sans);color:var(--ink-2);margin-bottom:var(--s3);max-width:30rem;text-wrap:pretty}
/* the five voices: one row of short names, each a pressable token. Where the
   row cannot hold all five it breaks as three over two on a shared grid,
   never four and a straggler. The width is the row's own measure plus room
   for wider system fonts. */
.voices2{container-type:inline-size}
.vrow{display:flex;flex-wrap:wrap;gap:var(--s2)}
@container (max-width:532px){.vrow{display:grid;grid-template-columns:repeat(3,max-content)}}
@container (max-width:320px){.vrow{grid-template-columns:repeat(2,max-content)}}
.tok{position:relative;display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 11px 0 10px;
  border:0;border-radius:var(--r-pill);background:var(--paper-3);cursor:pointer;white-space:nowrap;
  font:500 var(--t-caption)/1 var(--sans);color:var(--ink);-webkit-tap-highlight-color:transparent;touch-action:manipulation;
  transition:background-color var(--d-1) var(--e-out),color var(--d-1) var(--e-out),transform var(--d-press) var(--e-press)}
.tok::before{content:"";position:absolute;inset:-2px 0}
.tok .cd{flex:none;width:6px;height:6px;border-radius:50%;box-shadow:inset 0 0 0 1px var(--ink-3);
  transition:background-color var(--d-2) var(--e-out),box-shadow var(--d-2) var(--e-out)}
@media (hover:hover) and (pointer:fine){.tok:hover{background:var(--rule-soft)}}
.tok:active{transform:scale(.96)}
.tok.heard .cd{background:var(--ink-3);box-shadow:none}
.tok[aria-pressed="true"]{background:var(--ink);color:var(--paper)}
.tok[aria-pressed="true"] .cd{background:var(--paper);box-shadow:none}
/* where the voice you called speaks: one place, replaced, never a stack */
.speech{margin-top:var(--s4);padding:var(--s4) var(--s5);border-radius:var(--r-m);background:var(--paper-3)}
.speech:empty{margin:0;padding:0;background:none}
.speech .sn{font:600 var(--t-caption)/1.4 var(--sans);color:var(--ink-2);margin-bottom:var(--s1)}
.speech .sn.linger{color:var(--signal-ink)}
.speech .sl{font:400 var(--t-body)/1.5 var(--serif);letter-spacing:var(--tr-body);color:var(--ink);text-wrap:pretty}
@media (max-width:899px){
  .more{margin-top:var(--s3)}
  .fact{padding:var(--s4) var(--s4) var(--s5)}
  .speech{padding:var(--s3) var(--s4)}
  .speech .sl{font-size:var(--t-sub)}
}
/* After a choice, in either chapter, wherever the voice row is. The reading
   and its card hold the left; the voices and the way on hold the right, which
   is wider so the five names sit in one row, and Continue keeps one place at
   the bottom of that column whichever voice is speaking. On one column it all
   stacks: outcome, voices, the folded name, Continue. The voices come first
   there because all five have to be in reach above the pinned Continue. */
#text:has(.voices2){flex:1 0 auto}
@media (min-width:900px){
  #text:has(.voices2){grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);
    grid-template-areas:"a b" "a c";column-gap:var(--s7)}
}
@media (max-width:899px){
  #text:has(.voices2){display:flex;flex-direction:column;align-items:stretch}
  #text:has(.voices2) .ca{display:contents}
  #text:has(.voices2) .cb{order:1;margin-top:var(--s4)}
  #text:has(.voices2) .more{order:2;margin-top:var(--s2)}
  #text:has(.voices2) .cc{order:3}
  /* the way on rides the bottom edge until its own place arrives, so it is
     never cut */
  #stage:not([data-phase="end"]) #text .cc{position:sticky;bottom:calc(-1 * var(--s5));z-index:1;margin-top:var(--s3);padding:var(--s4) 0 var(--s4);align-self:stretch;
    background:linear-gradient(rgba(251,251,253,0),var(--paper-2) var(--s4))}
  #stage:not([data-phase="end"]) #text .cc .advance{width:100%;justify-content:center}
}

/* — the ending. Three pictures the width of the window, one under another: the
     junction as you left it over the line you drove, the five who rode along,
     and what comes next. Words sit under each, in columns. — */
@media (min-width:560px) and (min-height:501px),(max-width:559px){
  #stage[data-phase="end"] #room{margin:0 calc(50% - 50vw);padding-left:calc(50vw - 50%);padding-right:calc(50vw - 50%)}
  #stage[data-phase="end"] .shot,#stage[data-phase="end"] .chamber{margin-left:calc(50% - 50vw);margin-right:calc(50% - 50vw)}
}
.shot{position:relative;overflow:hidden;height:clamp(200px,40svh,460px);
  -webkit-mask-image:linear-gradient(transparent,#000 9%,#000 96%,transparent);mask-image:linear-gradient(transparent,#000 9%,#000 96%,transparent)}
.shot svg{position:absolute;inset:0;width:100%;height:100%;display:block}
.shot .lay{position:absolute;inset:0}
.shot .lay.out{opacity:0;transition:opacity 320ms var(--e-out)}
.shot:not(.rise){opacity:0;transition:opacity 700ms var(--e-enter)}
.shot.show{opacity:1}

.aft-head{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,25rem);column-gap:var(--s8);align-items:start}
.aft-head .ystat{flex-wrap:nowrap}
@media (min-width:900px){.walk .wtext{white-space:nowrap}}
@media (max-width:899px){.aft-head .ystat{flex-wrap:wrap}}
.aft-head .end-title{margin-top:0;margin-bottom:var(--s2)}
.end .explore{max-width:27em;margin-bottom:0;font-size:var(--t-sub);line-height:1.5;color:var(--ink-2)}
.note{padding-top:var(--s2);min-height:9.4rem;transition:opacity 420ms var(--e-out),visibility 0s,transform 680ms var(--e-enter)}
.nrc{font:400 var(--t-body)/1.4 var(--serif);letter-spacing:var(--tr-body);color:var(--ink)}
.nrc b{font-weight:500}
.nterm{font:italic 400 var(--t-sub)/1.4 var(--serif);color:var(--ink-2);margin:2px 0 var(--s2)}
.nlearn{font:400 var(--t-caption)/1.5 var(--sans);color:var(--ink-2);text-wrap:pretty}
/* while the route is driven once more there is one thing to look at */
#after[data-replay] .note{opacity:0}
.lookback button{display:none}
.explore .touch{display:none}
@media (max-width:899px),(pointer:coarse){
  .explore span:first-child{display:none}
  .explore .touch{display:inline}
  .lookback{display:grid;grid-template-columns:minmax(0,1fr) 44px 44px;align-items:center}
  .lookback button{display:grid;place-items:center;background:none;border:0;min-height:44px;
    color:var(--ink-2);cursor:pointer;touch-action:manipulation;border-radius:var(--r-pill)}
  .lookback button svg{width:18px;height:18px}
  .lookback button:active{background:var(--paper-3);color:var(--ink)}
  #previousScene svg{transform:rotate(180deg)}
  #after[data-replay] .note{opacity:1}
  #after[data-replay] .note :is(.nterm,.nlearn){visibility:hidden}
}

#after .shot{height:clamp(190px,34svh,440px);margin-top:calc(-1 * var(--s4))}
.bay{position:relative;z-index:3}
.ybox{position:relative}
/* six junctions of the drawing are six columns of the page: the yard is set so
   that its loops fill the measure, and the line runs on past both edges */
.ybox .yard{position:absolute;top:0;left:${-(YARD.E / (YARD.n * YARD.S)) * 100}%;width:${(YARD.W / (YARD.n * YARD.S)) * 100}%;height:auto;pointer-events:none;z-index:1}
.yj{display:grid;grid-template-columns:repeat(${YARD.n},minmax(0,1fr))}
.yb{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-width:0;border:0;background:none;cursor:pointer;text-align:left;
  padding:calc(${(88 / (YARD.n * YARD.S)) * YARD.n * 100}% + var(--s1)) var(--s2) var(--s2) var(--s3);border-radius:var(--r-m);
  -webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:background-color var(--d-2) var(--e-out)}
.yb .jt{display:flex;gap:6px;font:600 var(--t-caption)/1.4 var(--sans);color:var(--ink-2);transition:color var(--d-2) var(--e-out)}
.yb .jt i{font-style:normal;font-variant-numeric:tabular-nums;color:var(--ink-3)}
.yb .jc{font:400 var(--t-sub)/1.35 var(--serif);letter-spacing:var(--tr-sub);color:var(--ink-2);transition:color var(--d-2) var(--e-out);text-wrap:balance}
.yb.sel .jt,.yb.sel .jt i,.yb.sel .jc{color:var(--ink)}
.yb.sel{background:var(--paper-3)}
#after[data-replay] .yb.sel{background:none}
.yb.off .jt i,.yb.off .jc{color:var(--signal-ink)}
@media (hover:hover) and (pointer:fine){.yb:hover .jt,.yb:hover .jc{color:var(--ink)}.yb.off:hover .jc{color:var(--signal-ink)}}
.yb:active{background:var(--rule-soft)}
.yb:focus-visible{outline-offset:-2px}
#after[data-replay] .yb:not(.seen) .jc{opacity:0}
.yb .jc{transition:opacity 420ms var(--e-out),color var(--d-2) var(--e-out)}
.ystat{display:flex;align-items:center;justify-content:space-between;gap:var(--s2) var(--s4);min-height:44px;justify-content:flex-start;margin-top:2px}
.routes{white-space:nowrap;font:500 var(--t-caption)/1.3 var(--sans);color:var(--ink-2);font-variant-numeric:tabular-nums}
.walk{display:flex;align-items:center;gap:var(--s3);padding:var(--s1) var(--s1) var(--s1) var(--s4);
  border-radius:var(--r-pill);background:var(--paper-3);opacity:0;visibility:hidden;transform:translateY(4px);
  transition:opacity var(--d-2) var(--e-out),transform var(--d-3) var(--e-out),visibility 0s linear var(--d-2)}
.walk.on{opacity:1;visibility:visible;transform:none;transition-delay:0s}
.walk .wtext{font:500 var(--t-caption)/1.3 var(--sans);color:var(--ink);font-variant-numeric:tabular-nums}
.back{position:relative;display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 var(--s4);border:0;border-radius:var(--r-pill);
  font:500 var(--t-caption)/1 var(--sans);color:var(--paper);background:var(--ink);cursor:pointer;white-space:nowrap;
  -webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:background-color var(--d-1) var(--e-out),transform var(--d-press) var(--e-press)}
.back::before{content:"";position:absolute;inset:-4px 0}
@media (hover:hover){.back:hover{background:#000}}
.back:active{transform:scale(.97)}
.r-paras .endline{font-size:var(--t-sub);line-height:1.55;margin-bottom:var(--s4)}
.r-paras .endline:last-child{margin-bottom:0}
.reading{display:block;text-wrap:pretty}
.reading+.reading{margin-top:var(--s5);padding-top:var(--s5);border-top:var(--hair) solid var(--rule)}
.reading .source{display:block;margin-bottom:var(--s1);color:var(--ink-2);font:500 var(--t-caption)/1.4 var(--sans)}
.reading .wording{display:block;margin-bottom:var(--s2);font:italic 400 var(--t-body)/1.3 var(--serif)}
.r-paras.three{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,5fr) minmax(0,4fr);column-gap:var(--s7);padding:0 var(--s3);margin-top:var(--s4)}
.r-paras.three .endline{font-size:17px;margin:0}
.r-paras.three .endline:first-child{font:400 var(--t-lead)/1.25 var(--serif);letter-spacing:var(--tr-lead);text-wrap:balance}

.five,.onward{margin-top:clamp(72px,13svh,150px)}
.five-lead{font:400 var(--t-title)/1.18 var(--serif);letter-spacing:var(--tr-title);max-width:20em;margin:0;text-wrap:balance}
.five .shot{height:clamp(220px,46svh,520px);margin-top:calc(-1 * var(--s5))}
.five-cols{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));grid-template-rows:auto auto 1fr;column-gap:var(--s5);margin-top:calc(-1 * var(--s3))}
.cvoice{padding:0;grid-row:1/span 3;display:grid;grid-template-rows:subgrid}
.cvoice.show{transition:opacity 520ms var(--e-enter),transform 680ms var(--e-enter)}
.clabel{font:600 var(--t-caption)/1.4 var(--sans);color:var(--ink)}
.cschool{font:italic 400 var(--t-sub)/1.4 var(--serif);color:var(--ink-2);margin-bottom:var(--s2)}
.cline{font:400 var(--t-sub)/1.45 var(--serif);letter-spacing:var(--tr-sub);color:var(--ink);text-wrap:pretty}
.five .last{max-width:none;margin:var(--s7) 0 0;font:400 var(--t-lead)/1.3 var(--serif);letter-spacing:var(--tr-lead)}
.cv5{opacity:0;transform:translateY(10px);transition:opacity 420ms var(--e-out),transform 620ms var(--e-enter);cursor:default}
.cv5.in{opacity:1;transform:none}
.five[data-on] .cv5:not(.on){opacity:.22}
.cvoice.on .clabel{text-decoration:underline;text-underline-offset:.25em}

.onward .shot{height:clamp(200px,42svh,460px)}
.onward .end-grid{margin-top:var(--s5);column-gap:var(--s8)}
.endline.big{font:400 var(--t-lead)/1.38 var(--serif);letter-spacing:var(--tr-lead);text-wrap:pretty}
.onward .navrow{flex-direction:row;flex-wrap:wrap;align-items:center;gap:var(--s2) var(--s5);margin-top:var(--s5)}
.onward .advance{flex:none;max-width:100%;line-height:1.25;text-wrap:balance}
.jump{display:inline-flex;gap:var(--s2);align-items:center;min-height:44px;cursor:pointer;
  background:none;border:0;color:var(--ink);font:500 var(--t-caption)/1.3 var(--sans)}
.jump svg{transform:rotate(90deg);color:var(--signal-ink)}
.jump:hover,.jump:focus-visible{text-decoration:underline;text-underline-offset:.22em}
#personal,#lastScene{scroll-margin-top:var(--s4)}
#personal .endline.quiet{margin-bottom:var(--s2)}
/* what waits behind the glass: four lives, not yet anyone's. It clears a
   little when you reach for the way in. */
.veiled #sy-scene .friend path,.veiled #sy-scene .friend circle{fill:#A6A6B0;stroke:#A6A6B0}
.veiled #sy-scene .friend .fn,.veiled #sy-scene .friend .fs2{fill:none}
.veiled svg{filter:blur(5px);transition:filter 700ms var(--e-out)}
.veiled.clear svg{filter:blur(2px)}
.veiled .sack,.veiled .brk,.veiled .fl:not(.fl-worstoff),.veiled .dr:not(.dr-shut){display:none}
.onward+.end-colophon{margin-top:var(--s8)}

.lives.two{margin:0;padding:0;border:0}
.lives.two .lives-head{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,25rem);column-gap:var(--s8);align-items:start;margin-bottom:0}
.lives.two .end-title{margin:0}
.lives.two .walk{grid-column:2;justify-self:start}
@media (min-width:900px){.lives.two .chamber{position:relative;height:clamp(150px,38svh,440px);margin-bottom:var(--s4)}.lives.two .chamber::after{display:none}
  .lives.two .chamber{-webkit-mask-image:linear-gradient(#000 88%,transparent);mask-image:linear-gradient(#000 88%,transparent)}
  /* a page that scrolls says so: its words fade at the foot, never cut through */
  #stage[data-phase="end"] #room{-webkit-mask-image:linear-gradient(transparent,#000 14px,#000 calc(100% - 34px),transparent);mask-image:linear-gradient(transparent,#000 14px,#000 calc(100% - 34px),transparent)}}

@media (max-width:1099px){.r-paras.three{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.r-paras.three .endline:first-child{grid-column:1/-1;margin-bottom:var(--s4)}}
@media (max-width:899px){
  .aft-head,.lives.two .lives-head{grid-template-columns:minmax(0,1fr);row-gap:var(--s4)}
  .lives.two .walk{grid-column:1}
  .aft-head{display:contents}
  /* The status and undo button trade places without moving the switches. */
  .aft-head .ystat{display:grid;grid-template-columns:minmax(0,1fr)}
  .ystat .routes,.ystat .walk{grid-area:1/1;justify-self:start}
  .ystat:has(.walk.on) .routes{visibility:hidden}
  .ystat .walk{max-width:100%;gap:var(--s2);padding-left:var(--s3)}
  .ystat .back{padding:0 var(--s3)}
  .play-end{display:flex;flex-direction:column}
  .aft-head>div:first-child{order:0}.play-end>.shot{order:1}.play-end>.bay{order:2}.aft-head .note{order:3}.play-end>.r-paras{order:5}
  #after .shot{margin-top:var(--s3);height:clamp(150px,27svh,300px)}
  .note{min-height:0;padding:var(--s1) 0 0}
  .yb{align-items:center;padding-left:0;padding-right:0;min-height:72px}
  .yb .jt>span,.yb .jc{display:none}
  .yb.sel .jt i{color:var(--ink)}.yb.off .jt i{color:var(--signal-ink)}
  .r-paras.three{padding:0}
  .r-paras.three{display:block}
  .r-paras.three .endline{margin-bottom:var(--s4)}
  .five .shot{margin-top:0;height:clamp(170px,28svh,320px)}
  .five-cols{display:block;margin-top:0}
  .cvoice{display:block;padding:var(--s3) 0;border-top:var(--hair) solid var(--rule)}
  .cv5 .lead{display:none}
  .onward .shot{height:clamp(170px,28svh,320px)}
  .onward .advance:not(.quiet){padding-inline:var(--s4)}
  #lastScene .end-grid{margin-top:var(--s3)}
  #lastScene .end-grid .cb{margin-top:0}
  #lastScene .endline.big{margin-bottom:var(--s4)}
  #lastScene .navrow{margin-top:var(--s3)}
  #lastScene .shot{height:clamp(140px,26svh,300px)}
}
@media (max-height:500px) and (min-width:560px) and (max-width:899px){
  #lastScene{scroll-margin-top:0}
  #lastScene .shot{height:clamp(88px,26svh,130px)}
  #lastScene .endline.big{font-size:17px;line-height:1.3;margin-bottom:var(--s2)}
  #lastScene .navrow{margin-top:var(--s2)}
  #lastScene .end-grid{margin-top:var(--s2)}
}

/* the wash: a changed sentence is set on a grey band that fades back into the
   sheet, with a hairline in the margin where the eye starts reading */
.fresh{animation:sy-wash 2200ms var(--e-out) both}
@keyframes sy-wash{
  0%{background-color:var(--rule-soft);box-shadow:-10px 0 0 var(--rule-soft),10px 0 0 var(--rule-soft),-12px 0 0 var(--ink)}
  100%{background-color:rgba(232,232,237,0);box-shadow:-10px 0 0 rgba(232,232,237,0),10px 0 0 rgba(232,232,237,0),-12px 0 0 rgba(29,29,31,0)}}

/* — chapter two: the rules, rewritable, and the lives they decide. Three
     columns share their rows (subgrid), so every rule's options, lives and
     name line up across the page. — */
.lives{margin-top:var(--s9);padding-top:var(--s7);border-top:var(--hair) solid var(--rule)}
.lives-head{display:flex;align-items:flex-end;justify-content:space-between;gap:var(--s4) var(--s6);flex-wrap:wrap;margin-bottom:var(--s6)}
.lives-head .lh{max-width:34rem}
.lives-lead{font:400 var(--t-lead)/1.25 var(--serif);letter-spacing:var(--tr-lead);color:var(--ink);text-wrap:balance}
.lives-hint{font:400 var(--t-sub)/1.5 var(--serif);letter-spacing:var(--tr-sub);color:var(--ink-2);margin-top:var(--s2)}
.lives-head .walk{opacity:0;visibility:hidden;transform:translateY(4px);
  transition:opacity var(--d-2) var(--e-out),transform var(--d-3) var(--e-out),visibility 0s linear var(--d-2)}
.lives-head .walk.on{opacity:1;visibility:visible;transform:none;transition-delay:0s}
.lives-head .walk{display:flex;align-items:center;gap:var(--s3);padding:var(--s1) var(--s1) var(--s1) var(--s4);
  border-radius:var(--r-pill);background:var(--paper-3)}
/* the four lives, kept in view while the rules are switched under them */
.chamber{position:sticky;top:0;z-index:3;height:clamp(110px,26svh,280px);margin-bottom:var(--s6);background:var(--paper-2)}
.chamber svg{width:100%;height:100%;display:block}
.chamber::after{content:"";position:absolute;left:0;right:0;top:100%;height:var(--s5);pointer-events:none;
  background:linear-gradient(var(--paper-2),rgba(251,251,253,0))}
.lgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(5,auto);column-gap:var(--s6)}
.lcol{grid-row:1/span 5;display:grid;grid-template-rows:subgrid;min-width:0;align-content:start}
.lcol .lt{font:600 var(--t-caption)/1.4 var(--sans);color:var(--ink);margin-bottom:var(--s3)}
.lcol .lt .rg{display:block;font-weight:400;color:var(--ink-2);margin-top:2px}
.opts{display:flex;flex-direction:column;margin-bottom:var(--s6);border:0;min-width:0}
.opt{position:relative;isolation:isolate;display:grid;grid-template-columns:8px minmax(0,1fr);align-items:baseline;gap:var(--s3);
  min-height:44px;padding:var(--s3) var(--s2);border-top:var(--hair) solid var(--rule);cursor:pointer;
  font:400 var(--t-sub)/1.35 var(--serif);letter-spacing:var(--tr-sub);color:var(--ink-2);
  -webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:color var(--d-1) var(--e-out)}
.opt:last-child{border-bottom:var(--hair) solid var(--rule)}
.opt::before{content:"";position:absolute;inset:4px 0;z-index:-1;border-radius:var(--r-s);background:var(--paper-3);opacity:0;
  transition:opacity var(--d-1) var(--e-out)}
.opt input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
/* the dot sits on the first line, so a label that wraps keeps its dot by its first words */
.opt .dot{width:8px;height:8px;border-radius:50%;box-shadow:inset 0 0 0 1px var(--ink-4);align-self:start;margin-top:calc(.675em - 4px);
  transition:background-color var(--d-2) var(--e-out),transform var(--d-press) var(--e-press)}
.opt.on{color:var(--ink)}
.opt.on .dot{background:var(--ink);box-shadow:none}
.opt.wrote:not(.on) .dot{box-shadow:inset 0 0 0 1.5px var(--ink-2)}
/* the written choice names itself only once you have moved off it */
.opt .ow{display:none;margin-left:var(--s1);font:500 var(--t-caption)/1.4 var(--sans);letter-spacing:0;color:var(--ink-2);white-space:nowrap}
.opt.wrote:not(.on) .ow{display:inline}
@media (hover:hover) and (pointer:fine){.opt:hover::before{opacity:1}.opt:hover{color:var(--ink)}}
.opt:active .dot{transform:scale(1.5)}
.opt:has(input:focus-visible){outline:2px solid var(--focus);outline-offset:-2px;border-radius:var(--r-s)}
.llives{list-style:none;display:flex;flex-direction:column;gap:var(--s5);margin-bottom:var(--s6)}
.life{position:relative}
.life .ln{display:flex;align-items:baseline;gap:var(--s2);flex-wrap:wrap;font:600 var(--t-caption)/1.4 var(--sans);color:var(--ink);margin-bottom:2px}
.life .ld{font-weight:500;color:var(--signal-ink)}
.life .lf{font:400 var(--t-sub)/1.5 var(--serif);letter-spacing:var(--tr-sub);color:var(--ink-2);text-wrap:pretty}
/* the life you drew carries the plate's own mark: a signal bracket */
.life.drawn{padding-left:var(--s4)}
.life.drawn::before{content:"";position:absolute;left:0;top:2px;bottom:2px;width:6px;
  border:1.5px solid var(--signal);border-right:0}
.life.drawn .lf{color:var(--ink)}
.nlead{grid-row:4;grid-column:1/-1;font:500 var(--t-caption)/1.4 var(--sans);color:var(--ink-2);
  padding-top:var(--s5);border-top:var(--hair) solid var(--rule);margin-bottom:var(--s3)}
.nlead-m{display:none}
.connection{font:400 var(--t-body)/1.4 var(--serif);letter-spacing:var(--tr-body);text-wrap:pretty}
.fact .connection{margin-top:var(--s3)}
.lname summary{list-style:none}
.lname summary::-webkit-details-marker{display:none}
.lname details[open] .ask{color:var(--ink)}
.lname details[open] .pv{transform:scaleY(0)}
.lname .who{font:400 var(--t-caption)/1.4 var(--sans);color:var(--ink-2);margin-top:var(--s1)}
.lname .who:empty{display:none}
.lname .nl{font:400 var(--t-sub)/1.5 var(--serif);letter-spacing:var(--tr-sub);color:var(--ink-2);margin-top:var(--s2);text-wrap:pretty}
/* the name sits on the row under the shared lead, not in the lead's row; and
   each column is placed, or the lead (placed first) would push all three
   columns past the grid into new ones */
.lcol>.lname{grid-row:5}
@media (min-width:900px){
  .lgrid>.lcol:nth-of-type(1){grid-column:1}
  .lgrid>.lcol:nth-of-type(2){grid-column:2}
  .lgrid>.lcol:nth-of-type(3){grid-column:3}
}
/* first under the title, the rules need no rule above them; the life you
   drew follows as its own section, as the yard's card does in chapter one */
.lives+.end-grid{margin-top:var(--s9);padding-top:var(--s7);border-top:var(--hair) solid var(--rule)}

/* — one column: the rule columns stack, each one cause, effect and name in
     a single block. — */
@media (max-width:899px){
  .lgrid{grid-template-columns:minmax(0,1fr);grid-template-rows:none}
  .lcol{grid-row:auto;display:flex;flex-direction:column}
  .lcol+.lcol{margin-top:var(--s7);padding-top:var(--s6);border-top:var(--hair) solid var(--rule)}
  .nlead{display:none}
  .nlead-m{display:block;font:500 var(--t-caption)/1.4 var(--sans);color:var(--ink-2);margin-bottom:var(--s2)}
  /* Keep undo reachable beside the footer links, or in its own row above
     them on narrow screens. The top of the rule editor never moves. */
  .lives-head .walk{position:fixed;z-index:5;right:max(var(--side),env(safe-area-inset-right));
    bottom:calc((var(--rail-h) - 44px)/2 + env(safe-area-inset-bottom,0px));
    width:max-content;max-width:calc(100% - 2 * var(--s4))}
  .lives-head .walk .back{padding:0 var(--s3)}
}
@media (min-width:560px) and (max-width:700px){
  .lives-head .walk .wtext{display:none}
  .lives-head .walk{padding:var(--s1)}
}
@media (max-width:559px){
  #stage #room:has(.lives-head .walk.on){margin-bottom:52px}
  #stage:has(.lives-head .walk.on) .rail.bot::before{content:"";position:absolute;pointer-events:none;left:0;right:0;
    bottom:calc(var(--rail-h) + 52px);height:16px;background:linear-gradient(transparent,var(--paper-2))}
  .lives-head .walk{left:0;right:0;margin:0 auto;bottom:calc(var(--rail-h) + env(safe-area-inset-bottom,0px))}
  .lives-head .walk .wtext{font-size:12px}
  .lives-head .walk .back{padding:0 var(--s2)}
  .rail.bot:has(.colophon) .colophon a{min-height:44px;display:inline-flex;align-items:center}
}
@media (max-width:700px){
  .lives-head{flex-direction:column;align-items:stretch}
}

/* — a phone, upright: the drawing runs to both edges of the glass — */
@media (max-width:700px) and (min-height:501px){
  #room{margin:0 calc(-1 * var(--side));padding-left:var(--side);padding-right:var(--side)}
  #stage:not([data-phase="end"]) #scene{width:auto;margin:0 calc(-1 * var(--side))}
}
/* — a phone, held sideways: the drawing on the left for the whole height, the
     words beside it, and the way on pinned under them. — */
@media (max-height:500px) and (min-width:560px){
  :root{--rail-h:48px;--room-top:var(--s2);--side:20px;
    --t-display:30px;--t-title:26px;--t-lead:20px;--t-body:16px;--t-sub:15px}
  #stage:not([data-phase="end"]) #room{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);
    grid-template-rows:auto 1fr;gap:0 var(--s5);padding-bottom:0}
  #stage:not([data-phase="end"]) #scene{grid-column:1;grid-row:1/span 2;position:sticky;top:0;aspect-ratio:auto;max-height:none;
    height:calc(100svh - 2 * var(--rail-h) - var(--room-top) - env(safe-area-inset-bottom,0px))}
  #stage #scene::before,#stage #scene::after{display:none}
  #lede{grid-column:2;grid-row:1}
  #lede .b-title{font-size:var(--t-title)}
  #stage:not([data-phase="end"]) #text{grid-column:2;grid-row:2;min-width:0}
  #stage:not([data-phase="end"]) #text:not(.solo){display:flex;flex-direction:column;align-items:stretch}
  #stage:not([data-phase="end"]) #text .cb{margin-top:var(--s4)}
  #stage:not([data-phase="end"]) #text .cc{position:sticky;bottom:0;z-index:1;margin-top:auto;align-self:stretch;
    padding:var(--s4) 0 var(--s1);background:linear-gradient(rgba(251,251,253,0),var(--paper-2) var(--s4))}
  .choice{min-height:48px;padding:var(--s2)}
  .stakes{margin-bottom:var(--s2)}
  .sit.lede,.sit{margin-bottom:var(--s2)}
  .cover .b-meta{display:none}
  .b-hook{margin-top:var(--s2)}
  .cover .b-go{position:sticky;bottom:0;z-index:2;align-self:stretch;margin-top:var(--s2);padding:var(--s3) 0 var(--s2);
    background:linear-gradient(rgba(251,251,253,0),var(--paper-2) var(--s3))}
  .cover .b-go .advance{min-height:48px;width:100%;justify-content:center}
  .b-more{grid-template-columns:minmax(0,1fr);gap:var(--s3);margin-top:var(--s4)}
}

/* forced colours (Windows high contrast) drop backgrounds and shadows, which
   is how a set rule and a called voice are drawn; give them system colours */
@media (forced-colors:active){
  .opt .dot{border:1px solid CanvasText}
  .opt.on .dot{background:Highlight;forced-color-adjust:none}
  .tok[aria-pressed="true"]{outline:2px solid Highlight;outline-offset:2px}
}

/* reduced motion: nothing travels, but the wash is colour, not motion, so it
   keeps its time and still shows which sentence changed */
@media (prefers-reduced-motion:reduce){
  .fresh{animation-duration:2200ms!important}
  .rise{transform:none!important;transition:opacity 200ms var(--e-out)!important}
  .walk,.lives-head .walk{transform:none!important}
}
`;

/* ---------------------------------------------------------------------------
   Icons — 14px, 1.5px stroke, currentColor. No glyph fonts, no entities.
   --------------------------------------------------------------------------- */
export function icon(name: "chevron" | "speakerOn" | "speakerOff" | "turn" | "back" | "plus", px = 14): string {
  // The stroke lives on the icon itself, so no use of it can forget it and
  // render a filled black glyph (a chevron once did, on every touch screen).
  const open = `<svg width="${px}" height="${px}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">`;
  const d: Record<string, string> = {
    chevron: `<path d="M9 5l7 7-7 7"/>`,
    speakerOn: `<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 010 7"/><path d="M18.5 5.5a9 9 0 010 13"/>`,
    speakerOff: `<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M16 9l5 6"/><path d="M21 9l-5 6"/>`,
    turn: `<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.8 3.8v4.4h-4.4"/>`,
    plus: `<path d="M5 12h14"/><path class="pv" d="M12 5v14"/>`,
    back: `<path d="M9 14l-5-5 5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>`,
  };
  return `${open}${d[name]}</svg>`;
}

/* ---------------------------------------------------------------------------
   The favicon: the junction itself. The main line, the spur leaving it, and
   the one coloured body on the stem — the whole project at 16px.
   --------------------------------------------------------------------------- */
const FAVICON_SVG =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">` +
  `<rect width="32" height="32" rx="8" fill="${C.paper2}"/>` +
  `<path d="M13 29V4" fill="none" stroke="${C.ink}" stroke-width="2.2" stroke-linecap="round"/>` +
  `<path d="M13 17Q14 9 26 5" fill="none" stroke="${C.ink3}" stroke-width="2.2" stroke-linecap="round"/>` +
  `<rect x="8.5" y="19" width="9" height="7" rx="2" fill="${C.signal}"/></svg>`;
export const FAVICON = `data:image/svg+xml,${encodeURIComponent(FAVICON_SVG)}`;

/* ---------------------------------------------------------------------------
   The frame's edges, shared by both chapters.
   --------------------------------------------------------------------------- */
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Where else to go, and who this is owed to. Used in the bottom rail and on
 *  both endings. */
export function colophon(): string {
  return `<a href="${SITE.canon.href}">${SITE.canon.label}</a>` +
    `<a href="${SITE.repo}" rel="noopener">${SITE.source.label}</a>`;
}

export function railTop(current: 1 | 2): string {
  const links = SITE.chapters.map((ch) =>
    `<a href="${ch.href}"${ch.n === current ? ` aria-current="page"` : ""} aria-label="Chapter ${ch.word}: ${esc(ch.title)}">` +
    `<span class="cn">${ch.n}</span><span class="ct">${ch.title}</span></a>`).join("");
  return `<a class="skip" href="#room">${SITE.ui.skip}</a><header class="rail top">
    <a class="wordmark" href="./" translate="no">${SITE.name}</a>
    <nav class="chapters" aria-label="Chapters">${links}</nav>
    <button id="sound" type="button" aria-pressed="true" aria-label="Sound" data-on="${SITE.ui.soundOn}" data-off="${SITE.ui.soundOff}">
      <span class="on">${icon("speakerOn")}</span><span class="off">${icon("speakerOff")}</span>
      <span class="slabel">${SITE.ui.soundOn}</span>
    </button>
  </header>`;
}

/** The bottom edge. `track` replaces the ticks with another record of the
 *  way through (chapter one draws its yard there). */
export function railBottom(progressLabel: string, track = `<span class="ticks" id="ticks"></span>`, first = ""): string {
  return `<footer class="rail bot">
    <div id="progress" role="group" aria-label="${esc(progressLabel)}">
      <span class="n" id="stepn"></span>${track}
    </div>
    <div class="aside"><p id="hint" aria-hidden="true"></p><nav class="colophon" aria-label="Elsewhere">${first}${colophon()}</nav></div>
  </footer>`;
}

/** The ending's last lines: the sources, then the credit, set apart as the
 *  closing line of the chapter. It is said once per chapter, at its end, so a
 *  reader who stops after the first still meets it. (The way out, the canon
 *  and the library, is already on the frame's bottom edge.) */
export function endColophon(): string {
  return `<footer class="end-colophon"><p class="src">${SITE.sources}</p><p class="credit">${SITE.attribution}</p></footer>`;
}

/* ---------------------------------------------------------------------------
   sheet / shell
   --------------------------------------------------------------------------- */
export const sheet = (...parts: string[]) => parts.join("\n");

export function shell(o: {
  title: string;
  description?: string;
  css?: string;
  body: string;
  scripts?: string[];
  /** The page's path under SITE.url ("" for the landing, "veil.html", …).
   *  When given, the page gets a canonical URL and og:url. */
  path?: string;
  /** Social image path under SITE.url; false to omit. Defaults to SITE.image. */
  image?: string | false;
}): string {
  const desc = o.description ?? o.title;
  const url = o.path != null ? SITE.url + o.path : null;
  const img = o.image === false ? "" : (o.image ?? SITE.image);
  const imgUrl = img ? SITE.url + img : "";
  const meta = [
    `<meta name="description" content="${esc(desc)}">`,
    `<meta name="theme-color" content="${C.paper2}">`,
    `<link rel="icon" type="image/svg+xml" href="${FAVICON}">`,
    url ? `<link rel="canonical" href="${url}">` : "",
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${SITE.name}">`,
    `<meta property="og:title" content="${esc(o.title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    url ? `<meta property="og:url" content="${url}">` : "",
    imgUrl ? `<meta property="og:image" content="${imgUrl}">` : "",
    imgUrl ? `<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">` : "",
    imgUrl ? `<meta property="og:image:alt" content="${esc(SITE.imageAlt)}">` : "",
    `<meta name="twitter:card" content="${imgUrl ? "summary_large_image" : "summary"}">`,
    `<meta name="twitter:title" content="${esc(o.title)}">`,
    `<meta name="twitter:description" content="${esc(desc)}">`,
    imgUrl ? `<meta name="twitter:image" content="${imgUrl}">` : "",
  ].filter(Boolean).join("\n");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="color-scheme" content="light">
<title>${o.title}</title>
${meta}
<style>
${sheet(TOKENS, BASE, CONTROLS, CHROME, EXPLORE, o.css ?? "")}
</style></head><body>
${o.body}
${(o.scripts ?? []).map((s) => `<script>${s}</script>`).join("\n")}
</body></html>`;
}

/* ---------------------------------------------------------------------------
   Motion tiers in ms, for the JS that cannot read custom properties.
   --------------------------------------------------------------------------- */
export const MOTION = {
  fast: 120,
  base: 240,
  slow: 400,
  stagger: 90,    /* between prose lines: enough to read as a sentence arriving */
  voice: 240,     /* between the five voices: one breath each, not a list loading */
  approach: 900,  /* the trolley closing on the junction — was 4200 */
  travel: 450,    /* the trolley taking the track you set — was 1650 */
  veil: 900,      /* the veil parting: the one slow reveal in chapter two */
  hush: 2200,     /* after the strike: the picture and one line, nothing else to do */
  settle: 1400,   /* after a rule: the lives behind the glass finish changing before anyone speaks */
  hold: 260,      /* the chosen row holding before the words change */
  replay: 6400,   /* the ending drives your route once more: about a second a junction */
  bridge: 9000,   /* a card that explains the change of place: time to read it twice; any key or tap goes on */
  road: 4500,     /* the last card is just one short sentence */
  card: 760,      /* the title card holding the white between moments */
} as const;
