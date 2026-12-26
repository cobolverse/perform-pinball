import { compile, withDial, CobolError } from "./cobgl/cobgl.js";
import { createStage } from "./cobgl/stage.js";
import { createTable, BALL_R } from "./physics.js";
import { compileTable, putText, getText, MACHINE } from "./rules.js";
import { createSound } from "./sound.js";
import { editor } from "./editor.js";
import { readCut, writeCut } from "./cut.js";
import { createPace } from "./pace.js";

const $ = (s) => document.querySelector(s);
const text = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.text(); };
const still = matchMedia("(prefers-reduced-motion: reduce)");

// The programs, in the order of the tabs.
const PROGRAMS = [
  { name: "TABLE", js: true, what: "The rules. Every bumper, lane and target is a paragraph here, and each hit PERFORMs it." },
  { name: "PLAYFIELD", what: "Draws the table: the paint, the walls, the bumpers, the flippers and the ball. Once per pixel." },
  { name: "GLASS", what: "The glass over the table: the glow, the shake, and the dot matrix display." },
  { name: "SPARKS", what: "A vertex program: where each spark from a hit has flown to." },
  { name: "SPARK", what: "Draws one spark." },
];
const original = Object.fromEntries(await Promise.all(PROGRAMS.map(async ({ name }) => [name, await text(`cob/${name}.cbl`)])));
const sources = { ...original }, running = { ...original };

/* ---- the machine and its rules */
const table = createTable(), sound = createSound();
const NAMES = ["POP-LEFT", "POP-RIGHT", "POP-TOP", "SLING-LEFT", "SLING-RIGHT", "ROLLOVER-A", "ROLLOVER-B", "ROLLOVER-C", "TARGET-PIC", "TARGET-VALUE", "TARGET-USAGE", "GO-TO-LANE", "FLIPPER", "LAUNCH", "DRAIN", "NUDGE", "NEW-GAME"];
let rules = null;                                  // TABLE, compiled
const machine = { SCORE: 0, BALL_NO: 0, MULTIPLIER: 1, GAME_OVER: 1 };
let best = Number(localStorage.getItem("perform-pinball-best") || 0);

/** Run TABLE for one event. The machine's record goes in and comes back out. */
function perform(name, contact = {}) {
  if (!rules) return {};
  const { L, RUN } = rules;
  for (const k of MACHINE) if (k in L) L[k] = machine[k] ?? 0;
  putText(L.HIT_ON, name);
  L.HIT_SPEED = contact.speed ?? 0; L.NORMAL_X = contact.nx ?? 0; L.NORMAL_Y = contact.ny ?? 0; L.BALL_TIME = ballTime();
  try { RUN(); }
  catch (e) { say(`TABLE stopped in ${name}: ${e.message}`, true); return {}; }
  for (const k of MACHINE) if (k in L) machine[k] = Number(L[k]) || 0;
  const r = table.rules;
  r.gravity = 386.09 * Math.sin((Math.max(0, Math.min(45, L.TABLE_TILT ?? 6.5)) * Math.PI) / 180);
  r.flipperSpeed = Math.max(0.1, Math.min(3, L.FLIPPER_STRENGTH ?? 1));
  r.plungerPower = Math.max(0.05, Math.min(3, L.PLUNGER_STRENGTH ?? 1));
  r.bounce = Math.max(0, Math.min(2.2, L.BOUNCE ?? 1));
  r.tilted = machine.TILTED > 0;
  const kick = Number.isFinite(L.KICK) ? Math.max(-300, Math.min(600, L.KICK)) : 0;
  return { kick, shake: Number(L.SHAKE) || 0, jump: getText(L.JUMP_TO), text: getText(L.DMD_TEXT) };
}

/* ---- what a hit does: sound, light, sparks, the display, and the paragraph in the editor */
let served = 0, shake = 0, flash = 0, message = null, nextBall = 0;
const ballTime = () => (served ? table.time - served : 0);
const sparks = Array.from({ length: 12 }, () => ({ x: 0, y: 0, age: 9, power: 0 }));
let sparkAt = 0;
function spark(x, y, power) { Object.assign(sparks[sparkAt], { x, y, age: 0, power }); sparkAt = (sparkAt + 1) % sparks.length; }
const show = (top, seconds = 1.4, rank = 0) => { if (!message || rank >= message.rank || performance.now() > message.until) message = { top, until: performance.now() + seconds * 1000, rank }; };

