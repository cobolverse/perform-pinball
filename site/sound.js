// Every sound is made here, as it's needed, out of oscillators and noise. There are no files.
// The machine's coil sounds are a thump of filtered noise and a falling tone; the chimes are
// three partials that ring off.

export function createSound() {
  let ctx = null, master, roll, rollGain, noise, muted = false;

  function start() {
    if (ctx) { ctx.resume(); return; }
    ctx = new AudioContext();
    master = ctx.createGain(); master.gain.value = 0.55;
    const squash = ctx.createDynamicsCompressor();
    squash.threshold.value = -14; squash.ratio.value = 5;
    master.connect(squash).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // The ball rolling: noise through a low band, louder and brighter as it speeds up.
    roll = ctx.createBiquadFilter(); roll.type = "bandpass"; roll.Q.value = 0.9; roll.frequency.value = 180;
    rollGain = ctx.createGain(); rollGain.gain.value = 0;
    const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
    src.connect(roll).connect(rollGain).connect(master); src.start();
  }

  const now = () => ctx.currentTime;
  function burst({ at = 0, length = 0.08, gain = 0.5, freq = 800, q = 1, type = "bandpass", sweep = 1 }) {
    const t = now() + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; s.playbackRate.value = 0.7 + Math.random() * 0.6;
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * sweep), t + length);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0008, t + length);
    s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 0.5); s.stop(t + length + 0.02);
  }
  function tone({ at = 0, freq = 440, to = freq, length = 0.2, gain = 0.3, type = "sine", attack = 0.003 }) {
    const t = now() + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + length);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    o.connect(g).connect(master); o.start(t); o.stop(t + length + 0.05);
  }
  const chime = (freq, gain = 0.16, at = 0) => [1, 2.76, 5.4].forEach((p, i) => tone({ at, freq: freq * p, length: 1.1 / (i + 1), gain: gain / (i * 1.6 + 1), attack: 0.002 }));
  const loud = (speed, k = 120) => Math.min(1, 0.25 + speed / k);

  const sounds = {
    POP(speed) { const v = loud(speed); burst({ length: 0.05, gain: 0.9 * v, freq: 2200, q: 0.7 }); tone({ freq: 210, to: 70, length: 0.16, gain: 0.55 * v, type: "triangle" }); burst({ at: 0.01, length: 0.12, gain: 0.25 * v, freq: 500, q: 2, sweep: 0.4 }); },
    SLING(speed) { const v = loud(speed); burst({ length: 0.07, gain: 0.8 * v, freq: 1400, q: 0.8, sweep: 0.5 }); tone({ freq: 140, to: 55, length: 0.12, gain: 0.45 * v, type: "triangle" }); },
    TARGET(speed) { const v = loud(speed); burst({ length: 0.04, gain: 0.6 * v, freq: 3200, q: 2 }); tone({ freq: 620, to: 520, length: 0.09, gain: 0.25 * v, type: "square" }); },
    LANE(i) { chime([523.25, 659.25, 783.99][i] ?? 600); },
    GOTO() { tone({ freq: 160, to: 1300, length: 0.55, gain: 0.25, type: "sawtooth" }); burst({ length: 0.6, gain: 0.3, freq: 600, q: 1.5, sweep: 6 }); },
    LAND() { tone({ freq: 120, to: 40, length: 0.22, gain: 0.7, type: "sine" }); burst({ length: 0.1, gain: 0.6, freq: 900, q: 0.8, sweep: 0.3 }); },
    FLIP() { burst({ length: 0.045, gain: 0.55, freq: 700, q: 0.9, sweep: 0.4 }); tone({ freq: 95, to: 50, length: 0.08, gain: 0.5, type: "triangle" }); },
    STOP() { burst({ length: 0.03, gain: 0.3, freq: 1800, q: 1.2 }); },
    DROP() { burst({ length: 0.05, gain: 0.18, freq: 400, q: 1 }); },
    BAT(speed) { const v = loud(speed, 220); burst({ length: 0.04, gain: 0.5 * v, freq: 1100, q: 1 }); },
    KNOCK(speed, kind) { const v = Math.min(1, speed / 160); burst({ length: 0.03 + 0.03 * v, gain: 0.45 * v, freq: kind === 0 ? 2600 : 900, q: kind === 0 ? 3 : 1 }); if (kind === 0) tone({ freq: 1900 + Math.random() * 400, length: 0.06, gain: 0.05 * v, type: "sine" }); },
    PLUNGE(pull) { burst({ length: 0.12, gain: 0.5 * pull + 0.2, freq: 500, q: 0.7, sweep: 2.5 }); },
    SPRING() { burst({ length: 0.06, gain: 0.35, freq: 1500, q: 4 }); },
    DRAIN() { [392, 330, 262, 196].forEach((f, i) => tone({ at: i * 0.14, freq: f, length: 0.3, gain: 0.18, type: "triangle" })); },
    SAVED() { [523, 659, 784].forEach((f, i) => chime(f, 0.12, i * 0.09)); },
    BIG() { [523, 659, 784, 1046].forEach((f, i) => chime(f, 0.14, i * 0.07)); tone({ freq: 90, to: 45, length: 0.5, gain: 0.5, type: "sine" }); },
    TILT() { tone({ freq: 110, length: 0.9, gain: 0.3, type: "sawtooth" }); },
    NUDGE() { tone({ freq: 70, to: 40, length: 0.2, gain: 0.6, type: "sine" }); burst({ length: 0.12, gain: 0.3, freq: 300, q: 0.6 }); },
    START() { [262, 330, 392, 523, 659].forEach((f, i) => chime(f, 0.1, i * 0.08)); },
    BAD() { tone({ freq: 180, to: 140, length: 0.25, gain: 0.18, type: "square" }); },
  };

  return {
    start,
    get running() { return !!ctx && ctx.state === "running"; },
    get muted() { return muted; },
    set muted(v) { muted = v; if (master) master.gain.setTargetAtTime(v ? 0 : 0.55, now(), 0.02); },
    play(name, ...args) { if (ctx && !muted) sounds[name]?.(...args); },
    /** The rolling sound follows the ball. */
    rolling(speed, onTable) {
      if (!ctx) return;
      const v = onTable ? Math.min(1, speed / 220) : 0;
      rollGain.gain.setTargetAtTime(v * 0.16, now(), 0.04);
      roll.frequency.setTargetAtTime(120 + v * 500, now(), 0.05);
    },
  };
}
