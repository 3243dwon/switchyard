/** npm run test:browser builds both chapters, then plays them without a server. */
import assert from "node:assert/strict";
import { join } from "node:path";
import { after, before, test, type TestContext } from "node:test";
import { chromium, type Browser } from "playwright-core";

let browser: Browser;
const base = "https://switchyard.test/";
const out = join(import.meta.dirname, "../../out");

before(async () => {
  const path = process.env.CHROME_PATH;
  browser = await chromium.launch({
    ...(path ? { executablePath: path } : { channel: "chrome" }),
    args: ["--mute-audio"],
  });
});
after(async () => { await browser?.close(); });

async function openPage(t: TestContext, reduced = true, hasTouch = false) {
  const page = await browser.newPage({ hasTouch, reducedMotion: reduced ? "reduce" : "no-preference" });
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  await page.route("**/*", route => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin + "/" !== base || !["/", "/veil.html"].includes(pathname)) return route.abort();
    return route.fulfill({ path: join(out, pathname === "/" ? "index.html" : "veil.html") });
  });
  return page;
}

test("a shared route paints the same outcome it announces, even without replay", async t => {
  const page = await openPage(t);
  for (const reverse of [false, true]) {
    const original = reverse ? "111111" : "000000";
    const alt = reverse ? "111110" : "000001";
    // Different searches ensure navigation loads a new document in the same tab.
    const url = base + "?case=" + original + "#route=" + original;
    await page.goto(url + "&try=" + alt);
    await page.click("#beginBtn");
    const caption = page.locator("#nrc");
    const driver = page.locator(".yb .jc").last();
    assert.equal(await caption.textContent(), "The driver. " + await driver.textContent());
    const outcome = reverse ? "dead-many" : "dead-few";
    assert.equal(await page.locator("#shot svg." + outcome).count(), 1);
    assert.equal(await page.locator("#routes").textContent(), "2 of 64 routes driven");
    const paragraphs = await page.locator("#paras p").allTextContents();
    assert.equal(await page.locator("#live").textContent(), "After. " + paragraphs.join(" "));
    await page.keyboard.press("Escape");
    assert.equal(page.url(), url);
    assert.equal(await caption.textContent(), "The driver. " + await driver.textContent());
    assert.equal(await page.evaluate(() => sessionStorage.getItem("switchyard.one")), null);
  }
});

test("the animated replay settles on the shared driver choice", async t => {
  const page = await openPage(t, false);
  await page.goto(base + "#route=000000&try=000001");
  await page.click("#beginBtn");
  await page.waitForSelector("#after[data-replay]");
  await page.waitForSelector("#after:not([data-replay]) #shot .lay:last-child svg.dead-few");
  assert.equal(await page.locator("#nrc").textContent(), "The driver. You turned into the pillar.");
});

test("linked rules announce the selected life and Back restores the original rules", async t => {
  const page = await openPage(t);
  const url = base + "veil.html#rules=012&life=fortunate";
  await page.goto(url + "&try=222");
  await page.click("#beginBtn");
  const paragraph = page.locator("#dpara");
  const alternative = await paragraph.textContent();
  assert.equal(await page.locator("#live").textContent(), "What you wrote. " + alternative);
  await page.click("#back");
  assert.equal(page.url(), url);
  assert.notEqual(await paragraph.textContent(), alternative);
});

test("resuming pairs each scene with its own title and stakes, then restores the opening", async t => {
  const page = await openPage(t);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base);
  const opening = await page.locator("#lede").textContent();
  for (let n = 1; n <= 5; n++) {
    await page.evaluate(count => sessionStorage.setItem("switchyard.one", "0".repeat(count)), n);
    await page.reload();
    const title = await page.locator(".f-ask").textContent();
    const stakes = await page.locator(".f-sub").textContent();
    const scene = await page.locator("#scene").getAttribute("data-id");
    await page.click("#beginBtn");
    assert.equal(await page.locator("#mtitle").textContent(), title);
    assert.equal(await page.locator(".stakes").textContent(), stakes);
    assert.equal(await page.locator("#scene").getAttribute("data-id"), scene);
  }
  await page.reload();
  await page.click("#freshBtn");
  assert.equal(await page.locator("#lede").textContent(), opening);
  assert.equal(await page.locator("#scene").getAttribute("data-id"), "switch");
  assert.equal(await page.evaluate(() => sessionStorage.getItem("switchyard.one")), null);
});