function hit(name, contact) {
  const before = machine.SCORE, answer = perform(name, contact);
  const { speed = 0, nx = 0, ny = 0 } = contact, b = table.ball;
  const at = [b.x - nx * BALL_R, b.y - ny * BALL_R];
  if (name.startsWith("POP")) { sound.play("POP", speed); spark(...at, 1.2); shake = Math.max(shake, 1.2); }
  else if (name.startsWith("SLING")) { sound.play("SLING", speed); spark(...at, 0.8); shake = Math.max(shake, 0.6); }
  else if (name.startsWith("TARGET")) { sound.play("TARGET", speed); spark(...at, 0.6); }
  else if (name.startsWith("ROLLOVER")) sound.play("LANE", "ABC".indexOf(name.at(-1)));
  else if (name === "NUDGE") { sound.play(machine.TILTED ? "TILT" : "NUDGE"); shake = Math.max(shake, 2.5); }
  else if (name === "LAUNCH") sound.play("PLUNGE", contact.speed);
  else if (name === "DRAIN") drained();
  else if (name === "NEW-GAME") sound.play("START");
  if (answer.text) { show(answer.text, 2.6, 2); if (!["GOOD LUCK", "PERFORM PINBALL", "GAME OVER", "BALL SAVED"].includes(answer.text)) { sound.play("BIG"); flash = 0.6; } }
  else if (NAMES.includes(name) && !["FLIPPER", "LAUNCH", "DRAIN", "NUDGE", "NEW-GAME"].includes(name)) {
    const got = machine.SCORE - before;
    show(got > 0 ? `${name} +${got.toLocaleString("en-US")}` : `PERFORM ${name}`, 1.1, 1);
  }
  shake = Math.max(shake, answer.shake * 2.2);
  let jumpTo = null;
  if (answer.jump) {
    if (answer.jump === name) show(`GO TO ${name}: A LOOP`, 2, 2);
    else if (!table.spots[answer.jump]) show(`${answer.jump} IS OFF THE TABLE`, 2.2, 2);
    else { jumpTo = answer.jump; sound.play("GOTO"); show(`GO TO ${jumpTo}`, 1.6, 2); }
  }
  glowParagraph(name);
  return { kick: answer.kick, jumpTo };
}

function drained() {
  if (machine.SAVED) { sound.play("SAVED"); nextBall = performance.now() + 900; return; }
  sound.play("DRAIN");
  if (machine.GAME_OVER) {
    if (machine.SCORE > best) { best = machine.SCORE; localStorage.setItem("perform-pinball-best", best); }
    setTimeout(() => { $("#poster").hidden = false; $("#start").textContent = "Play again"; }, 1600);
  } else nextBall = performance.now() + 1500;
}

function serve() { table.serve(); served = table.time; }

function newGame() {
  sound.start();
  $("#poster").hidden = true;
  hit("NEW-GAME", {});
  serve();
  focusTable();
}

/* ---- the picture */
let stage = null;
const VIEW = { left: -0.45, bottom: -1.5, width: 21.15, height: 47.95 };
function passes(from) {
  return [
    { name: "PLAYFIELD", pixel: from.PLAYFIELD, file: "PLAYFIELD", to: "PLATE" },
    { name: "SPARKS", vertex: from.SPARKS, vertexFile: "SPARKS", pixel: from.SPARK, file: "SPARK", to: "PLATE", mode: "points", count: 12 * 36, blend: "add" },
    { name: "GLASS", pixel: from.GLASS, file: "GLASS" },
  ];
}
try { stage = createStage($("#table"), { pixelRatio: 1 }); }
catch { sorry("This browser has no WebGL 2, so the COBOL has no graphics card to draw on. The rules still run: try another browser to see the table."); }
function sorry(m) { $("#sorry").textContent = m; $("#sorry").hidden = false; }

