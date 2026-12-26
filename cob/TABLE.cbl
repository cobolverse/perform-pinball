       IDENTIFICATION DIVISION.
       PROGRAM-ID. TABLE.
      * The table. Every bumper, rubber, lane and target on it is a
      * paragraph of this program, and when the ball hits one, the
      * machine CALLs TABLE and MAIN-LINE PERFORMs that paragraph.
      * What a paragraph COMPUTEs into KICK is how hard that thing
      * fires the ball back, in inches a second.
      * Change one while you play. It is live on the next hit.
       DATA DIVISION.
       WORKING-STORAGE SECTION.
      * The machine's settings. Each VALUE with a THRU is a slider.
       01 TILT-DEGREES         COMP-1 VALUE 6.5.
          88 TILT-RANGE        VALUE 3 THRU 12.
       01 FLIPPER-POWER        COMP-1 VALUE 1.
          88 FLIPPER-RANGE     VALUE 0.5 THRU 1.6.
       01 PLUNGER-POWER        COMP-1 VALUE 1.
          88 PLUNGER-RANGE     VALUE 0.3 THRU 1.5.
       01 RAIL-BOUNCE          COMP-1 VALUE 1.
          88 RAIL-RANGE        VALUE 0.2 THRU 2.
       01 POP-KICK             COMP-1 VALUE 22.
          88 POP-KICK-RANGE    VALUE 0 THRU 90.
       01 SLING-KICK           COMP-1 VALUE 30.
          88 SLING-KICK-RANGE  VALUE 0 THRU 90.
       01 BALL-SAVE-SECONDS    COMP-1 VALUE 8.
          88 BALL-SAVE-RANGE   VALUE 0 THRU 30.
       01 BALLS-PER-GAME       PIC S9(4) COMP-5 VALUE 3.
          88 BALLS-RANGE       VALUE 1 THRU 9.
      * Scratch.
       01 POINTS               PIC S9(9) COMP-5 VALUE 0.
       01 SPARE                PIC S9(4) COMP-5 VALUE 0.
       LINKAGE SECTION.
      * Which paragraph the ball hit, and how.
       01 HIT-ON               PIC X(16).
       01 HIT.
          05 HIT-SPEED         COMP-1.
          05 NORMAL-X          COMP-1.
          05 NORMAL-Y          COMP-1.
          05 BALL-TIME         COMP-1.
      * What the table does about it.
       01 ANSWER.
          05 KICK              COMP-1.
          05 SHAKE             COMP-1.
       01 JUMP-TO              PIC X(16).
       01 DMD-TEXT             PIC X(20).
      * The machine keeps the score. TABLE only writes on it.
       01 MACHINE.
          05 SCORE             PIC S9(9) COMP-5.
          05 BALL-NO           PIC S9(4) COMP-5.
          05 MULTIPLIER        PIC S9(4) COMP-5.
          05 LIT-A             PIC S9(4) COMP-5.
          05 LIT-B             PIC S9(4) COMP-5.
          05 LIT-C             PIC S9(4) COMP-5.
          05 LIT-PIC           PIC S9(4) COMP-5.
          05 LIT-VALUE         PIC S9(4) COMP-5.
          05 LIT-USAGE         PIC S9(4) COMP-5.
          05 JACKPOT-LIT       PIC S9(4) COMP-5.
          05 WARNINGS          PIC S9(4) COMP-5.
          05 TILTED            PIC S9(4) COMP-5.
          05 SAVED             PIC S9(4) COMP-5.
          05 GAME-OVER         PIC S9(4) COMP-5.
       01 SETTINGS.
          05 TABLE-TILT        COMP-1.
          05 FLIPPER-STRENGTH  COMP-1.
          05 PLUNGER-STRENGTH  COMP-1.
          05 BOUNCE            COMP-1.
       PROCEDURE DIVISION USING HIT-ON HIT ANSWER JUMP-TO DMD-TEXT
                                MACHINE SETTINGS.
       MAIN-LINE.
           PERFORM SET-UP
           MOVE 0 TO KICK
           MOVE 0 TO SHAKE
           MOVE SPACES TO JUMP-TO
           MOVE SPACES TO DMD-TEXT
           EVALUATE HIT-ON
               WHEN "POP-LEFT"      PERFORM POP-LEFT
               WHEN "POP-RIGHT"     PERFORM POP-RIGHT
               WHEN "POP-TOP"       PERFORM POP-TOP
               WHEN "SLING-LEFT"    PERFORM SLING-LEFT
               WHEN "SLING-RIGHT"   PERFORM SLING-RIGHT
               WHEN "ROLLOVER-A"    PERFORM ROLLOVER-A
               WHEN "ROLLOVER-B"    PERFORM ROLLOVER-B
               WHEN "ROLLOVER-C"    PERFORM ROLLOVER-C
               WHEN "TARGET-PIC"    PERFORM TARGET-PIC
               WHEN "TARGET-VALUE"  PERFORM TARGET-VALUE
               WHEN "TARGET-USAGE"  PERFORM TARGET-USAGE
               WHEN "GO-TO-LANE"    PERFORM GO-TO-LANE
               WHEN "FLIPPER"       PERFORM LANE-CHANGE
               WHEN "LAUNCH"        PERFORM LAUNCH
               WHEN "DRAIN"         PERFORM DRAIN
               WHEN "NUDGE"         PERFORM NUDGE
               WHEN "NEW-GAME"      PERFORM NEW-GAME
               WHEN OTHER           CONTINUE
           END-EVALUATE
           GOBACK.

       SET-UP.
           MOVE TILT-DEGREES TO TABLE-TILT
           MOVE FLIPPER-POWER TO FLIPPER-STRENGTH
           MOVE PLUNGER-POWER TO PLUNGER-STRENGTH
           MOVE RAIL-BOUNCE TO BOUNCE.

      * The pop bumpers. A pop fires its ring at the ball as it
      * touches, a little harder for a ball that comes in fast.
       POP-LEFT.
           COMPUTE KICK = POP-KICK + HIT-SPEED * 0.2
           MOVE 100 TO POINTS
           PERFORM ADD-POINTS.

       POP-RIGHT.
           COMPUTE KICK = POP-KICK + HIT-SPEED * 0.2
           MOVE 100 TO POINTS
           PERFORM ADD-POINTS.

       POP-TOP.
           COMPUTE KICK = POP-KICK + HIT-SPEED * 0.2
           MOVE 300 TO POINTS
           PERFORM ADD-POINTS.

      * The slingshots, over the flippers.
       SLING-LEFT.
           COMPUTE KICK = SLING-KICK
           MOVE 10 TO POINTS
           PERFORM ADD-POINTS.

       SLING-RIGHT.
           COMPUTE KICK = SLING-KICK
           MOVE 10 TO POINTS
           PERFORM ADD-POINTS.

      * The three lanes at the top. Light all three and the
      * multiplier goes up. The flippers move the lights along.
       ROLLOVER-A.
           MOVE 1 TO LIT-A
           MOVE 500 TO POINTS
           PERFORM ADD-POINTS
           PERFORM CHECK-LANES.

       ROLLOVER-B.
           MOVE 1 TO LIT-B
           MOVE 500 TO POINTS
           PERFORM ADD-POINTS
           PERFORM CHECK-LANES.

       ROLLOVER-C.
           MOVE 1 TO LIT-C
           MOVE 500 TO POINTS
           PERFORM ADD-POINTS
           PERFORM CHECK-LANES.

       CHECK-LANES.
           IF LIT-A = 1 AND LIT-B = 1 AND LIT-C = 1
               IF MULTIPLIER < 5
                   ADD 1 TO MULTIPLIER
               END-IF
               MOVE 0 TO LIT-A LIT-B LIT-C
               MOVE "MULTIPLIER UP" TO DMD-TEXT
               MOVE 1 TO SHAKE
           END-IF.

       LANE-CHANGE.
           MOVE LIT-C TO SPARE
           MOVE LIT-B TO LIT-C
           MOVE LIT-A TO LIT-B
           MOVE SPARE TO LIT-A.

      * Three targets on the right. Hit all three and the program
      * compiles, which lights the GO TO lane for a jackpot.
       TARGET-PIC.
           MOVE 1 TO LIT-PIC
           PERFORM TARGET-HIT.

       TARGET-VALUE.
           MOVE 1 TO LIT-VALUE
           PERFORM TARGET-HIT.

       TARGET-USAGE.
           MOVE 1 TO LIT-USAGE
           PERFORM TARGET-HIT.

       TARGET-HIT.
           COMPUTE KICK = HIT-SPEED * 0.1
           MOVE 750 TO POINTS
           PERFORM ADD-POINTS
           IF LIT-PIC = 1 AND LIT-VALUE = 1 AND LIT-USAGE = 1
               MOVE 0 TO LIT-PIC LIT-VALUE LIT-USAGE
               MOVE 1 TO JACKPOT-LIT
               MOVE 10000 TO POINTS
               PERFORM ADD-POINTS
               MOVE "COMPILED. 0 ERRORS" TO DMD-TEXT
               MOVE 1 TO SHAKE
           END-IF.

      * The lane up the left side. GO TO sends control, and the
      * ball with it, to another paragraph. Name a different one.
       GO-TO-LANE.
           MOVE 1000 TO POINTS
           IF JACKPOT-LIT = 1
               MOVE 50000 TO POINTS
               MOVE 0 TO JACKPOT-LIT
               MOVE "JACKPOT" TO DMD-TEXT
               MOVE 2 TO SHAKE
           END-IF
           PERFORM ADD-POINTS
           GO TO POP-TOP.

       ADD-POINTS.
           IF TILTED = 0
               COMPUTE SCORE = SCORE + POINTS * MULTIPLIER
           END-IF.

       LAUNCH.
           MOVE "GOOD LUCK" TO DMD-TEXT.

       NUDGE.
           ADD 1 TO WARNINGS
           IF WARNINGS = 3
               MOVE "DANGER" TO DMD-TEXT
           END-IF
           IF WARNINGS > 3
               MOVE 1 TO TILTED
               MOVE "TILT" TO DMD-TEXT
               MOVE 3 TO SHAKE
           END-IF.

      * The ball is gone. Soon after a serve, the table gives it back.
       DRAIN.
           MOVE 0 TO SAVED
           IF BALL-TIME < BALL-SAVE-SECONDS AND TILTED = 0
               MOVE 1 TO SAVED
               MOVE "BALL SAVED" TO DMD-TEXT
           ELSE
               ADD 1 TO BALL-NO
               MOVE 1 TO MULTIPLIER
               MOVE 0 TO TILTED WARNINGS
               IF BALL-NO > BALLS-PER-GAME
                   MOVE 1 TO GAME-OVER
                   MOVE "GAME OVER" TO DMD-TEXT
               END-IF
           END-IF.

       NEW-GAME.
           MOVE 0 TO SCORE GAME-OVER TILTED WARNINGS SAVED
           MOVE 0 TO LIT-A LIT-B LIT-C JACKPOT-LIT
           MOVE 0 TO LIT-PIC LIT-VALUE LIT-USAGE
           MOVE 1 TO BALL-NO MULTIPLIER
           MOVE "PERFORM PINBALL" TO DMD-TEXT.