test("every decision leaves its facts readable and choices tappable on short screens", async t => {
  const page = await openPage(t);
  const failures: string[] = [];
  const sizes = [
    [320, 568], [375, 667], [390, 844], [568, 320], [667, 375], [844, 390],
    [640, 360], [800, 600], [768, 1024], [1024, 768], [1280, 720], [1440, 900],
  ];
  for (const chapter of ["one", "two"]) {
    await page.goto(base + (chapter === "one" ? "" : "veil.html"));
    for (let n = 0; n < (chapter === "one" ? 6 : 3); n++) {
      await page.evaluate(({ chapter, n }) => {
        sessionStorage.setItem("switchyard." + chapter, "0".repeat(n));
      }, { chapter, n });
      await page.reload();
      await page.click("#beginBtn");
      if (chapter === "two" && !n) await page.click("#next.show");
      await page.waitForSelector(".choice");
      await page.evaluate(() => document.fonts.ready);
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height });
        // The browser can acknowledge a resize before svh units catch up.
        await page.waitForFunction(({ width, height }) => {
          const stage = document.querySelector("#stage")!.getBoundingClientRect();
          return stage.width === width && stage.height === height &&
            innerWidth === width && innerHeight === height;
        }, { width, height }, { timeout: 3000 });
        const problems = await page.evaluate(() => {
          const room = document.querySelector("#room")!.getBoundingClientRect();
          const errors: string[] = [];
          const check = (el: Element, r: DOMRect) => {
            const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
            if (r.top < room.top - 1 || r.bottom > room.bottom + 1 || !el.contains(hit))
              errors.push(el.className + " clipped or covered");
          };
          document.querySelectorAll(".ch .title, .change, .sit, .stakes").forEach(el => {
            const range = document.createRange();
            range.selectNodeContents(el);
            Array.from(range.getClientRects()).forEach(rect => check(el, rect));
          });
          document.querySelectorAll(".choice").forEach(button => {
            const rect = button.getBoundingClientRect();
            if (rect.height < 44) errors.push("small target");
            check(button, rect);
          });
          return errors;
        });
        if (problems.length) failures.push(`${chapter} decision ${n + 1} at ${width}×${height} ${problems.join(", ")}`);
      }
    }
  }
  assert.deepEqual(failures, []);
});

test("a scene change can be continued without waiting or answering the next question", async t => {
  const page = await openPage(t);
  await page.setViewportSize({ width: 568, height: 320 });
  await page.goto(base);
  await page.evaluate(() => sessionStorage.setItem("switchyard.one", "01"));
  await page.reload();
  await page.click("#beginBtn");
  const next = page.locator("#cardNext");
  for (const action of ["click", "Enter", "ArrowRight"]) {
    await page.locator(".choice").first().click();
    await page.click("#next.show");
    await next.waitFor({ state: "visible" });
    const title = await page.locator(".card-t").textContent();
    const saved = await page.evaluate(() => sessionStorage.getItem("switchyard.one"));
    if (action === "click") await next.click();
    else await next.press(action);
    await page.waitForSelector('[data-phase="choose"] #choices', { timeout: 2000 });
    assert.equal(await page.locator("#mtitle").textContent(), title);
    assert.equal(await page.evaluate(() => document.activeElement?.id), "mtitle");
    assert.equal(await next.isVisible(), false);
    assert.equal(await page.evaluate(() => sessionStorage.getItem("switchyard.one")), saved);
  }
});

