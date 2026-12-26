// node test/compare.mjs: GnuCOBOL and cobgl have to agree on the rules. GnuCOBOL compiles every
// program in cob/, then DRIVER plays a game of hits through TABLE in GnuCOBOL and the same hits
// go through the TABLE that the page runs. Every line has to match. Needs cobc (GnuCOBOL 3).
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { compile } from "../vendor/cobgl/cobgl.js";
import { standIn, putText, getText, MACHINE } from "../site/goto.js";

const root = new URL("..", import.meta.url).pathname, cob = join(root, "cob"), out = mkdtempSync(join(tmpdir(), "pinball-"));
for (const f of readdirSync(cob).filter((f) => f.endsWith(".cbl"))) {
  execFileSync("cobc", ["-fsyntax-only", join(cob, f)], { stdio: "inherit" });
  console.log(`GnuCOBOL compiles ${f}`);
}
execFileSync("cobc", ["-x", "-o", join(out, "driver"), join(root, "test/DRIVER.cbl"), join(cob, "TABLE.cbl")], { stdio: "inherit" });
const theirs = execFileSync(join(out, "driver"), { encoding: "utf8" }).trimEnd().split("\n").map((l) => l.trimEnd());

// The same game, through cobgl.
const driver = readFileSync(join(root, "test/DRIVER.cbl"), "utf8");
const plays = [...driver.matchAll(/VALUE "(.{16})(\d{4})(\d{3})"/g)].map((m) => ({ name: m[1].trim(), speed: +m[2], time: +m[3] }));
const { L, RUN } = new Function(compile(standIn(readFileSync(join(cob, "TABLE.cbl"), "utf8")).source, { target: "js" }).code)();
const machine = Object.fromEntries(MACHINE.map((k) => [k, 0]));
machine.GAME_OVER = 1;
const ours = plays.map(({ name, speed, time }) => {
  for (const k of MACHINE) L[k] = machine[k];
  putText(L.HIT_ON, name); L.HIT_SPEED = speed; L.NORMAL_X = 0; L.NORMAL_Y = 1; L.BALL_TIME = time;
  RUN();
  for (const k of MACHINE) machine[k] = L[k];
  const m = machine, kick = Math.round(Math.fround(L.KICK) * 100);
  return { name, nums: [m.SCORE, kick, m.BALL_NO, m.MULTIPLIER, m.LIT_A, m.LIT_B, m.LIT_C, m.LIT_PIC, m.LIT_VALUE, m.LIT_USAGE, m.JACKPOT_LIT, m.WARNINGS, m.TILTED, m.SAVED, m.GAME_OVER], words: getText(L.DMD_TEXT) };
});
// GnuCOBOL prints a COMP-5 item with its sign and five digits: compare the numbers and the words.
const read = (l) => { const [, name, nums, words] = /^(\S+)(.*)\[(.*)\]$/.exec(l); return { name, nums: (nums.match(/[-+]?\d+/g) ?? []).map(Number), words }; };
assert.equal(ours.length, theirs.length, "a different number of hits");
for (let i = 0; i < ours.length; i++) assert.deepEqual(ours[i], read(theirs[i]), `after hit ${i + 1}: ${theirs[i]}`);
console.log(`GnuCOBOL and cobgl agree on all ${ours.length} hits. The last: ${theirs.at(-1)}`);
