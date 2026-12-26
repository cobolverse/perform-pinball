       IDENTIFICATION DIVISION.
       PROGRAM-ID. SPARKS.
      * A vertex program, CALLed once for every spark: 36 for each of
      * the last twelve hits. It says where the spark has flown to by
      * now, and SPARK draws it.
       DATA DIVISION.
       WORKING-STORAGE SECTION.
       01 SPARK-SPEED          COMP-1 VALUE 1.
          88 SPARK-SPEED-RANGE VALUE 0 THRU 3.
       01 SPARK-LIFE           COMP-1 VALUE 1.
          88 SPARK-LIFE-RANGE  VALUE 0.2 THRU 4.
       LOCAL-STORAGE SECTION.
       01 HIT-NO               PIC S9(9) COMP-5.
       01 ONE                  PIC S9(9) COMP-5.
       01 D1                   COMP-1.
       01 D2                   COMP-1.
       01 D3                   COMP-1.
       01 AGE                  COMP-1.
       01 LIFE                 COMP-1.
       01 FAR                  COMP-1.
       01 X                    COMP-1.
       01 Y                    COMP-1.
       LINKAGE SECTION.
       01 FRAME.
          05 SCREEN-W          COMP-1.
          05 SCREEN-H          COMP-1.
          05 CLOCK             COMP-1.
       01 VIEW.
          05 VIEW-LEFT         COMP-1.
          05 VIEW-BOTTOM       COMP-1.
          05 VIEW-SCALE        COMP-1.
       01 HITS.
          05 SPOT-OF-HIT       OCCURS 12.
             10 HIT-X          COMP-1.
             10 HIT-Y          COMP-1.
             10 HIT-AGE        COMP-1.
             10 HIT-POWER      COMP-1.
       01 VERTEX.
          05 VERTEX-NO         PIC S9(9) COMP-5.
       01 PLACE.
          05 PLACE-X           COMP-1.
          05 PLACE-Y           COMP-1.
       01 POINT-SIZE           COMP-1.
       01 GLINT.
          05 GLINT-HEAT        COMP-1.
          05 GLINT-FADE        COMP-1.
       PROCEDURE DIVISION USING FRAME VIEW HITS VERTEX PLACE
                                POINT-SIZE GLINT.
       THROW-A-SPARK.
           COMPUTE HIT-NO = FUNCTION INTEGER(VERTEX-NO / 36) + 1
           COMPUTE ONE = FUNCTION MOD(VERTEX-NO, 36)
           COMPUTE D1 = FUNCTION FRACTION-PART(FUNCTION ABS(
                   FUNCTION SIN(ONE * 12.9898 + HIT-NO * 4.1)
                   * 4375.85))
           COMPUTE D2 = FUNCTION FRACTION-PART(FUNCTION ABS(
                   FUNCTION SIN(ONE * 78.233 + HIT-NO * 1.7)
                   * 4375.85))
           COMPUTE D3 = FUNCTION FRACTION-PART(FUNCTION ABS(
                   FUNCTION SIN(ONE * 37.719 + HIT-NO * 9.2)
                   * 4375.85))
           MOVE HIT-AGE(HIT-NO) TO AGE
           COMPUTE LIFE = (0.18 + 0.42 * D3) * SPARK-LIFE
           COMPUTE GLINT-FADE = 1 - AGE / LIFE
           IF GLINT-FADE <= 0 OR HIT-POWER(HIT-NO) <= 0
               MOVE 0 TO POINT-SIZE
               MOVE -2 TO PLACE-X
               MOVE -2 TO PLACE-Y
           ELSE
      *        Out fast, slowed by the air, and pulled down the table.
               COMPUTE FAR = (6 + 40 * D2) * HIT-POWER(HIT-NO)
                           * SPARK-SPEED
                           * (1 - FUNCTION EXP(0 - 5 * AGE)) / 5
               COMPUTE X = HIT-X(HIT-NO) + FAR
                         * FUNCTION COS(D1 * 6.2832)
               COMPUTE Y = HIT-Y(HIT-NO) + FAR
                         * FUNCTION SIN(D1 * 6.2832) - 9 * AGE * AGE
               COMPUTE PLACE-X = (X - VIEW-LEFT) / VIEW-SCALE
                               / SCREEN-W * 2 - 1
               COMPUTE PLACE-Y = (Y - VIEW-BOTTOM) / VIEW-SCALE
                               / SCREEN-H * 2 - 1
               COMPUTE POINT-SIZE = (0.1 + 0.3 * GLINT-FADE)
                                  / VIEW-SCALE + 1
               COMPUTE GLINT-HEAT = D2
           END-IF
           GOBACK.
