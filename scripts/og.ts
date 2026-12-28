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
import { C, FRONT, SITE, STORY, shell } from "./_design.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "out");
const assets = join(root, "scripts", "_assets");
mkdirSync(out, { recursive: true });
mkdirSync(assets, { recursive: true });

const SCENE = readFileSync(join(root, "scripts", "_modules", "scene.js"), "utf8");
const W = 1200, H = 630;
const ONE = STORY.one.begin;

/* The card is the front door, framed for a feed: the name, the question, and
   the first junction running off both edges with the trolley coming in. The
   cover's own classes (.f-name, .f-ask) set the words, so the card cannot
   drift from the page. */
const CSS = FRONT + `
html,body{width:${W}px;height:${H}px;overflow:hidden;background:var(--paper-2)}
/* a photograph: every state is set before the shutter, nothing eases into it */
.og *{transition:none!important}
.og{--f-name:148px;--f-ask:28.5px;position:relative;box-sizing:border-box;width:${W}px;height:${H}px;padding:40px 64px}
.og-url{position:absolute;right:64px;top:44px;font:400 18px/1 var(--sans);color:var(--ink-2)}
.og .f-name,.og .f-ask{position:relative;z-index:1}
.og #scene{position:absolute;left:0;right:0;top:206px;bottom:-44px;width:auto;aspect-ratio:auto;max-height:none}
.og .f-ask{max-width:none;white-space:nowrap}
.og #sy-world{mask:none}
.og .env{display:none}
`;

const BODY = `<div class="og">
  <span class="og-url">${SITE.url.replace(/^https?:\/\//, "").replace(/\/$/, "")}</span>
  <h1 class="f-name">${SITE.name}</h1><p class="f-ask">${ONE.question}</p>
  <div id="scene"></div>
</div>`;

/* As the cover rests: the trolley part of the way down its run-up, its front
   a quarter of the way into the drawing, its trail drawn to there. */
const PLACE = `(function(){
  var el=document.getElementById('scene'), box=el.getBoundingClientRect();
  el.innerHTML=buildScene('switch','warm',{many:5,few:1},box.width/box.height);
  var s=el.querySelector('#sy-scene'); if(!s) return;
  var ap=s.getAttribute('data-approach'), ts=(s.getAttribute('data-tscale')||'0.34 1').split(' ').map(parseFloat);
  var tro=s.querySelector('#sy-trolley'), tr=s.querySelector('#sy-trail');
  if(tro&&ap){
    var park=function(f){ tro.style.offsetRotate='0deg'; tro.style.offsetPath="path('"+ap+"')";
      tro.style.offsetDistance=(f*100)+'%'; tro.style.transform='scale('+(ts[0]+(ts[1]-ts[0])*f)+')'; };
    var want=box.left+box.width*.25, lo=0, hi=1;
    for(var k=0;k<12;k++){ var m=(lo+hi)/2; park(m); if(tro.getBoundingClientRect().right<want) lo=m; else hi=m; }
    park(lo); if(tr) tr.style.strokeDashoffset=String(1-lo);
  }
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
