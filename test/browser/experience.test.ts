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

async function openPage(t: TestContext, reduced = true) {
  const page = await browser.newPage({ reducedMotion: reduced ? "reduce" : "no-preference" });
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