test("the cover keeps the trolley, workers and lever clear of the type and Begin", async t => {
  const page = await openPage(t);
  for (const [width, height] of [[390, 844], [568, 320], [667, 375], [900, 520], [1280, 720], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await page.goto(base + "?cover=" + width);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForSelector("#beginBtn.show");
    const blocked = await page.evaluate(() => {
      const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
      const begin = box("#beginBtn");
      const heading = box("#lede");
      return ["#sy-few", "#sy-many", ".lev", "#sy-trolley"].filter(s => {
        const r = box(s);
        return !r.width || r.top < heading.bottom ||
          (r.bottom > begin.top && r.left < begin.right && r.right > begin.left);
      });
    });
    assert.deepEqual(blocked, [], width + "×" + height);
  }
});

test("muting lasts across chapters and a silent reader never starts the synth", async t => {
  const page = await openPage(t);
  await page.addInitScript(() => {
    window.AudioContext = class extends AudioContext {
      constructor(options?: AudioContextOptions) {
        super(options);
        document.documentElement.dataset.audioStarted = "true";
      }
    };
  });
  const sound = page.getByRole("button", { name: "Sound", exact: true });
  await page.goto(base);
  await sound.click();
  await page.click("#beginBtn");
  await page.waitForSelector(".choice");
  assert.equal(await page.locator("html").getAttribute("data-audio-started"), null);
  await page.click('.chapters a[href="veil.html"]');
  assert.equal(await sound.getAttribute("aria-pressed"), "false");
  await page.click("#beginBtn");
  await page.waitForSelector("#next.show");
  assert.equal(await page.locator("html").getAttribute("data-audio-started"), null);
  await page.keyboard.press("m");
  assert.equal(await sound.getAttribute("aria-pressed"), "true");
  assert.equal(await page.locator("html").getAttribute("data-audio-started"), "true");
  await page.reload();
  assert.equal(await sound.getAttribute("aria-pressed"), "true");
});

test("the first tap previews the drawing, and only a second tap on the handle acts", async t => {
  const page = await openPage(t, true, true);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(base);
  await page.tap("#beginBtn");
  await page.waitForSelector(".choice");
  const lever = await page.locator("#scene .lev").first().boundingBox();
  assert.ok(lever);
  const tapLever = () => page.touchscreen.tap(lever.x + lever.width / 2, lever.y + lever.height / 2);
  await tapLever();
  assert.equal(await page.locator(".armed .confirm").isVisible(), true);
  assert.equal(await page.locator(".tag.on").count(), 0);
  await page.tap("#mtitle");
  assert.equal(await page.locator(".armed").count(), 0);
  await tapLever();
  assert.equal(await page.evaluate(() => sessionStorage.getItem("switchyard.one")), null);
  await tapLever();
  assert.equal(await page.evaluate(() => sessionStorage.getItem("switchyard.one")), "1");
});

test("another tap at Begin never supplies an answer, even with motion reduced", async t => {
  for (const reduced of [false, true]) {
    const page = await openPage(t, reduced, true);
    for (const [width, height] of [[320, 568], [375, 667]]) {
      await page.setViewportSize({ width, height });
      await page.goto(base + "?width=" + width);
      const begin = page.locator("#beginBtn");
      await begin.tap({ trial: true });
      const r = (await begin.boundingBox())!;
      const tap = () => page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
      await tap();
      await page.waitForSelector("#choices");
      await tap();
      assert.equal(await page.evaluate(() => sessionStorage.getItem("switchyard.one")), null);
      await page.tap("#choices:not([inert]) .choice:last-child");
      assert.equal(await page.evaluate(() => sessionStorage.getItem("switchyard.one")), "1");
      await page.evaluate(() => sessionStorage.clear());
    }
  }
});

test("a key during the entrance reveals the question without committing", async t => {
  const page = await openPage(t, false);
  for (const path of ["", "veil.html"]) {
    await page.goto(base + path);
    if (path) {
      await page.evaluate(() => sessionStorage.setItem("switchyard.two", "0"));
      await page.reload();
    }
    await page.keyboard.press("Enter");
    await page.waitForSelector("#choices[inert]");
    if (path) await page.keyboard.press("2");
    else {
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
    }
    assert.equal(await page.locator("#stage").getAttribute("data-phase"), "choose");
    assert.equal(await page.locator("#choices").evaluate(el => getComputedStyle(el).opacity), "1");
    await page.keyboard.press("2");
    assert.equal(await page.locator("#stage").getAttribute("data-phase"), "voices");
  }
});

test("an early skip during the choice transition still reveals the voices", async t => {
  const page = await openPage(t, false);
  for (const chapter of ["", "veil.html"]) {
    await page.goto(base + chapter);
    if (chapter) {
      await page.evaluate(() => sessionStorage.setItem("switchyard.two", "0"));
      await page.reload();
    }
    await page.click("#beginBtn");
    await page.waitForSelector("#choices:not([inert]) .choice");
    await page.keyboard.press("1");
    await page.keyboard.press("Escape");
    await page.waitForSelector("#next.show", { timeout: 1400 });
    assert.equal(await page.locator(".tok").count(), 5);
    assert.equal(await page.locator("#stage").getAttribute("data-phase"), "voices");
  }
});

test("touch readers can revisit each scene without throwing a switch", async t => {
  const page = await openPage(t, true, true);
  await page.setViewportSize({ width: 390, height: 844 });
  const url = base + "#route=010111";
  await page.goto(url);
  await page.tap("#beginBtn");
  for (let k = 0; k < 6; k++) {
    await page.tap("#nextScene");
    assert.equal(await page.locator(".yb").nth(k).evaluate(b => b.classList.contains("sel")), true);
    assert.ok((await page.locator("#live").textContent())!.startsWith((await page.locator("#nrc").textContent())!));
  }
  await page.tap("#previousScene");
  assert.equal(page.url(), url);
  assert.equal(await page.locator("#routes").textContent(), "1 of 64 routes driven");
  const first = page.locator(".yb").first();
  const before = await first.boundingBox();
  await first.tap();
  assert.equal(page.url(), url + "&try=110111");
  assert.equal((await first.boundingBox())?.y, before?.y);
  await page.tap("#back");
  assert.equal(page.url(), url);
});

test("only changes to the drawn life’s rule compare the original with an alternative", async t => {
  const page = await openPage(t, true, true);
  await page.setViewportSize({ width: 390, height: 844 });
  const url = base + "veil.html#rules=000&life=fortunate";
  await page.goto(url);
  await page.tap("#beginBtn");
  const para = page.locator("#dpara");
  const original = await para.textContent();
  await page.locator('input[name="rule1"]').nth(1).check();
  assert.equal(await para.textContent(), original);
  // These two rules share an ending paragraph but give the strong worker different shares.
  await page.locator('input[name="rule0"]').nth(1).check();
  assert.deepEqual(await para.locator(".wording").allTextContents(),
    ["Split it evenly.", "The most to those with least."]);
  assert.match((await para.locator(".reading").last().textContent())!, /a good part of what you make/);
  await para.evaluate(el => el.scrollIntoView({ block: "center" }));
  await page.tap("#back");
  assert.equal(await para.textContent(), original);
  assert.equal(page.url(), url);
  assert.equal(await page.evaluate(() => document.activeElement?.id), "dpara");
});

test("the door changes membership without adding grain to any harvest", async t => {
  const page = await openPage(t, true, true);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base + "veil.html#rules=000&life=stranger");
  await page.tap("#beginBtn");
  const scene = page.locator(".chamber #sy-scene");
  const stroke = await scene.locator(".lit .brk path").first().evaluate(el => getComputedStyle(el).strokeWidth);
  assert.equal(stroke, "1.75px");
  for (let i = 0; i < 27; i++) {
    const digits = i.toString(3).padStart(3, "0");
    for (const [k, digit] of Array.from(digits).entries()) {
      await page.locator('input[name="rule' + k + '"]').nth(+digit).evaluate(el => (el as HTMLInputElement).click());
    }
    assert.equal(await scene.locator(".sack.on").count(), 9, digits);
    assert.equal(await scene.getAttribute("data-door"), ["open", "ajar", "bed"][+digits[2]!], digits);
  }
});

