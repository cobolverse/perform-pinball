       IDENTIFICATION DIVISION.
       PROGRAM-ID. PLAYFIELD.
      * The table as you see it. Your GPU CALLs this program once for
      * every pixel of every frame. X and Y are inches on the table,
      * from its bottom left corner. The machine passes where the
      * ball, the flippers and every wall and bumper are.
       DATA DIVISION.
       WORKING-STORAGE SECTION.
      * The paint under everything, and the grid printed on it.
       01 PAINT-R              COMP-1 VALUE 0.035.
          88 PAINT-R-RANGE     VALUE 0 THRU 0.4.
       01 PAINT-G              COMP-1 VALUE 0.065.
          88 PAINT-G-RANGE     VALUE 0 THRU 0.4.
       01 PAINT-B              COMP-1 VALUE 0.15.
          88 PAINT-B-RANGE     VALUE 0 THRU 0.4.
       01 GRID                 COMP-1 VALUE 1.
          88 GRID-RANGE        VALUE 0 THRU 3.
      * The lamps under the plastics that light the whole table.
       01 GENERAL-LIGHT        COMP-1 VALUE 1.
          88 GENERAL-LIGHT-RANGE VALUE 0 THRU 3.
      * How far the light throws shadows, and how dark they are.
       01 SHADOW-REACH         COMP-1 VALUE 0.3.
          88 SHADOW-RANGE      VALUE 0 THRU 1.5.
       01 SHADOW-DEPTH         COMP-1 VALUE 0.55.
          88 SHADOW-DEPTH-RANGE VALUE 0 THRU 1.
       01 POP-HUE              COMP-1 VALUE 0.52.
          88 POP-HUE-RANGE     VALUE 0 THRU 1.
       01 FLIPPER-HUE          COMP-1 VALUE 0.09.
          88 FLIPPER-HUE-RANGE VALUE 0 THRU 1.
       01 WORDS-TOP            PIC X(19) VALUE "PROCEDURE DIVISION.".
       01 WORDS-LANE           PIC X(5) VALUE "GO TO".
       01 WORDS-LANES          PIC X(3) VALUE "ABC".
       01 WORDS-POPS           PIC X(15) VALUE "LEFT RIGHTTOP  ".
       01 WORDS-PERFORM        PIC X(7) VALUE "PERFORM".
       01 WORDS-TARGETS        PIC X(15) VALUE "PIC  VALUEUSAGE".
       01 WORDS-APRON          PIC X(20) VALUE "PERFORM UNTIL DRAIN.".
       01 WORDS-MAIN           PIC X(9) VALUE "MAIN-LINE".
       LOCAL-STORAGE SECTION.
       01 X                    COMP-1.
       01 Y                    COMP-1.
       01 AA                   COMP-1.
       01 R                    COMP-1.
       01 G                    COMP-1.
       01 B                    COMP-1.
       01 SX                   COMP-1.
       01 SY                   COMP-1.
       01 SHADE                COMP-1.
       01 LIT                  COMP-1.
       01 D                    COMP-1.
       01 DS                   COMP-1.
       01 T                    COMP-1.
       01 W                    COMP-1.
       01 K                    COMP-1.
       01 Q                    COMP-1.
       01 AX                   COMP-1.
       01 AY                   COMP-1.
       01 EX                   COMP-1.
       01 EY                   COMP-1.
       01 PX                   COMP-1.
       01 PY                   COMP-1.
       01 HX                   COMP-1.
       01 HY                   COMP-1.
       01 HUE                  COMP-1.
       01 CR                   COMP-1.
       01 CG                   COMP-1.
       01 CB                   COMP-1.
       01 NX                   COMP-1.
       01 NY                   COMP-1.
       01 NZ                   COMP-1.
       01 RX                   COMP-1.
       01 RY                   COMP-1.
       01 RZ                   COMP-1.
       01 HALO                 COMP-1.
       01 MIX                  COMP-1.
       01 I                    PIC S9(9) COMP-5.
       01 N                    PIC S9(9) COMP-5.
       01 SPOT.
          05 SPOT-X            COMP-1.
          05 SPOT-Y            COMP-1.
       01 INK                  COMP-1.
       LINKAGE SECTION.
       01 FRAME.
          05 SCREEN-W          COMP-1.
          05 SCREEN-H          COMP-1.
          05 CLOCK             COMP-1.
       01 VIEW.
          05 VIEW-LEFT         COMP-1.
          05 VIEW-BOTTOM       COMP-1.
          05 VIEW-SCALE        COMP-1.
       01 BALL.
          05 BALL-X            COMP-1.
          05 BALL-Y            COMP-1.
          05 BALL-Z            COMP-1.
          05 BALL-SHOWN        COMP-1.
       01 FLIPPERS.
          05 LEFT-X            COMP-1.
          05 LEFT-Y            COMP-1.
          05 LEFT-TIP-X        COMP-1.
          05 LEFT-TIP-Y        COMP-1.
          05 RIGHT-X           COMP-1.
          05 RIGHT-Y           COMP-1.
          05 RIGHT-TIP-X       COMP-1.
          05 RIGHT-TIP-Y       COMP-1.
          05 PLUNGER-TIP       COMP-1.
       01 JUMP.
          05 JUMP-FROM-X       COMP-1.
          05 JUMP-FROM-Y       COMP-1.
          05 JUMP-TO-X         COMP-1.
          05 JUMP-TO-Y         COMP-1.
          05 JUMP-LIGHT        COMP-1.
       01 COUNTS.
          05 WALL-COUNT        COMP-1.
          05 PART-COUNT        COMP-1.
          05 LAMP-COUNT        COMP-1.
       01 WALLS.
          05 WALL              OCCURS 64.
             10 WALL-AX        COMP-1.
             10 WALL-AY        COMP-1.
             10 WALL-EX        COMP-1.
             10 WALL-EY        COMP-1.
       01 WALL-LOOKS.
          05 WALL-LOOK         OCCURS 64.
             10 WALL-R         COMP-1.
             10 WALL-KIND      COMP-1.
             10 WALL-GLOW      COMP-1.
             10 WALL-LIT       COMP-1.
       01 PARTS.
          05 PART              OCCURS 32.
             10 PART-X         COMP-1.
             10 PART-Y         COMP-1.
             10 PART-R         COMP-1.
             10 PART-KIND      COMP-1.
       01 PART-LIGHTS.
          05 PART-GLOW         OCCURS 32 COMP-1.
       01 LAMPS.
          05 LAMP              OCCURS 24.
             10 LAMP-X         COMP-1.
             10 LAMP-Y         COMP-1.
             10 LAMP-SIZE      COMP-1.
             10 LAMP-ON        COMP-1.
       01 LAMP-HUES.
          05 LAMP-HUE          OCCURS 24 COMP-1.
       01 PIXEL.
          05 PIXEL-X           COMP-1.
          05 PIXEL-Y           COMP-1.
       01 COLOR-OUT.
          05 OUT-R             COMP-1.
          05 OUT-G             COMP-1.
          05 OUT-B             COMP-1.
       PROCEDURE DIVISION USING FRAME VIEW BALL FLIPPERS JUMP COUNTS
                                WALLS WALL-LOOKS PARTS PART-LIGHTS
                                LAMPS LAMP-HUES PIXEL COLOR-OUT.
       MAIN-LINE.
           COMPUTE X = VIEW-LEFT + PIXEL-X * VIEW-SCALE
           COMPUTE Y = VIEW-BOTTOM + PIXEL-Y * VIEW-SCALE
           COMPUTE AA = VIEW-SCALE * 1.3
      *    The light is above the top of the table, so shadows fall
      *    towards the flippers. SX and SY are where a shadow on this
      *    pixel would come from.
           COMPUTE SX = X + SHADOW-REACH * 0.35
           COMPUTE SY = Y + SHADOW-REACH
           MOVE 1 TO SHADE
           PERFORM PAINT-PLAYFIELD
           PERFORM PRINT-WORDS
           PERFORM DRAW-CALL-GRAPH
           IF JUMP-LIGHT > 0
               PERFORM DRAW-JUMP
           END-IF
           PERFORM LIGHT-LAMPS
           PERFORM THROW-SHADOWS
           COMPUTE R = R * SHADE
           COMPUTE G = G * SHADE
           COMPUTE B = B * SHADE
           PERFORM DRAW-PARTS
           PERFORM DRAW-WALLS
           PERFORM DRAW-FLIPPERS
           PERFORM DRAW-PLUNGER
           IF BALL-SHOWN > 0
               PERFORM DRAW-BALL
           END-IF
           PERFORM DRAW-CABINET
           MOVE R TO OUT-R
           MOVE G TO OUT-G
           MOVE B TO OUT-B
           GOBACK.

      * The paint, with a COBOL coding form printed on it: a ruled
      * line for every card, and the margins of areas A and B.
       PAINT-PLAYFIELD.
           COMPUTE K = 0.75 + 0.25 * Y / 41
           COMPUTE R = PAINT-R * K
           COMPUTE G = PAINT-G * K
           COMPUTE B = PAINT-B * K
           COMPUTE D = FUNCTION ABS(FUNCTION FRACTION-PART(
                       Y / 0.84 + 100) - 0.5) * 0.84
           COMPUTE LIT = 0.05 * GRID * FUNCTION MAX(0, 1 - D / AA)
           PERFORM VARYING I FROM 1 BY 1 UNTIL I > 4
               EVALUATE I
                   WHEN 1 MOVE 1.6 TO T
                   WHEN 2 MOVE 1.95 TO T
                   WHEN 3 MOVE 3.15 TO T
                   WHEN 4 MOVE 16.9 TO T
               END-EVALUATE
               COMPUTE D = FUNCTION ABS(X - T)
               COMPUTE LIT = LIT + 0.11 * GRID
                           * FUNCTION MAX(0, 1 - D / AA)
           END-PERFORM
           COMPUTE R = R + LIT * 0.35
           COMPUTE G = G + LIT * 0.75
           COMPUTE B = B + LIT
      *    Warm light over the slingshots, cool light under the pops.
           COMPUTE K = FUNCTION EXP(0 - ((X - 3.9) ** 2
                     + (Y - 9.6) ** 2) / 9)
                     + FUNCTION EXP(0 - ((X - 14.9) ** 2
                     + (Y - 9.6) ** 2) / 9)
           COMPUTE T = FUNCTION EXP(0 - ((X - 9.4) ** 2
                     + (Y - 25.8) ** 2) / 22)
           COMPUTE Q = FUNCTION EXP(0 - ((X - 9.475) ** 2
                     + (Y - 33.4) ** 2) / 10)
           COMPUTE R = R + GENERAL-LIGHT * (0.1 * K + 0.02 * T
                     + 0.07 * Q)
           COMPUTE G = G + GENERAL-LIGHT * (0.06 * K + 0.07 * T
                     + 0.05 * Q)
           COMPUTE B = B + GENERAL-LIGHT * (0.025 * K + 0.11 * T
                     + 0.03 * Q).

      * Words printed on the playfield, as DRAW-TEXT draws them.
       PRINT-WORDS.
           MOVE 0 TO INK
           IF Y > 13.4 AND Y < 14.2
               COMPUTE SPOT-X = (X - 3.55) / 0.62
               COMPUTE SPOT-Y = (Y - 13.4) / 0.8
               CALL "DRAW-TEXT" USING WORDS-TOP SPOT INK
           END-IF
           IF X > 0.75 AND X < 1.85 AND Y > 15.5 AND Y < 18.5
               COMPUTE SPOT-X = (Y - 15.5) / 0.6
               COMPUTE SPOT-Y = (1.85 - X) / 1.1
               CALL "DRAW-TEXT" USING WORDS-LANE SPOT INK
           END-IF
           IF Y > 31.2 AND Y < 32
               COMPUTE SPOT-X = (X - 7.2 + 0.25) / 0.5
               COMPUTE Q = FUNCTION INTEGER(SPOT-X / 4.55 + 0.5)
               IF Q >= 0 AND Q < 3
                   COMPUTE SPOT-X = (X - 7.2 - Q * 2.275 + 0.25) / 0.5
                   IF SPOT-X >= 0 AND SPOT-X < 1
                       COMPUTE SPOT-X = SPOT-X + Q
                       COMPUTE SPOT-Y = (Y - 31.2) / 0.8
                       CALL "DRAW-TEXT" USING WORDS-LANES SPOT INK
                   END-IF
               END-IF
           END-IF
           IF X > 15.6 AND X < 17.1 AND Y > 14.4 AND Y < 19.6
               COMPUTE Q = FUNCTION INTEGER((Y - 14.6) / 1.9)
               COMPUTE T = Y - 14.6 - Q * 1.9
               IF Q >= 0 AND Q < 3 AND T > 0.2 AND T < 0.75
                   COMPUTE SPOT-X = (X - 15.6) / 0.3
                   IF SPOT-X < 5
                       COMPUTE SPOT-X = SPOT-X + Q * 5
                       COMPUTE SPOT-Y = (T - 0.2) / 0.55
                       CALL "DRAW-TEXT" USING WORDS-TARGETS SPOT INK
                   END-IF
               END-IF
           END-IF
           IF INK > 0
               COMPUTE R = R * 0.4 + 0.42
               COMPUTE G = G * 0.4 + 0.33
               COMPUTE B = B * 0.4 + 0.2
           END-IF.

      * A flow chart is printed under the pop bumpers: MAIN-LINE, and
      * a line to each paragraph it PERFORMs. A line lights up when
      * its paragraph runs, and so does MAIN-LINE.
       DRAW-CALL-GRAPH.
           MOVE X TO PX
           MOVE Y TO PY
           MOVE 9.4 TO AX
           MOVE 19.05 TO AY
           MOVE 0 TO HALO
           PERFORM VARYING I FROM 1 BY 1 UNTIL I > 3
               COMPUTE N = PART-COUNT - 3 + I
               MOVE PART-X(N) TO EX
               MOVE PART-Y(N) TO EY
               PERFORM HOW-FAR
               MOVE PART-GLOW(N) TO LIT
               COMPUTE HALO = FUNCTION MAX(HALO, LIT)
               COMPUTE K = FUNCTION FRACTION-PART(T * 5 - CLOCK * 1.5
                         + 10)
               COMPUTE W = 0.045 + 0.05 * LIT
               IF D < W + AA
                   COMPUTE MIX = FUNCTION MAX(0,
                                 FUNCTION MIN(1, (W - D) / AA + 0.5))
                   COMPUTE T = 0.1 + 0.08 * FUNCTION MAX(0,
                               FUNCTION SIN(K * 6.2832)) + LIT * 1.1
                   COMPUTE R = R + MIX * T * 0.35
                   COMPUTE G = G + MIX * T * 0.8
                   COMPUTE B = B + MIX * T * 0.9
               ELSE
                   COMPUTE T = LIT * 0.25 * FUNCTION EXP(0 - D * 6)
                   COMPUTE R = R + T * 0.3
                   COMPUTE G = G + T * 0.8
                   COMPUTE B = B + T
               END-IF
           END-PERFORM
           COMPUTE D = FUNCTION MAX(FUNCTION ABS(X - 9.4) - 1.75,
                                    FUNCTION ABS(Y - 18.6) - 0.45)
           IF D < AA
               COMPUTE MIX = FUNCTION MAX(0,
                             FUNCTION MIN(1, (0 - D) / AA + 0.5))
               COMPUTE R = R * (1 - MIX) + MIX * (0.02 + 0.08 * HALO)
               COMPUTE G = G * (1 - MIX) + MIX * (0.05 + 0.25 * HALO)
               COMPUTE B = B * (1 - MIX) + MIX * (0.1 + 0.3 * HALO)
               IF D > -0.06
                   COMPUTE R = R + 0.1 + 0.3 * HALO
                   COMPUTE G = G + 0.3 + 0.6 * HALO
                   COMPUTE B = B + 0.38 + 0.6 * HALO
               END-IF
               COMPUTE SPOT-X = (X - 9.4) / 0.36 + 4.5
               COMPUTE SPOT-Y = (Y - 18.3) / 0.6
               CALL "DRAW-TEXT" USING WORDS-MAIN SPOT INK
               IF INK > 0
                   COMPUTE R = 0.3 + 0.6 * HALO
                   COMPUTE G = 0.7 + 0.3 * HALO
                   COMPUTE B = 0.8 + 0.2 * HALO
               END-IF
           END-IF.

      * Where GO TO sent the ball: a line across the table, with the
      * dashes running towards the paragraph it went to.
       DRAW-JUMP.
           MOVE X TO PX
           MOVE Y TO PY
           MOVE JUMP-FROM-X TO AX
           MOVE JUMP-FROM-Y TO AY
           MOVE JUMP-TO-X TO EX
           MOVE JUMP-TO-Y TO EY
           PERFORM HOW-FAR
           COMPUTE W = FUNCTION SQRT((EX - AX) ** 2 + (EY - AY) ** 2)
           COMPUTE K = FUNCTION FRACTION-PART(T * W / 0.9
                     - CLOCK * 4 + 50)
           IF K < 0.55
               COMPUTE LIT = JUMP-LIGHT * FUNCTION MAX(0,
                             1 - D / (0.09 + AA))
               COMPUTE R = R + LIT * 1.1
               COMPUTE G = G + LIT * 0.35
               COMPUTE B = B + LIT * 0.25
           END-IF
           COMPUTE D = FUNCTION SQRT((X - EX) ** 2 + (Y - EY) ** 2)
           COMPUTE LIT = JUMP-LIGHT * FUNCTION MAX(0,
                         1 - FUNCTION ABS(D - 0.9) / 0.08)
           COMPUTE R = R + LIT
           COMPUTE G = G + LIT * 0.35
           COMPUTE B = B + LIT * 0.25.

      * The inserts. A lamp under the plastic shines through it when
      * the machine turns it on, and glows round it.
       LIGHT-LAMPS.
           COMPUTE N = LAMP-COUNT
           PERFORM VARYING I FROM 1 BY 1 UNTIL I > N
               COMPUTE D = FUNCTION SQRT((X - LAMP-X(I)) ** 2
                         + (Y - LAMP-Y(I)) ** 2) - LAMP-SIZE(I)
               IF D < 2
                   MOVE LAMP-HUE(I) TO HUE
                   PERFORM HUE-TO-COLOUR
                   COMPUTE LIT = LAMP-ON(I)
                   IF D < 0
                       COMPUTE K = 1 + D / LAMP-SIZE(I)
                       COMPUTE MIX = FUNCTION MIN(1, (0 - D) / AA)
                       COMPUTE T = 0.13 + LIT * (0.9 - 0.5 * K)
                       COMPUTE R = R * (1 - MIX) + MIX * (CR * T
                                 + LIT * 0.45 * (1 - K) ** 3)
                       COMPUTE G = G * (1 - MIX) + MIX * (CG * T
                                 + LIT * 0.45 * (1 - K) ** 3)
                       COMPUTE B = B * (1 - MIX) + MIX * (CB * T
                                 + LIT * 0.45 * (1 - K) ** 3)
                       COMPUTE T = FUNCTION ABS(D + 0.05)
                       IF T < 0.05
                           COMPUTE R = R + 0.12 * (1 - T / 0.05)
                           COMPUTE G = G + 0.12 * (1 - T / 0.05)
                           COMPUTE B = B + 0.12 * (1 - T / 0.05)
                       END-IF
                   ELSE
                       COMPUTE HALO = LIT * 0.35
                                    * FUNCTION EXP(0 - D * 3.2)
                       COMPUTE R = R + CR * HALO
                       COMPUTE G = G + CG * HALO
                       COMPUTE B = B + CB * HALO
                   END-IF
               END-IF
           END-PERFORM.

       HUE-TO-COLOUR.
           COMPUTE CR = 0.5 + 0.5 * FUNCTION COS(6.2832 * HUE)
           COMPUTE CG = 0.5 + 0.5
                      * FUNCTION COS(6.2832 * (HUE - 0.333))
           COMPUTE CB = 0.5 + 0.5
                      * FUNCTION COS(6.2832 * (HUE - 0.667)).

      * Everything that stands up off the table throws a shadow.
       THROW-SHADOWS.
           MOVE 9 TO DS
           COMPUTE N = WALL-COUNT
           PERFORM VARYING I FROM 1 BY 1 UNTIL I > N
               MOVE WALL-AX(I) TO AX
               MOVE WALL-AY(I) TO AY
               MOVE WALL-EX(I) TO EX
               MOVE WALL-EY(I) TO EY
               MOVE SX TO PX
               MOVE SY TO PY
               PERFORM HOW-FAR
               COMPUTE DS = FUNCTION MIN(DS, D - WALL-R(I))
           END-PERFORM
           COMPUTE N = PART-COUNT
           PERFORM VARYING I FROM 1 BY 1 UNTIL I > N
               COMPUTE D = FUNCTION SQRT((SX - PART-X(I)) ** 2
                         + (SY - PART-Y(I)) ** 2) - PART-R(I)
               COMPUTE DS = FUNCTION MIN(DS, D)
           END-PERFORM
           MOVE SX TO PX
           MOVE SY TO PY
           MOVE LEFT-X TO AX
           MOVE LEFT-Y TO AY
           MOVE LEFT-TIP-X TO EX
           MOVE LEFT-TIP-Y TO EY
           PERFORM HOW-FAR
           COMPUTE DS = FUNCTION MIN(DS, D - 0.45 + 0.23 * T)
           MOVE RIGHT-X TO AX
           MOVE RIGHT-Y TO AY
           MOVE RIGHT-TIP-X TO EX
           MOVE RIGHT-TIP-Y TO EY
           PERFORM HOW-FAR
           COMPUTE DS = FUNCTION MIN(DS, D - 0.45 + 0.23 * T)
           COMPUTE SHADE = 1 - SHADOW-DEPTH
                   * FUNCTION MAX(0, FUNCTION MIN(1, 0.5 - DS / 0.35))
      *    The ball's own shadow goes further as it flies.
           IF BALL-SHOWN > 0
               COMPUTE D = FUNCTION SQRT(
                   (X - BALL-X - 0.16 - BALL-Z * 0.12) ** 2
                 + (Y - BALL-Y + 0.32 + BALL-Z * 0.3) ** 2)
               COMPUTE K = 0.5 + BALL-Z * 0.05
               COMPUTE SHADE = SHADE * (1 - 0.6
                   * FUNCTION MAX(0, FUNCTION MIN(1, 1.1 - D / K))
                   / (1 + BALL-Z * 0.25))
           END-IF.

      * How far PX, PY is from the line AX, AY to EX, EY: D, and
      * where along the line it is closest: T, from 0 to 1.
       HOW-FAR.
           COMPUTE HX = EX - AX
           COMPUTE HY = EY - AY
           COMPUTE T = ((PX - AX) * HX + (PY - AY) * HY)
                     / FUNCTION MAX(0.000001, HX * HX + HY * HY)
           COMPUTE T = FUNCTION MAX(0, FUNCTION MIN(1, T))
           COMPUTE D = FUNCTION SQRT((PX - AX - T * HX) ** 2
                     + (PY - AY - T * HY) ** 2).

      * Rails are chrome, rubbers are white, targets are amber, and
      * the lane guides are clear plastic.
       DRAW-WALLS.
           MOVE X TO PX
           MOVE Y TO PY
           COMPUTE N = WALL-COUNT
           PERFORM VARYING I FROM 1 BY 1 UNTIL I > N
               MOVE WALL-AX(I) TO AX
               MOVE WALL-AY(I) TO AY
               MOVE WALL-EX(I) TO EX
               MOVE WALL-EY(I) TO EY
               PERFORM HOW-FAR
               MOVE WALL-R(I) TO W
               IF D < W + AA
                   COMPUTE MIX = FUNCTION MAX(0,
                                 FUNCTION MIN(1, (W - D) / AA + 0.5))
                   COMPUTE K = FUNCTION SQRT(FUNCTION MAX(0,
                               1 - (D / W) ** 2))
                   COMPUTE LIT = WALL-GLOW(I)
                   EVALUATE WALL-KIND(I)
                       WHEN 0
                           COMPUTE CR = 0.22 + 0.55 * K ** 3
                           COMPUTE CG = 0.24 + 0.57 * K ** 3
                           COMPUTE CB = 0.28 + 0.62 * K ** 3
                       WHEN 1
                           COMPUTE CR = 0.45 + 0.45 * K + LIT * 0.6
                           COMPUTE CG = 0.43 + 0.43 * K + LIT * 0.45
                           COMPUTE CB = 0.40 + 0.38 * K + LIT * 0.2
                       WHEN 2
                           COMPUTE T = 0.35 + 0.9 * WALL-LIT(I) + LIT
                           COMPUTE CR = (0.3 + 0.7 * K) * T
                           COMPUTE CG = (0.15 + 0.45 * K) * T
                           COMPUTE CB = 0.05 * T
                       WHEN 3
                           COMPUTE CR = 0.5 + 0.4 * K
                           COMPUTE CG = 0.52 + 0.4 * K
                           COMPUTE CB = 0.56 + 0.4 * K
                       WHEN OTHER
                           COMPUTE CR = R * 0.5 + 0.08 + 0.3 * K ** 4
                           COMPUTE CG = G * 0.5 + 0.2 + 0.35 * K ** 4
                           COMPUTE CB = B * 0.5 + 0.28 + 0.4 * K ** 4
                   END-EVALUATE
                   COMPUTE R = R * (1 - MIX) + CR * MIX
                   COMPUTE G = G * (1 - MIX) + CG * MIX
                   COMPUTE B = B * (1 - MIX) + CB * MIX
               ELSE
                   IF WALL-GLOW(I) > 0
                       COMPUTE HALO = WALL-GLOW(I) * 0.5
                                    * FUNCTION EXP(0 - (D - W) * 2.5)
                       COMPUTE R = R + HALO
                       COMPUTE G = G + HALO * 0.75
                       COMPUTE B = B + HALO * 0.35
                   END-IF
               END-IF
           END-PERFORM.

      * Posts are a rubber ring round a metal peg. A pop bumper is a
      * skirt, a body and a cap, and it flares when it fires.
       DRAW-PARTS.
           COMPUTE N = PART-COUNT
           PERFORM VARYING I FROM 1 BY 1 UNTIL I > N
               COMPUTE PX = X - PART-X(I)
               COMPUTE PY = Y - PART-Y(I)
               COMPUTE D = FUNCTION SQRT(PX * PX + PY * PY)
               MOVE PART-R(I) TO W
               MOVE PART-GLOW(I) TO LIT
               IF PART-KIND(I) = 1
                   PERFORM DRAW-POP
               ELSE
                   IF D < W + AA
                       COMPUTE MIX = FUNCTION MAX(0,
                                 FUNCTION MIN(1, (W - D) / AA + 0.5))
                       IF D > W - 0.1
                           COMPUTE K = 1 - FUNCTION ABS(D - W + 0.05)
                                     / 0.05
                           COMPUTE CR = 0.55 + 0.35 * K
                           COMPUTE CG = 0.53 + 0.35 * K
                           COMPUTE CB = 0.5 + 0.33 * K
                       ELSE
                           COMPUTE K = 1 - D / W
                           COMPUTE CR = 0.18 + 0.5 * K ** 2
                           COMPUTE CG = 0.19 + 0.5 * K ** 2
                           COMPUTE CB = 0.22 + 0.55 * K ** 2
                       END-IF
                       COMPUTE R = R * (1 - MIX) + CR * MIX
                       COMPUTE G = G * (1 - MIX) + CG * MIX
                       COMPUTE B = B * (1 - MIX) + CB * MIX
                   END-IF
               END-IF
           END-PERFORM.

       DRAW-POP.
           MOVE POP-HUE TO HUE
           PERFORM HUE-TO-COLOUR
           IF D < W + AA
               COMPUTE MIX = FUNCTION MAX(0,
                             FUNCTION MIN(1, (W - D) / AA + 0.5))
               COMPUTE K = D / W
               IF K > 0.9
      *            The skirt: dark plastic with a bright rim.
                   COMPUTE T = 1 - FUNCTION ABS(K - 0.95) / 0.05
                   COMPUTE CR = 0.05 + 0.3 * T ** 2 + LIT * CR
                   COMPUTE CG = 0.06 + 0.3 * T ** 2 + LIT * CG
                   COMPUTE CB = 0.09 + 0.35 * T ** 2 + LIT * CB
               ELSE
                   IF K > 0.72
      *                The body, lit from inside when it fires.
                       COMPUTE T = 0.35 + 0.25 * FUNCTION COS(
                           FUNCTION ATAN(PY / (PX + 0.0001)) * 12)
                       COMPUTE T = T * (1 - LIT) + 1.6 * LIT
                       COMPUTE CR = CR * T
                       COMPUTE CG = CG * T
                       COMPUTE CB = CB * T
                   ELSE
      *                The cap, with the paragraph's name on it.
                       COMPUTE T = 1 - K / 0.72
                       COMPUTE CR = 0.62 + 0.3 * T + LIT * 0.5
                       COMPUTE CG = 0.6 + 0.3 * T + LIT * 0.45
                       COMPUTE CB = 0.55 + 0.3 * T + LIT * 0.3
                       PERFORM LABEL-CAP
                       IF INK > 0
                           COMPUTE CR = 0.08 + 0.1 * LIT
                           COMPUTE CG = 0.12 + 0.1 * LIT
                           COMPUTE CB = 0.22 + 0.1 * LIT
                       END-IF
                   END-IF
               END-IF
               COMPUTE R = R * (1 - MIX) + CR * MIX
               COMPUTE G = G * (1 - MIX) + CG * MIX
               COMPUTE B = B * (1 - MIX) + CB * MIX
           ELSE
               COMPUTE HALO = (0.08 + LIT * 0.9)
                            * FUNCTION EXP(0 - (D - W) * 1.8)
               COMPUTE R = R + CR * HALO
               COMPUTE G = G + CG * HALO
               COMPUTE B = B + CB * HALO
           END-IF.

      * PERFORM over the name: LEFT, RIGHT or TOP.
       LABEL-CAP.
           MOVE 0 TO INK
           IF PY > 0.02 AND PY < 0.3
               COMPUTE SPOT-X = PX / 0.19 + 3.5
               COMPUTE SPOT-Y = (PY - 0.02) / 0.28
               CALL "DRAW-TEXT" USING WORDS-PERFORM SPOT INK
           END-IF
           IF PY < -0.04 AND PY > -0.42
               COMPUTE Q = I - PART-COUNT + 2
               COMPUTE T = 2
               IF Q = 1
                   MOVE 2.5 TO T
               END-IF
               IF Q = 2
                   MOVE 1.5 TO T
               END-IF
               COMPUTE SPOT-X = PX / 0.27 + T
               IF SPOT-X >= 0 AND SPOT-X < 5
                   COMPUTE SPOT-X = SPOT-X + Q * 5
                   COMPUTE SPOT-Y = (PY + 0.42) / 0.38
                   CALL "DRAW-TEXT" USING WORDS-POPS SPOT INK
               END-IF
           END-IF.

      * Amber plastic with a red rubber ring, and a bolt at the pivot.
       DRAW-FLIPPERS.
           MOVE X TO PX
           MOVE Y TO PY
           MOVE FLIPPER-HUE TO HUE
           PERFORM HUE-TO-COLOUR
           MOVE LEFT-X TO AX
           MOVE LEFT-Y TO AY
           MOVE LEFT-TIP-X TO EX
           MOVE LEFT-TIP-Y TO EY
           PERFORM DRAW-ONE-FLIPPER
           MOVE RIGHT-X TO AX
           MOVE RIGHT-Y TO AY
           MOVE RIGHT-TIP-X TO EX
           MOVE RIGHT-TIP-Y TO EY
           PERFORM DRAW-ONE-FLIPPER.

       DRAW-ONE-FLIPPER.
           PERFORM HOW-FAR
           COMPUTE W = 0.45 - 0.23 * T
           IF D < W + AA
               COMPUTE MIX = FUNCTION MAX(0,
                             FUNCTION MIN(1, (W - D) / AA + 0.5))
               COMPUTE K = FUNCTION SQRT(FUNCTION MAX(0,
                           1 - (D / W) ** 2))
               IF D > W - 0.09
                   COMPUTE NX = 0.5 + 0.5 * K
                   COMPUTE NY = 0.7 * NX
                   COMPUTE NZ = 0.12 * NX
               ELSE
                   COMPUTE NX = CR * (0.55 + 0.6 * K)
                   COMPUTE NY = CG * (0.55 + 0.6 * K) * 0.85
                   COMPUTE NZ = CB * (0.55 + 0.6 * K) * 0.6
               END-IF
               COMPUTE D = FUNCTION SQRT((PX - AX) ** 2
                         + (PY - AY) ** 2)
               IF D < 0.16
                   COMPUTE K = 1 - D / 0.16
                   COMPUTE NX = 0.35 + 0.5 * K
                   COMPUTE NY = 0.37 + 0.5 * K
                   COMPUTE NZ = 0.4 + 0.5 * K
               END-IF
               COMPUTE R = R * (1 - MIX) + NX * MIX
               COMPUTE G = G * (1 - MIX) + NY * MIX
               COMPUTE B = B * (1 - MIX) + NZ * MIX
           END-IF.

      * The plunger, down in the shooter lane.
       DRAW-PLUNGER.
           IF X > 18.67 AND X < 19.88 AND Y < PLUNGER-TIP
               COMPUTE D = FUNCTION ABS(X - 19.275)
               IF Y > PLUNGER-TIP - 0.3
                   IF D < 0.45
                       COMPUTE K = 1 - D / 0.45
                       COMPUTE R = 0.12 + 0.3 * K
                       COMPUTE G = 0.05 + 0.1 * K
                       COMPUTE B = 0.04 + 0.06 * K
                   END-IF
               ELSE
                   IF D < 0.13
                       COMPUTE K = 1 - D / 0.13
                       COMPUTE R = 0.3 + 0.6 * K ** 2
                       COMPUTE G = 0.32 + 0.6 * K ** 2
                       COMPUTE B = 0.36 + 0.6 * K ** 2
                   ELSE
                       COMPUTE T = FUNCTION ABS(FUNCTION FRACTION-PART(
                         (Y - PLUNGER-TIP) / (0.16 + 0.12
                         * (PLUNGER-TIP - 1) / 1.3) + 50) - 0.5)
                       IF D < 0.36 AND T < 0.22
                           COMPUTE K = 1 - T / 0.22
                           COMPUTE R = 0.25 + 0.45 * K
                           COMPUTE G = 0.26 + 0.45 * K
                           COMPUTE B = 0.3 + 0.5 * K
                       END-IF
                   END-IF
               END-IF
           END-IF.

      * A steel ball, which shows the lights of the cabinet and the
      * table under it. It gets bigger as it flies up to the glass.
       DRAW-BALL.
           COMPUTE W = 0.53 * (1 + BALL-Z * 0.07)
           COMPUTE PX = X - BALL-X
           COMPUTE PY = Y - BALL-Y
           COMPUTE D = FUNCTION SQRT(PX * PX + PY * PY)
           IF D < W + AA
               COMPUTE MIX = FUNCTION MAX(0,
                             FUNCTION MIN(1, (W - D) / AA + 0.5))
               COMPUTE NX = PX / W
               COMPUTE NY = PY / W
               COMPUTE NZ = FUNCTION SQRT(FUNCTION MAX(0,
                            1 - NX * NX - NY * NY))
      *        Where the eye's ray goes after it bounces off the ball.
               COMPUTE RX = 2 * NZ * NX
               COMPUTE RY = 2 * NZ * NY
               COMPUTE RZ = 2 * NZ * NZ - 1
               COMPUTE K = FUNCTION MAX(0, FUNCTION MIN(1,
                           RZ * 0.8 + 0.45))
               COMPUTE CR = (R * 1.4 + 0.1) * (1 - K)
                          + K * (0.62 + 0.25 * RY)
               COMPUTE CG = (G * 1.4 + 0.1) * (1 - K)
                          + K * (0.64 + 0.25 * RY)
               COMPUTE CB = (B * 1.4 + 0.12) * (1 - K)
                          + K * (0.7 + 0.27 * RY)
      *        Two long lamps over the table, seen in the steel.
               COMPUTE T = FUNCTION ABS(RX + 0.45) + FUNCTION ABS(
                           RY - 0.55) * 0.35
               COMPUTE LIT = FUNCTION MAX(0, 1 - T / 0.12)
               COMPUTE T = FUNCTION ABS(RX - 0.5) + FUNCTION ABS(
                           RY - 0.45) * 0.35
               COMPUTE LIT = LIT + 0.7 * FUNCTION MAX(0, 1 - T / 0.1)
               COMPUTE LIT = LIT * FUNCTION MAX(0, RZ)
               COMPUTE T = 0.55 + 0.45 * NZ
               COMPUTE CR = CR * T + LIT * 1.6
               COMPUTE CG = CG * T + LIT * 1.55
               COMPUTE CB = CB * T + LIT * 1.45
               COMPUTE K = (1 - NZ) ** 3 * 0.35
               COMPUTE R = R * (1 - MIX) + (CR + K) * MIX
               COMPUTE G = G * (1 - MIX) + (CG + K) * MIX
               COMPUTE B = B * (1 - MIX) + (CB + K * 1.1) * MIX
           END-IF.

      * Outside the walls: the wooden cabinet, and the apron at the
      * bottom that hides where the ball goes when it drains.
       DRAW-CABINET.
           COMPUTE D = FUNCTION SQRT((X - 10.125) ** 2
                     + FUNCTION MAX(0, Y - 31.4) ** 2)
           IF X < 0.13 OR X > 20.12 OR D > 10
               COMPUTE K = 0.5 + 0.5 * FUNCTION SIN(X * 9 + FUNCTION
                           SIN(Y * 1.7) * 2.5 + Y * 0.6)
               COMPUTE R = 0.09 + 0.05 * K
               COMPUTE G = 0.05 + 0.03 * K
               COMPUTE B = 0.03 + 0.015 * K
               IF Y > 41.6
                   MOVE 0.01 TO R
                   MOVE 0.01 TO G
                   MOVE 0.012 TO B
               END-IF
           END-IF
           IF Y < 1.6 AND X > 0.13 AND X < 18.55
               IF X < 7.55 OR X > 11.25
                   COMPUTE K = 0.5 + 0.5 * FUNCTION SIN(Y * 3.1)
                   COMPUTE R = 0.1 + 0.05 * K
                   COMPUTE G = 0.11 + 0.05 * K
                   COMPUTE B = 0.14 + 0.06 * K
                   IF Y < 1.05 AND Y > 0.45
                       COMPUTE SPOT-X = (X - 1) / 0.42
                       IF X > 11.25
                           COMPUTE SPOT-X = (X - 12.6) / 0.42 + 14
                           IF SPOT-X < 14
                               MOVE -1 TO SPOT-X
                           END-IF
                       ELSE
                           IF SPOT-X >= 13
                               MOVE -1 TO SPOT-X
                           END-IF
                       END-IF
                       COMPUTE SPOT-Y = (Y - 0.45) / 0.6
                       CALL "DRAW-TEXT" USING WORDS-APRON SPOT INK
                       IF INK > 0
                           COMPUTE R = 0.55
                           COMPUTE G = 0.4
                           COMPUTE B = 0.18
                       END-IF
                   END-IF
               END-IF
           END-IF.
