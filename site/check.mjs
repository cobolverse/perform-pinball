// node site/check.mjs _site: opens the built site in Chrome and plays it as a visitor would:
// starts a game, plunges, flips, sends the ball up the GO TO lane, edits TABLE while it plays,
// breaks it and turns a slider. Fails on a script error, a failed request, a shader that doesn't
// build, sideways scrolling or a failed step. SHOTS=dir keeps pictures. CHROME=path picks a browser.
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, extname, normalize } from "node:path";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url), dir = process.argv[2] || "_site", { SHOTS, CHROME } = process.env;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".cbl": "text/plain; charset=utf-8" };
let chromium, options = {};
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require("playwright-core")); options = { channel: "chrome" }; }
if (CHROME) options = { executablePath: CHROME };

const server = createServer(async (req, res) => {
  const path = new URL(req.url, "http://x").pathname, file = path.endsWith("/") ? `${path}index.html` : path;
  try { res.writeHead(200, { "content-type": TYPES[extname(file)] || "text/plain; charset=utf-8" }).end(await readFile(join(dir, normalize(file)))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const url = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch({ ...options, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });
if (SHOTS) await mkdir(SHOTS, { recursive: true });
let failed = 0, at = "";

async function visit(name, viewport, steps) {
  const context = await browser.newContext({ viewport, permissions: ["clipboard-read", "clipboard-write"], hasTouch: viewport.width < 700 }), page = await context.newPage(), problems = [];
  page.on("pageerror", (e) => problems.push(`script error: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && problems.push(`console: ${m.text()}`));
  page.on("response", (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
  at = "";
  try {
    await page.goto(url);
    await page.waitForFunction(() => window.pinball?.rules, null, { timeout: 60000 });
    assert.equal(await page.locator("#sorry").isVisible(), false, await page.locator("#sorry").textContent());
    await steps(page);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(over <= 1, `the page scrolls sideways by ${over}px`);
    assert.deepEqual(problems, []);
    console.log(`ok ${name}`);
  } catch (e) {
    failed++;
    console.log(`not ok ${name}${at ? ` (at ${at})` : ""}: ${e.message.split("\n").slice(0, 4).join(" ")}`);
    for (const p of problems) console.log(`  ${p}`);
  }
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` });
  await context.close();
}
const ball = (page) => page.evaluate(() => ({ ...pinball.table.ball, flight: pinball.table.ball.flight?.to ?? null }));
// Set the editor's text as typing would.
async function type(page, [from, to]) {
  const before = await page.evaluate(() => pinball.compiles);
  await page.evaluate(([from, to]) => {
    const area = document.querySelector("#src textarea");
    if (!area.value.includes(from)) throw new Error(`The editor has no ${from}`);
    area.value = area.value.replace(from, to);
    area.dispatchEvent(new Event("input"));
  }, [from, to]);
  await page.waitForFunction((before) => pinball.compiles > before, before, { timeout: 20000 });
  return page.locator("#said").textContent();
}
// What one bad pixel of the table looks like: the GPU drew something, and not just black.
async function drawn(page) {
  return page.evaluate(() => {
    const px = pinball.stage.read("PLATE");
    let lit = 0;
    for (let i = 0; i < px.length; i += 4 * 97) if (px[i] + px[i + 1] + px[i + 2] > 0.15) lit++;
    return lit / (px.length / (4 * 97));
  });
}

await visit("desktop", { width: 1400, height: 900 }, async (page) => {
  assert.ok(await drawn(page) > 0.3, "the table is mostly black");
  await page.click("#start");
  assert.equal(await page.evaluate(() => pinball.machine.BALL_NO), 1);
  // A full plunge goes up the shooter lane and comes out into the playfield.
  // Hold until the plunger is most of the way back: on a slow GPU the machine's clock runs slow too.
  at = "plunge";
  await page.keyboard.down("Space");
  await page.waitForFunction(() => pinball.table.plunger.pull > 1.1, null, { timeout: 30000 });
  await page.keyboard.up("Space");
  at = "out of the shooter lane";
  await page.waitForFunction(() => pinball.table.ball.x < 18.2, null, { timeout: 30000 });
  at = "flippers";
  // The flippers answer the keys.
  await page.keyboard.down("KeyZ");
  await page.waitForFunction(() => pinball.table.flippers[0].angle > 0.3, null, { timeout: 15000 });
  await page.keyboard.up("KeyZ");
  at = "GO TO lane";
  // Up the GO TO lane: the ball flies to POP-TOP and TABLE PERFORMs it.
  await page.evaluate(() => Object.assign(pinball.table.ball, { x: 1.3, y: 17, vx: 0, vy: 120, live: true, flight: null }));
  await page.waitForFunction(() => pinball.table.ball.flight, null, { timeout: 10000 });
  assert.equal((await ball(page)).flight, "POP-TOP");
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/go-to.png` });
  await page.waitForFunction(() => !pinball.table.ball.flight, null, { timeout: 15000 });
  assert.ok(await page.evaluate(() => pinball.machine.SCORE >= 1300), "GO-TO-LANE and POP-TOP didn't score");
});

await visit("editing", { width: 1400, height: 900 }, async (page) => {
  await page.click("#start");
  // Make POP-LEFT fire the ball back at 300 inches a second.
  let said = await type(page, ["       POP-LEFT.\n           COMPUTE KICK = POP-KICK + HIT-SPEED * 0.2", "       POP-LEFT.\n           COMPUTE KICK = 300"]);
  assert.match(said, /in the machine/);
  assert.equal(await page.evaluate(() => pinball.hit("POP-LEFT", { speed: 50, nx: 0, ny: 1 }).kick), 300);
  // Send the GO TO somewhere else.
  said = await type(page, ["GO TO POP-TOP.", "GO TO TARGET-PIC."]);
  assert.match(said, /in the machine/);
  await page.evaluate(() => Object.assign(pinball.table.ball, { x: 1.3, y: 17, vx: 0, vy: 120, live: true, flight: null }));
  await page.waitForFunction(() => pinball.table.ball.flight, null, { timeout: 10000 });
  assert.equal((await ball(page)).flight, "TARGET-PIC");
  // A mistake is reported with its line, and the last version keeps playing.
  said = await type(page, ["GO TO TARGET-PIC.", "GO TO NOWHERE."]);
  assert.match(said, /Line \d+: There is no paragraph called NOWHERE/);
  assert.match(await type(page, ["GO TO NOWHERE.", "GO TO TARGET-PIC."]), /in the machine/);
  said = await type(page, ["COMPUTE KICK = 300", "COMPUTE KICK = = 300"]);
  assert.match(said, /^Line \d+:/);
  assert.equal(await page.locator(".ln.hit").count(), 1);
  assert.equal(await page.evaluate(() => pinball.hit("POP-LEFT", { speed: 50, nx: 0, ny: 1 }).kick), 300);
  // A loop that never ends is caught before it freezes the table.
  said = await type(page, ["COMPUTE KICK = = 300", "PERFORM UNTIL KICK > 1 CONTINUE END-PERFORM"]);
  assert.match(said, /never gets to its GOBACK/);
  // Undo, then a slider: TILT-DEGREES changes the gravity on the table.
  const before = await page.evaluate(() => pinball.compiles);
  await page.click("#undo");
  await page.waitForFunction((before) => pinball.compiles > before, before, { timeout: 20000 });
  const g0 = await page.evaluate(() => pinball.table.rules.gravity);
  await page.locator('#dials input[data-name="TILT-DEGREES"]').fill("11");
  await page.waitForFunction((g0) => pinball.table.rules.gravity > g0 * 1.4, g0, { timeout: 20000 });
  assert.match(await page.evaluate(() => pinball.sources.TABLE), /TILT-DEGREES +COMP-1 VALUE 11\./);
  // The GPU programs can be edited too.
  await page.click('#tabs button[data-name="PLAYFIELD"]');
  said = await type(page, ["PAINT-R              COMP-1 VALUE 0.035", "PAINT-R              COMP-1 VALUE 0.35"]);
  assert.match(said, /in the machine/);
  said = await type(page, ["PERFORM DRAW-BALL", "PERFORM DRAW-BALLOON"]);
  assert.match(said, /DRAW-BALLOON/);
});

await visit("phone", { width: 390, height: 844 }, async (page) => {
  await page.click("#start");
  assert.ok(await page.locator("#touch-left").isVisible(), "no touch controls");
  const box = await page.locator("#touch-pull").boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  const left = await page.locator("#touch-left").boundingBox();
  await page.dispatchEvent("#touch-left", "pointerdown", { pointerId: 1, isPrimary: true });
  await page.waitForFunction(() => pinball.table.flippers[0].angle > 0.3, null, { timeout: 15000 });
  await page.dispatchEvent("#touch-left", "pointerup", { pointerId: 1, isPrimary: true });
  assert.ok(left.width > 150);
});

await browser.close();
server.close();
process.exit(failed ? 1 : 0);