test("Skip to the story keeps a shared ending intact through reload", async t => {
  const page = await openPage(t);
  for (const path of ["#route=010111&try=110111", "veil.html#rules=012&life=fortunate&try=212"]) {
    await page.goto(base + path);
    for (const fromCover of [true, false]) {
      if (!fromCover) await page.click("#beginBtn");
      await page.locator(".skip").press("Enter");
      assert.equal(await page.evaluate(() => document.activeElement?.id), "room");
      assert.equal(page.url(), base + path);
      await page.reload();
      assert.match(await page.locator("#beginBtn").innerText(), /Go to the ending/);
    }
  }
});

test("Tab through the pause goes to the explanation in both chapters", async t => {
  const page = await openPage(t, false);
  for (const path of ["", "veil.html"]) {
    await page.goto(base + path);
    if (path) {
      await page.evaluate(() => sessionStorage.setItem("switchyard.two", "0"));
      await page.reload();
    }
    await page.click("#beginBtn");
    await page.click("#choices:not([inert]) .choice");
    await page.keyboard.press("Tab");
    await page.waitForSelector("#ask:focus", { timeout: 2000 });
    await page.keyboard.press("Tab");
    assert.equal(await page.locator(".tok:focus").count(), 1);
  }
});

test("undo leaves footer links and the restored radio reachable", async t => {
  const page = await openPage(t, true, true);
  for (const [width, height] of [[320,568], [375,667], [390,844], [568,320], [844,390]]) {
    await page.setViewportSize({ width, height });
    await page.goto(base + "veil.html?w=" + width + "#rules=012&life=fortunate&try=212");
    await page.tap("#beginBtn");
    await page.waitForSelector("#walk.on");
    await page.evaluate(() => document.fonts.ready);
    const links = await page.locator(".colophon a").evaluateAll(els => els.filter(el => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2));
    }).length);
    assert.equal(links, 2, String(width));
    await page.locator(".onward a.advance").scrollIntoViewIfNeeded();
    await page.tap("#back");
    await page.waitForFunction(() => {
      const el = document.activeElement!;
      if (!el.matches('input[name="rule0"]:checked')) return false;
      const r = el.getBoundingClientRect();
      return document.elementFromPoint(r.x + r.width/2, r.y + r.height/2) === el;
    }, undefined, { timeout: 1500 });
  }
});

