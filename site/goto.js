// GO TO, for the page. cobgl doesn't do GO TO, so before compiling, each `GO TO NAME` becomes
// `MOVE "NAME" TO JUMP-TO` and `EXIT PARAGRAPH`, which is what GO TO means to the rest of the
// paragraph: nothing after it runs. The machine then flies the ball to NAME and, when it lands,
// PERFORMs NAME. GnuCOBOL compiles TABLE.cbl as it is, GO TO and all.

const GO_TO = /\bGO\s+TO\s+([A-Z0-9][A-Z0-9-]*)/i;

/** The source with every GO TO rewritten, and for each new line, the line it came from. */
export function standIn(source) {
  const lines = source.split("\n"), out = [], from = [];
  lines.forEach((line, i) => {
    const code = line.slice(0, 72), m = /^.{6}[*/]/.test(code) ? null : GO_TO.exec(code.replace(/"[^"]*"?|\*>.*$/g, (s) => " ".repeat(s.length)));
    if (!m) { out.push(line); from.push(i + 1); return; }
    const before = code.slice(0, m.index), after = code.slice(m.index + m[0].length), indent = " ".repeat(Math.max(11, m.index));
    if (before.slice(7).trim()) { out.push(before); from.push(i + 1); }
    out.push(`${indent}MOVE "${m[1].toUpperCase()}" TO JUMP-TO`); from.push(i + 1);
    out.push(`${indent}EXIT PARAGRAPH${after}`); from.push(i + 1);
  });
  return { source: out.join("\n"), from };
}

/** Where each paragraph starts and ends, by line, 1 to n. */
export function paragraphs(source) {
  const list = [], lines = source.split("\n");
  let inProcedure = false;
  lines.forEach((l, i) => {
    if (/^.{7}PROCEDURE\s+DIVISION/i.test(l)) { inProcedure = true; return; }
    const m = inProcedure && /^.{7}([A-Z0-9][A-Z0-9-]*)\.\s*$/i.exec(l);
    if (m) { if (list.length) list.at(-1).to = i; list.push({ name: m[1].toUpperCase(), from: i + 1, to: lines.length }); }
  });
  return list;
}

export const MACHINE = ["SCORE", "BALL_NO", "MULTIPLIER", "LIT_A", "LIT_B", "LIT_C", "LIT_PIC", "LIT_VALUE", "LIT_USAGE", "JACKPOT_LIT", "WARNINGS", "TILTED", "SAVED", "GAME_OVER"];

const enc = new TextEncoder(), dec = new TextDecoder("latin1");
export const putText = (bytes, text) => bytes.set(enc.encode(String(text).toUpperCase().padEnd(bytes.length).slice(0, bytes.length)));
export const getText = (bytes) => dec.decode(bytes).trim();
