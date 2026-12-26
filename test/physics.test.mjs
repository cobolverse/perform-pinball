// node --test test/: the machine on its own, without a browser. The ball has to stay on the table,
// a full plunge has to go round the arch, a flipper has to send the ball up the table, and
// a robot that flips at the right moment has to keep a ball alive for a while.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createTable, BALL_R } from "../site/physics.js";

const KICKS = { "POP-LEFT": 22, "POP-RIGHT": 22, "POP-TOP": 22, "SLING-LEFT": 28, "SLING-RIGHT": 28 };
const run = (t, seconds, hit) => { for (let s = 0; s < seconds; s += 0.05) t.run(Math.min(0.05, seconds - s), hit); };
const rules = (log) => (name, c) => { log.push(name); return { kick: KICKS[name] ?? 0 }; };

function onTable(t) {
  const { x, y } = t.ball;
  if (x < 0.25 + BALL_R - 0.05 || x > 20 - BALL_R + 0.05) return false;
  const top = Math.hypot(x - 10.125, Math.max(0, y - 31.4));
  return top < 9.875 - BALL_R + 0.05 && y > -3;
}

test("a full plunge goes round the arch and comes down in the playfield", () => {
  const t = createTable(), log = [], hit = rules(log);
  t.serve();
  t.pull(true, hit); run(t, 1, hit); t.pull(false, hit);
  let highest = 0, left = false;
  for (let i = 0; i < 400; i++) {
    t.run(1 / 120, hit);
    highest = Math.max(highest, t.ball.y);
    if (t.ball.x < 18.3 && t.ball.y < 30) left = true;
    assert.ok(onTable(t), `off the table at ${t.ball.x.toFixed(2)}, ${t.ball.y.toFixed(2)}`);
  }
  assert.ok(log.includes("LAUNCH"));
  assert.ok(highest > 38, `only got to ${highest.toFixed(1)}`);
  assert.ok(left, "the ball never came out of the shooter lane");
});

test("a soft plunge falls back onto the plunger", () => {
  const t = createTable(), hit = rules([]);
  t.serve();
  t.pull(true, hit); run(t, 0.12, hit); t.pull(false, hit);
  run(t, 4, hit);
  assert.ok(t.ball.x > 18.55 && t.ball.y < 4, `ball at ${t.ball.x.toFixed(2)}, ${t.ball.y.toFixed(2)}`);
});

test("a raised flipper holds the ball, and a flip from the middle of the flipper sends it up the table", () => {
  const t = createTable(), hit = rules([]);
  t.press("LEFT", true); run(t, 0.2, hit);
  Object.assign(t.ball, { x: 7.2, y: 7, vx: 0, vy: 0, live: true });
  run(t, 1.5, hit);                                        // cradled
  assert.ok(Math.abs(t.ball.vx) + Math.abs(t.ball.vy) < 3, "the ball didn't settle on the flipper");
  t.press("LEFT", false); run(t, 0.3, hit);
  const f = t.flippers[0], s = t.flipperAt(f), ux = (s.bx - s.ax) / 3.1, uy = (s.by - s.ay) / 3.1;
  Object.assign(t.ball, { x: f.px + ux * 1.4 - uy * 0.9, y: f.py + uy * 1.4 + ux * 0.9, vx: 0, vy: -20 });
  run(t, 0.025, hit);
  t.press("LEFT", true);
  let highest = 0;
  for (let i = 0; i < 100; i++) { t.run(1 / 120, hit); highest = Math.max(highest, t.ball.y); assert.ok(onTable(t)); }
  assert.ok(highest > 20, `only got to ${highest.toFixed(1)}`);
});

test("pop bumpers fire, and the ball never leaves the table, over ten minutes of a robot playing", () => {
  const t = createTable(), log = [], hit = rules(log);
  let drains = 0, served = 0;
  const go = () => { t.serve(); served++; t.pull(true, hit); run(t, 0.7 + Math.random() * 0.5, hit); t.pull(false, hit); };
  go();
  for (let i = 0; i < 120 * 600; i++) {
    for (const f of t.flippers) {
      const b = t.ball, dx = b.x - f.px, near = b.y < 7.5 && b.y > 2.5 && Math.abs(dx) < 3.6 && dx * f.side > 0.9 && b.vy < -1;
      t.press(f.name, near);
    }
    t.run(1 / 120, hit);
    assert.ok(!t.ball.live || onTable(t), `off the table at ${t.ball.x.toFixed(2)}, ${t.ball.y.toFixed(2)}`);
    if (!t.ball.live) { drains++; go(); }
  }
  const pops = log.filter((n) => n.startsWith("POP")).length;
  assert.ok(pops > 30, `only ${pops} pop bumper hits`);
  assert.ok(log.some((n) => n.startsWith("ROLLOVER")), "no top lane");
  assert.ok(log.some((n) => n.startsWith("SLING")), "no slingshot");
  assert.ok(log.some((n) => n.startsWith("TARGET")), "no target");
  console.log(`${served} balls, ${drains} drains, ${log.length} hits:`, Object.entries(log.reduce((m, n) => ({ ...m, [n]: (m[n] ?? 0) + 1 }), {})));
});

test("GO TO flies the ball to the paragraph it names", () => {
  const t = createTable(), log = [];
  const hit = (name) => { log.push(name); return name === "GO-TO-LANE" ? { jumpTo: "POP-TOP" } : { kick: 20 }; };
  Object.assign(t.ball, { x: 1.3, y: 18, vx: 0, vy: 90, live: true });
  run(t, 0.1, hit);
  assert.ok(t.ball.flight, "the ball didn't take off");
  run(t, 2, hit);
  assert.deepEqual(log.slice(0, 2), ["GO-TO-LANE", "POP-TOP"]);
});