test("unmuting a suspended player resumes its audio context", async t => {
  const page = await openPage(t);
  await page.addInitScript(() => {
    window.AudioContext = class extends AudioContext {
      constructor(options?: AudioContextOptions) {
        super(options);
        Object.assign(window, { testContext: this });
      }
    };
  });
  await page.goto(base);
  await page.click("#beginBtn");
  const ctx = await page.evaluateHandle(() => (window as typeof window & { testContext: AudioContext }).testContext);
  const running = () => page.waitForFunction(c => c.state === "running", ctx, { timeout: 3000 });
  const sound = page.locator("#sound");
  await running();
  await sound.click();
  await ctx.evaluate(c => c.suspend());
  assert.equal(await sound.getAttribute("aria-pressed"), "false");
  await sound.click();
  await running();
  await page.waitForSelector('#sound[aria-pressed="true"]', { timeout: 3000 });

  // A subsequent browser interruption must preserve the reader's preference.
  await ctx.evaluate(c => c.suspend());
  await page.waitForSelector('#sound[aria-pressed="false"]', { timeout: 3000 });
  assert.equal(await page.evaluate(() => sessionStorage.getItem("switchyard.muted")), "0");
  await sound.click();
  await running();
});

test("failed audio startup disables sound without blocking the story", async t => {
  const page = await openPage(t);
  await page.addInitScript(() => {
    window.AudioContext = new Proxy(AudioContext, {
      construct() { throw new DOMException("Audio unavailable", "NotSupportedError"); }
    });
  });
  await page.goto(base);
  await page.click("#beginBtn");
  await page.locator(".choice").first().click();
  await page.waitForSelector("#did");
  const sound = page.locator("#sound");
  assert.equal(await sound.isDisabled(), true);
  assert.equal(await sound.getAttribute("aria-label"), "Sound unavailable");
  assert.equal(await sound.getAttribute("aria-pressed"), "false");
});

