# AGENTS.md

A pinball table that is a COBOL program, drawn by COBOL on the GPU. `README.md` says what each program does.

| Path | What |
|---|---|
| `cob/` | TABLE (the rules, on the CPU) and the programs that draw: PLAYFIELD, SPARKS, SPARK, GLASS |
| `site/` | the page: `physics.js` is the machine, `app.js` plays, edits and draws, `rules.js` and `goto.js` run TABLE, `sound.js` makes the sounds |
| `vendor/cobgl/` | cobgl's `src/`, unchanged, at `COMMIT` |
| `test/`, `site/check.mjs` | the checks CI runs (commands in the README) |

Rules:

- The rules live in TABLE. `physics.js` knows walls, flippers and the plunger, never scores or lights.
- Every thing the ball can hit with a name has a paragraph of that name, dispatched from `MAIN-LINE`.
- If a picture can be computed in COBOL, compute it in COBOL. The page only passes numbers.
- A number worth playing with goes in WORKING-STORAGE with a `VALUE` and an 88 `THRU` range: that makes it a slider.
- Every program has to compile in GnuCOBOL as well. Fixed format, columns 8 to 72.
- The table is an original design. Keep it that way.
- Don't edit `vendor/`; fix cobgl and copy it again.