// What doesn't move goes to the GPU as it is. Pop bumpers go last: PLAYFIELD labels them by place.
const walls = table.walls, pops = table.parts.filter((p) => p.kind === 1), parts = [...table.parts.filter((p) => p.kind !== 1), ...pops];
const WALLS = new Float32Array(64 * 4), PARTS = new Float32Array(32 * 4);
walls.forEach((w, i) => WALLS.set([w.ax, w.ay, w.bx, w.by], i * 4));
parts.forEach((p, i) => PARTS.set([p.x, p.y, p.r, p.kind], i * 4));
const LOOKS = new Float32Array(64 * 4), GLOWS = new Float32Array(32);
const LIT_BY = { "TARGET-PIC": "LIT_PIC", "TARGET-VALUE": "LIT_VALUE", "TARGET-USAGE": "LIT_USAGE" };
const LAMPS = [
  ...[7.2, 9.475, 11.75].map((x, i) => ({ x, y: 30.55, r: 0.36, hue: 0.12, on: () => machine[["LIT_A", "LIT_B", "LIT_C"][i]] })),
  ...[15.1, 17.0, 18.9].map((y, i) => ({ x: 17.55, y, r: 0.22, hue: 0.92, on: () => machine[["LIT_PIC", "LIT_VALUE", "LIT_USAGE"][i]] })),
  ...[2, 3, 4, 5].map((n, i) => ({ x: 7.75 + i * 1.1, y: 11.4, r: 0.3, hue: 0.55, on: () => (machine.MULTIPLIER >= n ? 1 : 0) })),
  ...[19.5, 23.2, 24.6].map((y, i) => ({ x: 1.3, y, r: 0.26, hue: 0.0, on: (t) => (machine.JACKPOT_LIT ? (Math.floor(t * 6 - i) % 3 === 0 ? 1 : 0.25) : 0.08) })),
  { x: 9.4, y: 2.2, r: 0.34, hue: 0.33, on: (t) => (table.ball.live && ballTime() < saveSeconds() && !machine.GAME_OVER ? 0.5 + 0.5 * Math.sign(Math.sin(t * 14)) : 0) },
];
const LAMP_XY = new Float32Array(24 * 4), LAMP_HUES = new Float32Array(24);
LAMPS.forEach((l, i) => { LAMP_XY.set([l.x, l.y, l.r, 0], i * 4); LAMP_HUES[i] = l.hue; });
const saveSeconds = () => rules?.dials.find((d) => d.name === "BALL-SAVE-SECONDS")?.value ?? 8;
const HITS = new Float32Array(12 * 4);
const jump = { from: [0, 0], to: [0, 0], light: 0 };
const comma = (n) => Math.floor(n).toLocaleString("en-US");

function values(now) {
  const box = $("#table"), [w, h] = stage.size;
  const scale = Math.max(VIEW.width / w, VIEW.height / h);
  const t = now / 1000, attract = machine.GAME_OVER > 0;
  walls.forEach((x, i) => LOOKS.set([x.r, x.kind, x.glow ?? 0, x.name && LIT_BY[x.name] ? machine[LIT_BY[x.name]] : 0], i * 4));
  parts.forEach((p, i) => { GLOWS[i] = p.glow ?? 0; });
  LAMPS.forEach((l, i) => { LAMP_XY[i * 4 + 3] = attract ? (Math.floor(t * 8 - i * 0.7) % 6 === 0 ? 1 : 0.1) : l.on(t); });
  sparks.forEach((s, i) => HITS.set([s.x, s.y, s.age, s.power], i * 4));
  const [L, R] = table.flippers.map(table.flipperAt), b = table.ball;
  const top = message && performance.now() < message.until ? message.top : attract ? (Math.floor(t / 3) % 2 ? "PRESS START" : "PERFORM PINBALL") : `BALL ${machine.BALL_NO}  ${"X".repeat(0)}${machine.MULTIPLIER > 1 ? `${machine.MULTIPLIER}X` : ""}`.trim();
  const bottom = attract ? (Math.floor(t / 3) % 2 ? `BEST ${comma(best)}` : machine.SCORE ? `LAST ${comma(machine.SCORE)}` : "INSERT COBOL") : comma(machine.SCORE);
  const centre = (s) => { s = s.slice(0, 20); const pad = Math.floor((20 - s.length) / 2); return " ".repeat(pad) + s; };
  return {
    CLOCK: still.matches ? 0 : t,
    "VIEW-LEFT": VIEW.left + VIEW.width / 2 - (w * scale) / 2, "VIEW-BOTTOM": VIEW.bottom + VIEW.height / 2 - (h * scale) / 2, "VIEW-SCALE": scale,
    "BALL-X": b.x, "BALL-Y": b.y, "BALL-Z": b.z, "BALL-SHOWN": b.live || nextBall > performance.now() ? 1 : 0,
    "LEFT-X": L.ax, "LEFT-Y": L.ay, "LEFT-TIP-X": L.bx, "LEFT-TIP-Y": L.by,
    "RIGHT-X": R.ax, "RIGHT-Y": R.ay, "RIGHT-TIP-X": R.bx, "RIGHT-TIP-Y": R.by, "PLUNGER-TIP": table.plungerTip(),
    "JUMP-FROM-X": jump.from[0], "JUMP-FROM-Y": jump.from[1], "JUMP-TO-X": jump.to[0], "JUMP-TO-Y": jump.to[1], "JUMP-LIGHT": jump.light,
    "WALL-COUNT": walls.length, "PART-COUNT": parts.length, "LAMP-COUNT": LAMPS.length,
    WALLS, "WALL-LOOKS": LOOKS, PARTS, "PART-LIGHTS": GLOWS, LAMPS: LAMP_XY, "LAMP-HUES": LAMP_HUES, HITS,
    "SHAKE-X": still.matches ? 0 : shake * Math.sin(t * 91) * h / 900, "SHAKE-Y": still.matches ? 0 : shake * Math.cos(t * 77) * h / 900, FLASH: still.matches ? 0 : flash * 0.5,
    "DMD-TOP": centre(top).padEnd(20), "DMD-BOTTOM": centre(bottom).padEnd(20),
  };
}