test("reduced motion waits for the council before sounding the five voices in sequence", async t => {
  const page = await openPage(t);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install({ time: 0 });
  await page.goto(base + "veil.html#rules=000&life=fortunate");
  await page.clock.pauseAt(60_000);
  const cues = await page.evaluateHandle(() => {
    type Reveal = (scope: Element, transitions: unknown, voice: (index: number) => void) => void;
    const w = window as typeof window & { revealCouncil: Reveal };
    const reveal = w.revealCouncil, log: { index: number, at: number }[] = [];
    w.revealCouncil = (scope, transitions, voice) => reveal(scope, transitions, index => {
      log.push({ index, at: performance.now() });
      voice(index);
    });
    return log;
  });
  await page.click("#beginBtn");
  const shot = page.locator("#fiveshot");
  assert.ok(await shot.evaluate(el => el.getBoundingClientRect().top >= innerHeight));
  await page.clock.runFor(2000);
  assert.deepEqual(await cues.jsonValue(), []);
  // Let the real intersection event arrive before advancing the virtual timers.
  assert.ok(await shot.evaluate(el => new Promise<boolean>(resolve => {
    const observer = new IntersectionObserver(([entry]) => {
      observer.disconnect();
      resolve(entry.isIntersecting);
    });
    observer.observe(el);
    el.scrollIntoView({ block: "center" });
  })));
  await page.clock.runFor(2000);
  const log = await cues.jsonValue();
  assert.deepEqual(log.map(c => c.index), [0, 1, 2, 3, 4]);
  for (let i = 1; i < log.length; i++) assert.ok(log[i].at - log[i - 1].at >= 200);
});

test("every rule asks its own question both after choosing and when trying it", async t => {
  const page = await openPage(t, true, true);
  await page.setViewportSize({ width: 320, height: 568 });
  const questions = new Set<string>();
  for (let i = 0; i < 3; i++) {
    await page.goto(base + "veil.html?trial=" + i);
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    await page.tap("#beginBtn");
    await page.tap("#next.show");
    const replies: string[] = [];
    for (let j = 0; j < 3; j++) {
      await page.locator(".choice").nth(i).tap();
      await page.tap("#ask");
      const question = await page.locator("#fact .connection").innerText();
      questions.add(question);
      replies.push(question);
      await page.tap("#next.show");
    }
    await page.waitForSelector("#born.show");
    await page.keyboard.press("Escape");
    await page.tap("#next.show");
    await page.waitForSelector("#dpara");
    assert.deepEqual(await page.locator(".lname .connection").allTextContents(), replies);
    await page.locator(".lname summary").last().tap();
    assert.ok(await page.locator(".lname .nl").last().isVisible());
  }
  assert.equal(questions.size, 9);
});

test("ending shortcuts preserve the trial and lead to the two original answers", async t => {
  for (const reduced of [true, false]) {
    const page = await openPage(t, reduced, true);
    await page.addInitScript(() => sessionStorage.setItem("switchyard.one", "010111"));
    await page.setViewportSize({ width: 390, height: 844 });
    const url = base + "veil.html#rules=012&life=fortunate&try=212";
    await page.goto(url);
    await page.tap("#beginBtn");
    await page.tap("#toLife");
    assert.equal(await page.evaluate(() => document.activeElement?.id), "lifeHeading");
    assert.equal(await page.locator("#dpara .reading").count(), 2);
    await page.tap("#toTracks");
    assert.equal(page.url(), url);
    assert.equal(await page.evaluate(() => document.activeElement?.id), "atLever");
    await page.tap('#lastScene a[href*="return=1"]');
    await page.tap("#choices:not([inert]) .choice:last-child");
    await page.keyboard.press("Escape");
    await page.waitForSelector("#first.show");
    assert.equal(await page.locator("#did").textContent(), "You pull the lever.");
    assert.equal(await page.locator("#first").textContent(), "You did nothing.");
    assert.equal(await page.evaluate(() => sessionStorage.getItem("switchyard.one")), "010111");
  }
});
