       IDENTIFICATION DIVISION.
       PROGRAM-ID. SPARK.
      * One spark, white hot in the middle and orange at the edge,
      * cooling as it goes. It is added to the light already there.
       DATA DIVISION.
       LOCAL-STORAGE SECTION.
       01 D                    COMP-1.
       01 K                    COMP-1.
       LINKAGE SECTION.
       01 GLINT.
          05 GLINT-HEAT        COMP-1.
          05 GLINT-FADE        COMP-1.
       01 POINT-AT.
          05 POINT-X           COMP-1.
          05 POINT-Y           COMP-1.
       01 COLOR-OUT.
          05 OUT-R             COMP-1.
          05 OUT-G             COMP-1.
          05 OUT-B             COMP-1.
       PROCEDURE DIVISION USING GLINT POINT-AT COLOR-OUT.
       GLOW.
           COMPUTE D = FUNCTION SQRT((POINT-X - 0.5) ** 2
                     + (POINT-Y - 0.5) ** 2) * 2
           COMPUTE K = FUNCTION MAX(0, 1 - D) ** 1.6 * GLINT-FADE * 1.3
           COMPUTE OUT-R = K * 1.6
           COMPUTE OUT-G = K * (0.55 + 0.8 * GLINT-FADE * GLINT-HEAT)
           COMPUTE OUT-B = K * (0.15 + 0.6 * GLINT-FADE ** 3)
           GOBACK.