/* ---- one frame */
const pace = createPace();
let before = performance.now(), quality = 1, paused = false, failing = "";
function fit() {
  const box = $("#table"), ratio = Math.min(devicePixelRatio || 1, 2);
  const k = Math.min(1, Math.sqrt(2.4e6 / (box.clientWidth * box.clientHeight * ratio * ratio))) * quality;
  stage.size = [Math.max(2, Math.round(box.clientWidth * ratio * k)), Math.max(2, Math.round(box.clientHeight * ratio * k))];
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - before) / 1000);           // below 10 frames a second, the game slows down instead of skipping
  quality = pace(now - before, !paused && table.ball.live);
  before = now;
  if (!paused) {
    if (nextBall && now > nextBall) { nextBall = 0; serve(); }
    table.run(dt, hit);
    for (const e of table.events.splice(0)) heard(e);
    for (const s of sparks) s.age += dt;
    shake *= Math.exp(-dt * 9); flash *= Math.exp(-dt * 7);
    const f = table.ball.flight;
    if (f) Object.assign(jump, { from: f.from, to: [f.spot.x, f.spot.y], light: 1 });
    else jump.light = Math.max(0, jump.light - dt * 1.6);
  }
  const b = table.ball;
  sound.rolling(Math.hypot(b.vx, b.vy), b.live && !b.flight && !paused);
  if (!stage) return;
  try { fit(); stage.frame(values(now)); failing = ""; }
  catch (e) { if (failing !== e.message) { failing = e.message; say(e.message, true); } }
}
function heard(e) {
  switch (e.name) {
    case "FLIP-LEFT": case "FLIP-RIGHT": sound.play("FLIP"); if (!machine.GAME_OVER) perform("FLIPPER"); break;
    case "DROP-LEFT": case "DROP-RIGHT": sound.play("DROP"); break;
    case "STOP-LEFT": case "STOP-RIGHT": sound.play("STOP"); break;
    case "FLIPPER-HIT": sound.play("BAT", e.speed); break;
    case "KNOCK": sound.play("KNOCK", e.speed, e.kind); break;
    case "PLUNGER-STOP": sound.play("SPRING"); break;
    case "LAND": sound.play("LAND"); shake = Math.max(shake, 1.8); spark(table.ball.x, table.ball.y, 1.4); break;
  }
}

