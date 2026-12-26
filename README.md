# PERFORM Pinball

A pinball table that is a COBOL program. Every bumper, rubber, lane and target on it is a paragraph, and when the ball
hits one, the machine CALLs the program and `MAIN-LINE` PERFORMs that paragraph. Change a paragraph while you play, and
the next hit runs your version.

**Play it: [cobolverse.github.io/perform-pinball](https://cobolverse.github.io/perform-pinball/)**

The table is drawn by COBOL too. [cobgl](https://github.com/cobolverse/cobgl) compiles the programs below as the page loads,
and your graphics card runs them for every pixel of every frame.

| Program | |
|---|---|
| [`TABLE`](cob/TABLE.cbl) | the rules. Pop bumpers, slingshots, top lanes, targets, the GO TO lane, the drain, ball save and tilt are its paragraphs. Runs on the CPU |
| [`PLAYFIELD`](cob/PLAYFIELD.cbl) | the table: the paint with a COBOL coding form printed on it, the call graph from `MAIN-LINE` to the pops, the walls, rubbers, inserts, flippers, plunger and the steel ball |
| [`SPARKS`](cob/SPARKS.cbl), [`SPARK`](cob/SPARK.cbl) | the sparks off each hit: a vertex program and the pixels it hands over |
| [`GLASS`](cob/GLASS.cbl) | the glass: the glow, the shake, and the dot matrix display |

## Play

- **Flippers:** <kbd>Z</kbd> and <kbd>/</kbd>, the arrow keys, or the shift keys. On a phone, the two halves of the table.
- **Plunger:** hold <kbd>Space</kbd> (or <kbd>Enter</kbd>, or the down arrow) and let go. The longer you hold, the harder it shoots.
- **Nudge:** <kbd>N</kbd>. Three warnings, then TILT, and the flippers go dead until the ball drains.
- <kbd>P</kbd> pauses, <kbd>M</kbd> mutes.

Light A, B and C at the top to raise the multiplier (the flippers move the lit lanes along). Hit PIC, VALUE and USAGE on the
right to compile, which lights the GO TO lane for a jackpot.

## Things to try

- In `POP-LEFT`, change `COMPUTE KICK = POP-KICK + HIT-SPEED * 0.2` to `COMPUTE KICK = 120`. The next time the ball touches that
  bumper, it fires the ball back at 120 inches a second.
- The lane up the left side ends with `GO TO POP-TOP.` Name another paragraph, such as `GO TO TARGET-PIC.` or `GO TO DRAIN.`,
  and the ball flies there next time. `GO TO` takes control and the ball with it.
- Turn the sliders. Each one is a `VALUE` in WORKING-STORAGE, and an 88 with `THRU` gives its range. `TILT-DEGREES` is how
  steep the table is; at 11 the ball comes down fast.
- In `PLAYFIELD`, set `PAINT-R` to 0.3, or `SHADOW-REACH` to 1.2.
- "Copy a link to my table" puts your COBOL in the link.

A mistake gets its line number, and the last version that worked stays in the machine. A loop that never ends is caught in
a worker before it reaches the table.

## How it works

The machine is [`site/physics.js`](site/physics.js): real units, inches and seconds, on a table 20¼ by 41½ inches tilted
6½ degrees. It steps 1,200 times a second. Flippers turn with an angular speed that the ball feels, the plunger is a spring,
and gates let the ball through one way. It knows walls and flippers but no rules: when the ball touches something with a
name, it asks TABLE, which answers with `KICK`, the speed that thing fires the ball back at along its face.

cobgl doesn't do `GO TO` yet, so the page does ([`site/goto.js`](site/goto.js)): before compiling, each `GO TO NAME` becomes
`MOVE "NAME" TO JUMP-TO` and `EXIT PARAGRAPH`, so that nothing after it runs. The machine then flies the ball to NAME and
PERFORMs NAME where it lands. GnuCOBOL compiles `TABLE.cbl` as written.

The sounds are made as they're needed, from oscillators and noise. There are no sound files.

## Work on it

```sh
python3 site/build.py --out _site && python3 -m http.server -d _site    # play it
node --test test/physics.test.mjs                                      # the machine, without a browser
node test/compare.mjs                                                  # needs GnuCOBOL 3
npm install --no-save playwright-core@1 && node site/check.mjs _site   # needs Chrome
```

`physics.test.mjs` plunges, flips and has a robot play for ten minutes, and the ball must never leave the table.
`compare.mjs` has GnuCOBOL compile every program, then plays a game of hits through TABLE in GnuCOBOL and in cobgl, and
they have to agree on every score, light and kick. `check.mjs` plays, edits, breaks and fixes the table in Chrome, on a
desktop and a phone.

`vendor/cobgl` is an unchanged copy of cobgl's `src/` at the commit in [`COMMIT`](vendor/cobgl/COMMIT). Fix it there.
