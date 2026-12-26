       IDENTIFICATION DIVISION.
       PROGRAM-ID. GLASS.
      * The last pass: the glass over the table. It reads the picture
      * PLAYFIELD drew, lets the bright parts bleed into the dark,
      * shakes it when something big happens, and draws the dot
      * matrix display at the top of the cabinet.
       DATA DIVISION.
       WORKING-STORAGE SECTION.
       01 BLOOM                COMP-1 VALUE 0.55.
          88 BLOOM-RANGE       VALUE 0 THRU 2.
       01 BLOOM-REACH          COMP-1 VALUE 1.
          88 BLOOM-REACH-RANGE VALUE 0.2 THRU 3.
       01 DMD-HUE              COMP-1 VALUE 0.08.
          88 DMD-HUE-RANGE     VALUE 0 THRU 1.
       01 GLARE                COMP-1 VALUE 0.05.
          88 GLARE-RANGE       VALUE 0 THRU 0.3.
       LOCAL-STORAGE SECTION.
       01 X                    COMP-1.
       01 Y                    COMP-1.
       01 R                    COMP-1.
       01 G                    COMP-1.
       01 B                    COMP-1.
       01 AR                   COMP-1.
       01 AG                   COMP-1.
       01 AB                   COMP-1.
       01 A                    COMP-1.
       01 S                    COMP-1.
       01 K                    COMP-1.
       01 T                    COMP-1.
       01 D                    COMP-1.
       01 CX                   COMP-1.
       01 CY                   COMP-1.
       01 LX                   COMP-1.
       01 LY                   COMP-1.
       01 I                    PIC S9(9) COMP-5.
       01 J                    PIC S9(9) COMP-5.
       01 ROW-NO               PIC S9(9) COMP-5.
       01 COL-NO               PIC S9(9) COMP-5.
       01 CHAR-NO              PIC S9(9) COMP-5.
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
       01 JOLT.
          05 SHAKE-X           COMP-1.
          05 SHAKE-Y           COMP-1.
          05 FLASH             COMP-1.
       01 DMD.
          05 DMD-TOP           PIC X(20).
          05 DMD-BOTTOM        PIC X(20).
       01 PLATE.
          05 PLATE-ROW         OCCURS 4096.
             10 PLATE-COL      OCCURS 4096.
                15 PLATE-R     COMP-1.
                15 PLATE-G     COMP-1.
                15 PLATE-B     COMP-1.
       01 PIXEL.
          05 PIXEL-X           COMP-1.
          05 PIXEL-Y           COMP-1.
       01 COLOR-OUT.
          05 OUT-R             COMP-1.
          05 OUT-G             COMP-1.
          05 OUT-B             COMP-1.
       PROCEDURE DIVISION USING FRAME VIEW JOLT DMD PLATE PIXEL
                                COLOR-OUT.
       MAIN-LINE.
           COMPUTE X = VIEW-LEFT + PIXEL-X * VIEW-SCALE
           COMPUTE Y = VIEW-BOTTOM + PIXEL-Y * VIEW-SCALE
           IF Y > 41.75
               PERFORM DRAW-DMD
           ELSE
               PERFORM LOOK-THROUGH
           END-IF
           COMPUTE CX = PIXEL-X / SCREEN-W - 0.5
           COMPUTE CY = PIXEL-Y / SCREEN-H - 0.5
           COMPUTE K = 1 - 0.55 * (CX * CX * 2.2 + CY * CY * 1.1)
           COMPUTE OUT-R = R * K + FLASH * 0.25
           COMPUTE OUT-G = G * K + FLASH * 0.22
           COMPUTE OUT-B = B * K + FLASH * 0.18
           GOBACK.

      * The table under the glass, shaken, with its bright parts
      * bleeding: twelve looks around the pixel, at two distances.
       LOOK-THROUGH.
           COMPUTE COL-NO = PIXEL-X + SHAKE-X + 0.5
           COMPUTE ROW-NO = PIXEL-Y + SHAKE-Y + 0.5
           PERFORM READ-PLATE
           MOVE PLATE-R(ROW-NO, COL-NO) TO R
           MOVE PLATE-G(ROW-NO, COL-NO) TO G
           MOVE PLATE-B(ROW-NO, COL-NO) TO B
           MOVE 0 TO AR
           MOVE 0 TO AG
           MOVE 0 TO AB
           PERFORM VARYING I FROM 1 BY 1 UNTIL I > 2
               COMPUTE S = SCREEN-H * 0.006 * BLOOM-REACH * I * I
               PERFORM VARYING J FROM 0 BY 1 UNTIL J > 5
                   COMPUTE A = J * 1.0472 + I * 0.5236
                   COMPUTE COL-NO = PIXEL-X + SHAKE-X + 0.5
                                  + S * FUNCTION COS(A)
                   COMPUTE ROW-NO = PIXEL-Y + SHAKE-Y + 0.5
                                  + S * FUNCTION SIN(A)
                   PERFORM READ-PLATE
                   COMPUTE K = 0.7 / I
                   COMPUTE AR = AR + K * FUNCTION MAX(0,
                                PLATE-R(ROW-NO, COL-NO) - 0.45)
                   COMPUTE AG = AG + K * FUNCTION MAX(0,
                                PLATE-G(ROW-NO, COL-NO) - 0.45)
                   COMPUTE AB = AB + K * FUNCTION MAX(0,
                                PLATE-B(ROW-NO, COL-NO) - 0.45)
               END-PERFORM
           END-PERFORM
           COMPUTE R = R + AR * BLOOM / 6
           COMPUTE G = G + AG * BLOOM / 6
           COMPUTE B = B + AB * BLOOM / 6
      *    A soft reflection of the room, across the glass.
           COMPUTE T = FUNCTION MAX(0, 1 - FUNCTION ABS(
                       X * 0.55 - Y * 0.32 + 4) / 2.5)
           COMPUTE R = R + GLARE * T * T
           COMPUTE G = G + GLARE * T * T
           COMPUTE B = B + GLARE * T * T * 1.15.

       READ-PLATE.
           COMPUTE COL-NO = FUNCTION MAX(1, FUNCTION MIN(SCREEN-W,
                            COL-NO))
           COMPUTE ROW-NO = FUNCTION MAX(1, FUNCTION MIN(SCREEN-H,
                            ROW-NO)).

      * Two lines of twenty letters, eight dots by eight each.
       DRAW-DMD.
           MOVE 0.012 TO R
           MOVE 0.011 TO G
           MOVE 0.014 TO B
           COMPUTE LX = (X - 1.25) / 0.885
           IF LX >= 0 AND LX < 20 AND Y > 42.3 AND Y < 46.25
               IF Y > 44.35
                   COMPUTE LY = (Y - 44.35) / 0.885
                   MOVE 1 TO I
               ELSE
                   COMPUTE LY = (Y - 42.4) / 0.885
                   MOVE 2 TO I
               END-IF
               IF LY > 0 AND LY < 1
      *            The middle of the dot this pixel belongs to.
                   COMPUTE SPOT-X = (FUNCTION INTEGER(LX * 8) + 0.5) / 8
                   COMPUTE SPOT-Y = (FUNCTION INTEGER(LY * 8) + 0.5) / 8
                   COMPUTE D = FUNCTION SQRT(
                       (LX * 8 - FUNCTION INTEGER(LX * 8) - 0.5) ** 2
                     + (LY * 8 - FUNCTION INTEGER(LY * 8) - 0.5) ** 2)
                   IF I = 1
                       CALL "DRAW-TEXT" USING DMD-TOP SPOT INK
                   ELSE
                       CALL "DRAW-TEXT" USING DMD-BOTTOM SPOT INK
                   END-IF
                   COMPUTE K = FUNCTION MAX(0, 1 - D / 0.44)
                   COMPUTE K = FUNCTION MIN(1, K * 2.4)
                   COMPUTE K = K + INK * 0.35 * FUNCTION EXP(0 - D * 4)
                   COMPUTE T = 0.07 + 1.5 * INK
                   COMPUTE R = R + K * T * (0.5 + 0.5 * FUNCTION COS(
                               6.2832 * DMD-HUE))
                   COMPUTE G = G + K * T * (0.5 + 0.5 * FUNCTION COS(
                               6.2832 * (DMD-HUE - 0.333)))
                   COMPUTE B = B + K * T * (0.5 + 0.5 * FUNCTION COS(
                               6.2832 * (DMD-HUE - 0.667)))
               END-IF
           END-IF.