/* ---- playing it */
const KEYS = { left: ["KeyZ", "ShiftLeft", "ArrowLeft"], right: ["Slash", "ShiftRight", "ArrowRight"], pull: ["Space", "ArrowDown", "Enter"] };
const typing = (e) => e.target.closest?.("textarea, input, select");
function key(e, down) {
  if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
  const code = e.code;
  if (down && e.repeat && ![...KEYS.left, ...KEYS.right, ...KEYS.pull].includes(code)) return;
  if (KEYS.left.includes(code)) { flip("LEFT", down); e.preventDefault(); }
  else if (KEYS.right.includes(code)) { flip("RIGHT", down); e.preventDefault(); }
  else if (KEYS.pull.includes(code)) {
    e.preventDefault();
    if (down && machine.GAME_OVER && !$("#poster").hidden && document.activeElement?.closest?.("#code")) return;
    if (down && machine.GAME_OVER) { if (!e.repeat) newGame(); return; }
    pull(down);
  } else if (down && code === "KeyN") nudge();
  else if (down && code === "KeyP") togglePause();
  else if (down && code === "KeyM") toggleMute();
}
addEventListener("keydown", (e) => key(e, true));
addEventListener("keyup", (e) => key(e, false));
addEventListener("blur", () => { flip("LEFT", false); flip("RIGHT", false); table.pull(false, hit); });
function flip(side, on) { if (!paused && !machine.GAME_OVER) table.press(side, on); else table.press(side, false); }
function pull(on) { sound.start(); if (!paused) table.pull(on, hit); }
function nudge() { if (!paused && !machine.GAME_OVER && !machine.TILTED) table.nudge(Math.random() < 0.5 ? -1 : 1, hit); }
function focusTable() { if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); }
function togglePause() { paused = !paused; $("#pause").setAttribute("aria-pressed", paused); say(paused ? "Paused. Edit away: nothing moves until you press P again." : ""); }
function toggleMute() { sound.muted = !sound.muted; $("#mute").setAttribute("aria-pressed", sound.muted); }
$("#start").onclick = newGame;
$("#new-game").onclick = () => { nextBall = 0; newGame(); };
$("#pause").onclick = togglePause;
$("#mute").onclick = toggleMute;
// Touch: the left half flips left, the right half flips right, and the corner pulls the plunger.
for (const [id, down, up] of [["#touch-left", () => flip("LEFT", true), () => flip("LEFT", false)], ["#touch-right", () => flip("RIGHT", true), () => flip("RIGHT", false)], ["#touch-pull", () => (machine.GAME_OVER ? newGame() : pull(true)), () => pull(false)]]) {
  const el = $(id);
  el.addEventListener("pointerdown", (e) => { e.preventDefault(); sound.start(); el.setPointerCapture(e.pointerId); el.classList.add("on"); down(); });
  for (const ev of ["pointerup", "pointercancel"]) el.addEventListener(ev, () => { el.classList.remove("on"); up(); });
  el.addEventListener("contextmenu", (e) => e.preventDefault());
}

/* ---- the code */
let open = "TABLE", dialsOf = "", dialsNow = [];
const page = editor($("#src"), { label: "COBOL source", onChange: changed });
function say(m, bad = false) { $("#said").textContent = m; $("#said").className = bad ? "bad" : ""; }

/** Try a new version of one program. Returns null, or what is wrong; then the old one keeps running. */
async function run(name, source) {
  try {
    if (name === "TABLE") {
      const made = await compileTable(source, NAMES);
      if (sources.TABLE !== source) return null;
      rules = made;
      perform("SET-UP");
    } else if (stage) {
      const { ok, error } = stage.edit(passes({ ...running, [name]: source }));
      if (!ok) return error;
    } else compile(source, { memory: true });
  } catch (e) { return { message: e.message, line: e instanceof CobolError ? e.line : e.line ?? 0, file: e.file }; }
  running[name] = source;
  return null;
}

let compiles = 0;
async function changed(source) {
  const name = open;
  sources[name] = source;
  const startedAt = performance.now(), wrong = await run(name, source);
  if (sources[name] !== source) return;
  mine();
  if (name !== open) return;
  if (wrong) {
    page.mark(wrong.file === name || !wrong.file || wrong.file === "PROGRAM" ? wrong.line : 0);
    say(`${wrong.line ? `Line ${wrong.line}: ` : ""}${wrong.message} The last version that worked is still in the machine.`, true);
    sound.play("BAD");
  } else {
    page.mark(0);
    say(source === original[name] ? "This is the original." : `Compiled in ${Math.max(1, Math.round(performance.now() - startedAt))} ms. It's in the machine.`);
    drawDials();
  }
  compiles++;
}
function mine() {
  for (const b of $("#tabs").children) b.classList.toggle("mine", sources[b.dataset.name] !== original[b.dataset.name]);
  $("#undo").disabled = sources[open] === original[open];
}

