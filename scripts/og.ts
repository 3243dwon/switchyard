/* ============================================================================
   THE SOCIAL CARD — scripts/_assets/og.png, 1200 × 630.

   Built the way every page is built (shell, tokens, the real scene), then
   photographed by a Chrome already on the machine in headless mode. Nothing
   is added to package.json. The PNG is committed and pages.yml copies it to
   the site root, where SITE.image points, so CI never needs a browser.

     node scripts/og.ts            # writes out/og.html and scripts/_assets/og.png
     CHROME=/path/to/chrome node scripts/og.ts

   Run it by hand when the look or the chapter titles change. Without a
   Chrome it still writes out/og.html and says how to finish.
   ============================================================================ */
import { writeFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
import { C, SITE, STORY, shell, yard } from "./_design.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "out");
const assets = join(root, "scripts", "_assets");
mkdirSync(out, { recursive: true });
mkdirSync(assets, { recursive: true });

const SCENE = readFileSync(join(root, "scripts", "_modules", "scene.js"), "utf8");
const W = 1200, H = 630;
const ONE = STORY.one.begin;

/* The card is chapter one's cover, framed for a feed: the kicker and title,
   the first junction with the trolley idling at the edge of the drawing, and
   the yard under it as a route map with one imagined route set. The cover's
   own classes (.b-what, .b-title, .yard.map.dream) draw it, so the card
   cannot drift from the page. */
const CSS = `
html,body{width:${W}px;height:${H}px;overflow:hidden;background:var(--paper-2)}
/* a photograph: every state is set before the shutter, nothing eases into it */
.og *{transition:none!important}
.og{box-sizing:border-box;width:${W}px;height:${H}px;padding:44px 72px 40px;
  display:grid;grid-template-rows:auto auto 1fr auto;justify-items:center}
.og-top{justify-self:stretch;display:flex;justify-content:space-between;align-items:baseline}
.og-mark{font:600 24px/1 var(--sans);letter-spacing:-.01em;color:var(--ink)}
.og-url{font:400 18px/1 var(--sans);color:var(--ink-2)}
.og-lede{text-align:center;margin-top:6px}
.og .b-what{font-size:17px;margin-bottom:8px}
.og .b-title{font-size:58px;line-height:1.04}
.og #scene{width:1056px;aspect-ratio:auto;height:100%;max-height:none;align-self:center}
.og .b-yard{width:400px}
`;

const BODY = `<div class="og">
  <div class="og-top"><span class="og-mark">${SITE.name}</span>
    <span class="og-url">${SITE.url.replace(/^https?:\/\//, "").replace(/\/$/, "")}</span></div>
  <div class="og-lede"><p class="b-what">${ONE.kicker}</p><h1 class="b-title">${ONE.title}</h1></div>
  <div id="scene"></div>
  <div class="b-yard">${yard({ cls: "map dream", nums: true })}</div>
</div>`;

/* As the cover sets it: the trolley parked on its run-up where its front is
   a fifth of the way into the drawing, its trail drawn to there; one route
   imagined on the map. */
const PLACE = `(function(){
  var el=document.getElementById('scene'), box=el.getBoundingClientRect();
  el.innerHTML=buildScene('switch','warm',{many:5,few:1},box.width/box.height);
  var s=el.querySelector('#sy-scene'); if(!s) return;
  var ap=s.getAttribute('data-approach'), ts=(s.getAttribute('data-tscale')||'0.34 1').split(' ').map(parseFloat);
  var tro=s.querySelector('#sy-trolley'), tr=s.querySelector('#sy-trail');
  if(tro&&ap){
    var park=function(f){ tro.style.offsetRotate='0deg'; tro.style.offsetPath="path('"+ap+"')";
      tro.style.offsetDistance=(f*100)+'%'; tro.style.transform='scale('+(ts[0]+(ts[1]-ts[0])*f)+')'; };
    var want=box.left+box.width*.2, lo=0, hi=1;
    for(var k=0;k<12;k++){ var m=(lo+hi)/2; park(m); if(tro.getBoundingClientRect().right<want) lo=m; else hi=m; }
    park(lo); if(tr) tr.style.strokeDashoffset=String(1-lo);
  }
  var route=[true,false,true,false,false,true], g=document.querySelectorAll('.b-yard .yseg');
  for(var j=0;j<g.length;j++) g[j].setAttribute('data-s',route[j]?'act':'stay');
})();`;

const html = shell({ title: SITE.name, css: CSS, body: BODY, scripts: [`const C=${JSON.stringify(C)};`, SCENE, PLACE], image: false });
const htmlPath = join(out, "og.html");
writeFileSync(htmlPath, html);

const candidates = [
  process.env.CHROME,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter((p): p is string => !!p && existsSync(p));

const png = join(assets, "og.png");
if (!candidates.length) {
  console.log(`wrote ${htmlPath}\nno Chrome found: set CHROME=/path/to/chrome and run again to write ${png}`);
} else {
  execFileSync(candidates[0], [
    "--headless=new", "--disable-gpu", "--hide-scrollbars", "--mute-audio",
    "--force-device-scale-factor=1", `--window-size=${W},${H}`,
    "--virtual-time-budget=2000", `--screenshot=${png}`, pathToFileURL(htmlPath).href,
  ], { stdio: "ignore" });
  const b = readFileSync(png);
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
  if (w !== W || h !== H) throw new Error(`og.ts: ${png} is ${w}×${h}, expected ${W}×${H}`);
  console.log(`wrote ${htmlPath}\nwrote ${png} (${w}×${h}, ${b.length} bytes)`);
}
