// The machine: a pinball table in inches and seconds, with y going up the table.
// It knows walls, rubbers, flippers and a plunger, and nothing about the rules. When the
// ball touches something with a name, it asks `hit(name, contact)`, and TABLE, the COBOL
// program, answers how hard that thing fires back and where a GO TO sends the ball.

export const W = 20.25, H = 41.5, BALL_R = 0.53;
const G = 386.09;                               // inches per second per second
const MIRROR = 18.8;                            // the main playfield is symmetric about x = 9.4
const STEP = 1 / 1200;

const flip = (x) => MIRROR - x;
const seg = (ax, ay, bx, by, look) => ({ ax, ay, bx, by, ...look });

const RAIL = { r: 0.12, e: 0.42, kind: 0 }, RUBBER = { r: 0.16, e: 0.78, kind: 1 }, GUIDE = { r: 0.16, e: 0.6, kind: 4 };

/** Everything that doesn't move, and where each named thing is. */
export function layout() {
  const walls = [], parts = [], sensors = [], spots = {};
  // The cabinet: two sides, an arch over the top, and the shooter lane on the right.
  const arc = { x: 10.125, y: 31.4, r: 9.875 }, n = 28;
  walls.push(seg(0.25, -2, 0.25, arc.y, RAIL), seg(20, -2, 20, arc.y, RAIL), seg(18.55, -2, 18.55, 29.4, RAIL));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI, b = ((i + 1) / n) * Math.PI;
    walls.push(seg(arc.x + arc.r * Math.cos(a), arc.y + arc.r * Math.sin(a), arc.x + arc.r * Math.cos(b), arc.y + arc.r * Math.sin(b), RAIL));
  }
  // Gates let the ball through one way. The normal points at the side that is shut.
  const gate = (ax, ay, bx, by, name) => {
    const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy);
    walls.push(seg(ax, ay, bx, by, { r: 0.06, e: 0.3, kind: 3, name, gate: [-dy / l, dx / l] }));
  };
  gate(18.67, 29.4, 19.9, 30.8, "");                       // out of the shooter lane, never back in
  // The GO TO lane, up the left side. Its gate at the top lets the ball out and not in.
  walls.push(seg(2.35, 18.6, 2.35, 25.6, RAIL), seg(2.35, 25.6, 3.5, 29.4, RAIL));
  parts.push({ x: 2.35, y: 18.6, r: 0.3, e: 0.75, kind: 2 });
  gate(0.37, 30.7, 3.3, 29.62, "");                        // shut from above: a ball that comes down rolls off into the playfield
  parts.push({ x: 3.5, y: 29.4, r: 0.2, e: 0.7, kind: 2 });
  sensors.push({ name: "GO-TO-LANE", x: 1.3, y: 21.4, r: 0.6, up: true });
  spots["GO-TO-LANE"] = { x: 1.3, y: 21.4, nx: 0, ny: 1 };
  parts.push({ x: 1.05, y: 14.4, r: 0.3, e: 0.75, kind: 2 });   // a post between the lane and the outlane

  // The bottom: inlanes, outlanes, slingshots and the two flippers, the same on both sides.
  for (const side of [1, -1]) {
    const X = (x) => (side > 0 ? x : flip(x)), S = side > 0 ? "LEFT" : "RIGHT";
    walls.push(seg(X(1.85), 12.2, X(1.85), 8.55, GUIDE), seg(X(1.85), 8.55, X(5.3), 5.62, RAIL));
    parts.push({ x: X(1.85), y: 12.2, r: 0.28, e: 0.75, kind: 2 });
    const A = [X(3.5), 9.3], B = [X(3.5), 12.7], C = [X(5.6), 8.3];
    walls.push(seg(...A, ...B, RUBBER), seg(...A, ...C, RUBBER), seg(...B, ...C, { ...RUBBER, name: `SLING-${S}`, active: true }));
    for (const [x, y] of [A, B, C]) parts.push({ x, y, r: 0.24, e: 0.75, kind: 2 });
    const mx = (B[0] + C[0]) / 2, my = (B[1] + C[1]) / 2, l = Math.hypot(C[0] - B[0], C[1] - B[1]);
    const nx = (side * Math.abs(C[1] - B[1])) / l, ny = Math.abs(C[0] - B[0]) / l;   // the rubber faces the middle
    spots[`SLING-${S}`] = { x: mx + nx * 1.0, y: my + ny * 1.0, nx, ny };
  }
  // Three pop bumpers, each one a paragraph.
  for (const [name, x, y] of [["POP-LEFT", 6.6, 27.0], ["POP-RIGHT", 12.2, 27.0], ["POP-TOP", 9.4, 23.3]]) {
    parts.push({ name, x, y, r: 1.25, e: 0.55, kind: 1, active: true });
    spots[name] = { x, y: y + 1.25 + BALL_R + 0.2, nx: 0, ny: 1 };
  }
  // The top lanes, under the arch. Rubber posts between them.
  for (const x of [6.05, 8.35, 10.6, 12.9]) { walls.push(seg(x, 32.4, x, 34.4, GUIDE)); parts.push({ x, y: 34.4, r: 0.2, e: 0.7, kind: 2 }); }
  for (const [name, x] of [["ROLLOVER-A", 7.2], ["ROLLOVER-B", 9.475], ["ROLLOVER-C", 11.75]]) {
    sensors.push({ name, x, y: 33.2, r: 0.55 });
    spots[name] = { x, y: 33.2, nx: 0, ny: -1 };
  }
  // Three stand-up targets on the shooter lane's wall.
  for (const [name, y] of [["TARGET-PIC", 14.6], ["TARGET-VALUE", 16.5], ["TARGET-USAGE", 18.4]]) {
    walls.push(seg(18.27, y, 18.27, y + 1.05, { r: 0.14, e: 0.35, kind: 2, name, active: true }));
    spots[name] = { x: 17.1, y: y + 0.5, nx: -1, ny: 0 };
  }
  spots.DRAIN = { x: 9.4, y: -0.6, nx: 0, ny: -1 };
  spots.LAUNCH = { x: 19.275, y: 3.2, nx: 0, ny: 1 };
  return { walls, parts, sensors, spots };
}