function drawDials() {
  let dials = [];
  try { dials = (open === "TABLE" ? rules.dials : compile(running[open], { memory: true, dials: true }).dials).filter((d) => d.min !== null && d.max !== null); } catch { return; }
  const shape = open + dials.map((d) => [d.name, d.min, d.max]).join();
  if (shape !== dialsOf) {
    dialsOf = shape;
    $("#dials").replaceChildren(...dials.map((d) => {
      const label = document.createElement("label"), out = document.createElement("output"), input = document.createElement("input");
      input.type = "range"; input.min = d.min; input.max = d.max; input.step = d.type === "int" ? 1 : (d.max - d.min) / 200; input.dataset.name = d.name;
      input.addEventListener("input", () => {
        const now = dialsNow.find((x) => x.name === d.name);
        if (!now || page.waiting) return;
        const v = d.type === "int" ? Math.round(+input.value) : Math.round(+input.value * 1000) / 1000;
        page.set(withDial(running[open], now, v), { keep: true });
        changed(page.text);
      });
      label.append(d.name, out, input);
      return label;
    }));
  }
  dialsNow = dials;
  for (const d of dials) {
    const input = $(`#dials input[data-name="${CSS.escape(d.name)}"]`);
    if (document.activeElement !== input) input.value = d.value;
    input.previousElementSibling.textContent = d.value;
  }
}

/** Light the paragraph that a hit PERFORMs, as MAIN-LINE dispatches it. */
function glowParagraph(name) {
  if (open !== "TABLE" || !$("#follow").checked || sources.TABLE !== running.TABLE || !rules) return;
  const when = new RegExp(`WHEN\\s+"${name}"\\s+PERFORM\\s+([A-Z0-9-]+)`, "i").exec(running.TABLE);
  const target = (when?.[1] ?? name).toUpperCase(), p = rules.paragraphs.find((x) => x.name === target);
  if (!p) return;
  let to = p.to;
  const lines = running.TABLE.split("\n");
  while (to > p.from && !lines[to - 1].trim()) to--;
  page.glow(p.from, to);
}

function showTab(name) {
  page.flush();
  open = name;
  for (const b of $("#tabs").children) { b.setAttribute("aria-selected", b.dataset.name === name); b.tabIndex = b.dataset.name === name ? 0 : -1; }
  $("#what").textContent = PROGRAMS.find((x) => x.name === name).what;
  page.set(sources[name]);
  mine();
  if (sources[name] !== running[name]) changed(sources[name]);
  else { say(`${sources[name].trimEnd().split("\n").length} lines of COBOL. Change any of them while you play.`); drawDials(); }
}
$("#tabs").replaceChildren(...PROGRAMS.map(({ name }) => {
  const b = document.createElement("button");
  b.type = "button"; b.role = "tab"; b.dataset.name = name; b.textContent = name;
  b.onclick = () => showTab(name);
  return b;
}));
$("#tabs").addEventListener("keydown", (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!step) return;
  const all = [...$("#tabs").children], next = all[(all.indexOf(document.activeElement) + step + all.length) % all.length];
  next.focus(); next.click();
});
$("#undo").onclick = () => { page.set(original[open], { keep: true }); changed(original[open]); };
$("#share").onclick = async () => {
  page.flush();
  const mineOnes = Object.fromEntries(Object.entries(running).filter(([n, s]) => s !== original[n]));
  const url = new URL(location.href);
  url.hash = Object.keys(mineOnes).length ? await writeCut(mineOnes) : "";
  try { await navigator.clipboard.writeText(url.href); say(Object.keys(mineOnes).length ? "Copied. The link holds your COBOL." : "Copied. You haven't changed anything yet, so it opens the original table."); }
  catch { history.replaceState(null, "", url.href); say("The link is in the address bar now."); }
};
// Clicking the table gives the keys back to the flippers.
$("#table").addEventListener("pointerdown", () => { focusTable(); sound.start(); });

/* ---- go */
$("#table").addEventListener("webglcontextlost", () => sorry("The graphics card gave up. Reload the page to start again."));
$("#table").addEventListener("webglcontextrestored", () => { $("#sorry").hidden = true; });
rules = await compileTable(original.TABLE, NAMES);
perform("SET-UP");
if (stage) { const { ok, error } = stage.edit(passes(original)); if (!ok) sorry(`${error.file} line ${error.line}: ${error.message}`); }
if (location.hash.length > 1) {
  const theirs = await readCut(location.hash, PROGRAMS.map((p) => p.name));
  for (const [name, source] of Object.entries(theirs)) {
    sources[name] = source;
    const wrong = await run(name, source);
    if (wrong) say(`${name}: ${wrong.message}`, true);
  }
}
showTab("TABLE");
mine();
addEventListener("hashchange", () => location.reload());
requestAnimationFrame(frame);
// For check.mjs.
window.pinball = { get compiles() { return compiles; }, table, machine, get rules() { return rules; }, stage, newGame, hit, flip, pull, perform, get message() { return message; }, sources, running, showTab };
