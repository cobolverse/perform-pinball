// TABLE runs on the CPU, as JavaScript that cobgl makes from it, with GO TO done by goto.js.
import { compile, CobolError } from "./cobgl/cobgl.js";
import { standIn, paragraphs } from "./goto.js";
export { putText, getText, MACHINE } from "./goto.js";

// A half-typed PERFORM UNTIL may never end, and on the page that would freeze the table,
// so a new version first takes a hit on every paragraph in a worker.
const WORKER = URL.createObjectURL(new Blob([`onmessage = ({ data }) => {
  try {
    const { L, RUN } = new Function(data.code)();
    const put = (name) => { const b = new TextEncoder().encode(name.padEnd(16).slice(0, 16)); L.HIT_ON.set(b); };
    for (const name of data.names) for (const speed of [0, 40, 300]) {
      put(name); L.HIT_SPEED = speed; L.NORMAL_Y = 1; L.BALL_TIME = speed / 10; RUN();
    }
    postMessage("");
  } catch (e) { postMessage(e.message); }
};`], { type: "text/javascript" }));

const NEEDS = ["HIT_ON", "HIT_SPEED", "NORMAL_X", "NORMAL_Y", "BALL_TIME", "KICK", "SHAKE", "JUMP_TO", "DMD_TEXT", "SCORE", "BALL_NO", "MULTIPLIER"];

/** Compile TABLE and try it. Throws a CobolError with the line in the source as written. */
export async function compileTable(source, names) {
  const { source: rewritten, from } = standIn(source);
  let made;
  try { made = compile(rewritten, { target: "js", file: "TABLE" }); }
  catch (e) { if (e instanceof CobolError && e.line) e.line = from[e.line - 1] ?? e.line; throw e; }
  const known = new Set(paragraphs(source).map((p) => p.name));
  for (const m of rewritten.matchAll(/MOVE "([A-Z0-9-]+)" TO JUMP-TO/g)) {
    if (!known.has(m[1])) { const line = source.split("\n").findIndex((l) => new RegExp(`GO\\s+TO\\s+${m[1]}\\b`, "i").test(l)) + 1; throw Object.assign(new CobolError(`There is no paragraph called ${m[1]}.`), { line, file: "TABLE" }); }
  }
  const wrong = await new Promise((done) => {
    const w = new Worker(WORKER), end = (m) => { clearTimeout(timer); w.terminate(); done(m); };
    const timer = setTimeout(() => end("TABLE never gets to its GOBACK. Is there a PERFORM UNTIL that never ends?"), 1500);
    w.onmessage = (e) => end(e.data);
    w.onerror = (e) => end(e.message);
    w.postMessage({ code: made.code, names });
  });
  if (wrong) throw new Error(wrong);
  const program = new Function(made.code)();
  for (const n of NEEDS) if (!(n in program.L)) throw new Error(`The machine needs ${n.replaceAll("_", "-")} in TABLE's LINKAGE SECTION.`);
  return { ...program, dials: made.dials, paragraphs: paragraphs(source) };
}