const FLIPPER = { len: 3.1, r0: 0.45, r1: 0.22, rest: -0.55, up: 0.5 };

export function createTable() {
  const { walls, parts, sensors, spots } = layout();
  const flippers = [
    { name: "LEFT", px: 5.55, py: 4.7, side: 1, angle: FLIPPER.rest, omega: 0, on: false },
    { name: "RIGHT", px: flip(5.55), py: 4.7, side: -1, angle: FLIPPER.rest, omega: 0, on: false },
  ];
  const ball = { x: 19.275, y: 3, vx: 0, vy: 0, z: 0, live: false, flight: null, spin: 0 };
  const plunger = { pull: 0, v: 0, held: false };
  const inside = new Set(), last = new Map(), events = [];
  let time = 0;

  const rules = { gravity: Math.sin((6.5 * Math.PI) / 180) * G, flipperSpeed: 1, plungerPower: 1, bounce: 1, tilted: false };

  // The flipper as a line from its pivot, fat at the pivot and thin at the tip.
  const flipperAt = (f) => {
    const a = f.side > 0 ? f.angle : Math.PI - f.angle;
    return { ax: f.px, ay: f.py, bx: f.px + FLIPPER.len * Math.cos(a), by: f.py + FLIPPER.len * Math.sin(a), w: f.side > 0 ? f.omega : -f.omega };
  };
  const PLUNGER_TOP = 2.3;
  const plungerTip = () => PLUNGER_TOP - plunger.pull;

  function serve() {
    Object.assign(ball, { x: 19.275, y: plungerTip() + BALL_R, vx: 0, vy: 0, z: 0, live: true, flight: null });
    inside.clear();
  }

  // Ask the rules about a hit, at most once in a short while for each thing.
  function ask(name, hit, contact) {
    const t = last.get(name);
    if (t !== undefined && time - t < 0.09) return null;
    last.set(name, time);
    const answer = hit(name, contact) ?? {};
    events.push({ name, ...contact, ...answer, time });
    return answer;
  }

  function bounce(nx, ny, e, surfaceVx = 0, surfaceVy = 0, rough = 0.12) {
    const rvx = ball.vx - surfaceVx, rvy = ball.vy - surfaceVy, vn = rvx * nx + rvy * ny;
    if (vn >= 0) return 0;
    const tx = -ny, ty = nx, vt = rvx * tx + rvy * ty;
    const dn = -(1 + e) * vn, dt = -Math.sign(vt) * Math.min(Math.abs(vt), rough * dn);
    ball.vx += dn * nx + dt * tx; ball.vy += dn * ny + dt * ty;
    ball.spin = vt;
    return -vn;
  }

  function closest(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-9;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
    return [ax + t * dx, ay + t * dy, t];
  }

  // A bounce off something with no name only makes a sound.
  const knocked = [0, 0, 0, 0, 0];
  function knock(kind, speed) {
    if (speed < 9 || time - knocked[kind] < 0.05) return;
    knocked[kind] = time;
    events.push({ name: "KNOCK", kind, speed, x: ball.x, y: ball.y, time, quiet: true });
  }

  function kick(answer, nx, ny) {
    const k = Number(answer?.kick) || 0;
    if (k) { ball.vx += k * nx; ball.vy += k * ny; }
  }

  // What the rules said: a kick along the normal, and maybe a GO TO.
  function answer(name, a, nx, ny) {
    kick(a, nx, ny);
    if (a?.jumpTo && a.jumpTo !== name) fly(name, a.jumpTo);
  }

  function collide(hit) {
    for (const w of walls) {
      const [cx, cy] = closest(ball.x, ball.y, w.ax, w.ay, w.bx, w.by);
      let dx = ball.x - cx, dy = ball.y - cy, d = Math.hypot(dx, dy);
      const reach = BALL_R + w.r;
      if (d >= reach || d === 0) continue;
      const nx = dx / d, ny = dy / d;
      if (w.gate) {
        const side = (ball.x - w.ax) * w.gate[0] + (ball.y - w.ay) * w.gate[1];
        if (side < 0 || ball.vx * w.gate[0] + ball.vy * w.gate[1] > 0) continue;
      }
      ball.x = cx + nx * reach; ball.y = cy + ny * reach;
      const speed = bounce(nx, ny, w.e * (w.kind === 0 ? rules.bounce : 1));
      if (w.name && w.active && speed > 3) { w.glow = 1; answer(w.name, ask(w.name, hit, { speed, nx, ny }), nx, ny); }
      else knock(w.kind, speed);
    }
    for (const p of parts) {
      let dx = ball.x - p.x, dy = ball.y - p.y, d = Math.hypot(dx, dy);
      const reach = BALL_R + p.r;
      if (d >= reach || d === 0) continue;
      const nx = dx / d, ny = dy / d;
      ball.x = p.x + nx * reach; ball.y = p.y + ny * reach;
      const speed = bounce(nx, ny, p.e);
      if (p.name && p.active && speed > 1) {
        p.glow = 1;
        answer(p.name, ask(p.name, hit, { speed, nx, ny }), nx, ny);
      } else knock(p.kind === 2 ? 1 : 0, speed);
    }
    for (const f of flippers) {
      const s = flipperAt(f), [cx, cy, t] = closest(ball.x, ball.y, s.ax, s.ay, s.bx, s.by);
      const r = FLIPPER.r0 + (FLIPPER.r1 - FLIPPER.r0) * t, reach = BALL_R + r;
      let dx = ball.x - cx, dy = ball.y - cy, d = Math.hypot(dx, dy);
      if (d >= reach || d === 0) continue;
      const nx = dx / d, ny = dy / d;
      ball.x = cx + nx * reach; ball.y = cy + ny * reach;
      // The flipper's surface moves: omega times the distance from the pivot.
      const sx = -s.w * (cy - f.py), sy = s.w * (cx - f.px);
      const speed = bounce(nx, ny, 0.5, sx, sy, 0.3);
      if (speed > 25) events.push({ name: "FLIPPER-HIT", speed, x: ball.x, y: ball.y, time, quiet: true });
    }
  }

  function sense(hit) {
    for (const s of sensors) {
      const near = Math.hypot(ball.x - s.x, ball.y - s.y) < s.r;
      if (near && !inside.has(s.name)) {
        inside.add(s.name);
        if (!s.up || ball.vy > 8) {
          answer(s.name, ask(s.name, hit, { speed: Math.hypot(ball.vx, ball.vy), nx: 0, ny: 1 }), 0, 0);
        }
      } else if (!near) inside.delete(s.name);
    }
  }

  // GO TO: the ball leaves the table and comes down at the paragraph it was sent to.
  function fly(from, to) {
    const spot = spots[to];
    if (!spot) return false;
    const d = Math.hypot(spot.x - ball.x, spot.y - ball.y);
    ball.flight = { from: [ball.x, ball.y], to, spot, t: 0, dur: 0.5 + d / 55, h: 2.5 + d / 5, speed: Math.hypot(ball.vx, ball.vy) };
    events.push({ name: "TAKE-OFF", from, to, time, quiet: true });
    return true;
  }

  function stepFlippers(dt) {
    for (const f of flippers) {
      const on = f.on && !rules.tilted, target = on ? FLIPPER.up : FLIPPER.rest;
      const accel = (on ? 2600 : 1400) * rules.flipperSpeed, max = (on ? 42 : 26) * rules.flipperSpeed;
      if (on) f.omega = Math.min(max, f.omega + accel * dt);
      else f.omega = Math.max(-max, f.omega - accel * dt);
      f.angle += f.omega * dt;
      if (f.angle >= FLIPPER.up) { f.angle = FLIPPER.up; if (f.omega > 0) { if (f.omega > 20) events.push({ name: `STOP-${f.name}`, time, quiet: true }); f.omega = 0; } }
      if (f.angle <= FLIPPER.rest) { f.angle = FLIPPER.rest; if (f.omega < 0) f.omega = 0; }
    }
  }

  function stepPlunger(dt) {
    if (plunger.held) { plunger.pull = Math.min(1.25, plunger.pull + dt * 1.6); plunger.v = 0; return; }
    if (plunger.pull > 0) {
      const w = 175 * Math.sqrt(rules.plungerPower);
      plunger.v -= w * w * plunger.pull * dt;
      plunger.pull += plunger.v * dt;
      if (plunger.pull <= 0) { plunger.pull = 0; plunger.v = 0; events.push({ name: "PLUNGER-STOP", time, quiet: true }); }
    }
  }

  function stepBall(dt, hit) {
    if (ball.flight) {
      const f = ball.flight;
      f.t += dt;
      const s = Math.min(1, f.t / f.dur), e = s * s * (3 - 2 * s);
      ball.x = f.from[0] + (f.spot.x - f.from[0]) * e;
      ball.y = f.from[1] + (f.spot.y - f.from[1]) * e;
      ball.z = 4 * f.h * s * (1 - s);
      if (s >= 1) {
        ball.flight = null; ball.z = 0;
        const { nx, ny } = f.spot, speed = Math.max(12, f.speed * 0.35);
        ball.vx = nx * 14; ball.vy = ny * 14;
        events.push({ name: "LAND", to: f.to, time, quiet: true });
        last.delete(f.to);
        answer(f.to, ask(f.to, hit, { speed, nx, ny }), nx, ny);
        inside.clear();
        for (const s2 of sensors) if (Math.hypot(ball.x - s2.x, ball.y - s2.y) < s2.r) inside.add(s2.name);
      }
      return;
    }
    ball.vy -= rules.gravity * dt;
    const v = Math.hypot(ball.vx, ball.vy);
    const drag = Math.exp(-0.06 * dt);                       // the ball rolls, and rolling costs a little
    ball.vx *= drag; ball.vy *= drag;
    if (v > 700) { ball.vx *= 700 / v; ball.vy *= 700 / v; }
    ball.x += ball.vx * dt; ball.y += ball.vy * dt;
    // The plunger's tip holds the ball in the shooter lane and pushes it up when let go.
    if (ball.x > 18.55 && ball.y - BALL_R < plungerTip()) {
      ball.y = plungerTip() + BALL_R;
      const tipV = -plunger.v;
      if (ball.vy < tipV) ball.vy = tipV;
      if (Math.abs(ball.vy) < 2 && !plunger.held && plunger.pull === 0) ball.vy = 0;
    }
    collide(hit);
    sense(hit);
    if (ball.y < -1.4) {
      ball.live = false;
      ask("DRAIN", hit, { speed: v, nx: 0, ny: -1 });
    }
  }

  return {
    ball, flippers, plunger, walls, parts, sensors, spots, rules, events,
    flipperAt, plungerTip, serve,
    get time() { return time; },
    /** Run the machine for `seconds`, in steps of 1/1200 s. */
    run(seconds, hit) {
      const n = Math.min(150, Math.round(seconds / STEP));
      for (let i = 0; i < n; i++) {
        time += STEP;
        stepFlippers(STEP); stepPlunger(STEP);
        if (ball.live) stepBall(STEP, hit);
      }
      for (const p of parts) if (p.glow) p.glow = Math.max(0, p.glow - seconds * 4);
      for (const w of walls) if (w.glow) w.glow = Math.max(0, w.glow - seconds * 5);
    },
    press(side, on) {
      const f = flippers[side === "LEFT" ? 0 : 1];
      if (f.on !== on) { f.on = on; events.push({ name: on ? `FLIP-${side}` : `DROP-${side}`, time, quiet: true }); }
    },
    pull(on, hit) {
      if (on === plunger.held) return;
      plunger.held = on;
      if (!on && plunger.pull > 0.05 && ball.live && ball.x > 18.55 && ball.y < 6) ask("LAUNCH", hit, { speed: plunger.pull, nx: 0, ny: 1 });
    },
    nudge(dir, hit) {
      if (!ball.live || ball.flight) return null;
      ball.vx += dir * 9; ball.vy += 5;
      last.delete("NUDGE");
      return ask("NUDGE", hit, { speed: 9, nx: dir, ny: 0.5 });
    },
    fly,
  };
}
