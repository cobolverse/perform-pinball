       IDENTIFICATION DIVISION.
       PROGRAM-ID. DRIVER.
      * Plays a game of hits through TABLE, as the machine would, and
      * prints what TABLE says after each one. compare.mjs runs the
      * same hits through cobgl's TABLE and wants the same lines.
      * GO-TO-LANE isn't here: in GnuCOBOL a GO TO out of a PERFORMed
      * paragraph falls through the rest of the program, and on the
      * table it flies the ball instead.
       DATA DIVISION.
       WORKING-STORAGE SECTION.
       01 HIT-ON               PIC X(16).
       01 HIT.
          05 HIT-SPEED         COMP-1.
          05 NORMAL-X          COMP-1.
          05 NORMAL-Y          COMP-1.
          05 BALL-TIME         COMP-1.
       01 ANSWER.
          05 KICK              COMP-1.
          05 SHAKE             COMP-1.
       01 JUMP-TO              PIC X(16).
       01 DMD-TEXT             PIC X(20).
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
       01 PLAYS.
          05 FILLER PIC X(24) VALUE "NEW-GAME        0000000".
          05 FILLER PIC X(24) VALUE "LAUNCH          0000001".
          05 FILLER PIC X(24) VALUE "POP-LEFT        0040002".
          05 FILLER PIC X(24) VALUE "POP-RIGHT       0085003".
          05 FILLER PIC X(24) VALUE "POP-TOP         0120004".
          05 FILLER PIC X(24) VALUE "SLING-LEFT      0030005".
          05 FILLER PIC X(24) VALUE "SLING-RIGHT     0055006".
          05 FILLER PIC X(24) VALUE "ROLLOVER-A      0020007".
          05 FILLER PIC X(24) VALUE "FLIPPER         0000008".
          05 FILLER PIC X(24) VALUE "ROLLOVER-A      0020009".
          05 FILLER PIC X(24) VALUE "ROLLOVER-C      0020010".
          05 FILLER PIC X(24) VALUE "POP-TOP         0060011".
          05 FILLER PIC X(24) VALUE "TARGET-PIC      0070012".
          05 FILLER PIC X(24) VALUE "TARGET-VALUE    0150013".
          05 FILLER PIC X(24) VALUE "TARGET-USAGE    0045014".
          05 FILLER PIC X(24) VALUE "POP-LEFT        0200015".
          05 FILLER PIC X(24) VALUE "DRAIN           0100016".
          05 FILLER PIC X(24) VALUE "NUDGE           0000017".
          05 FILLER PIC X(24) VALUE "NUDGE           0000018".
          05 FILLER PIC X(24) VALUE "NUDGE           0000019".
          05 FILLER PIC X(24) VALUE "NUDGE           0000020".
          05 FILLER PIC X(24) VALUE "POP-RIGHT       0050021".
          05 FILLER PIC X(24) VALUE "DRAIN           0100022".
          05 FILLER PIC X(24) VALUE "DRAIN           0100003".
          05 FILLER PIC X(24) VALUE "ROLLOVER-B      0020004".
          05 FILLER PIC X(24) VALUE "DRAIN           0100030".
          05 FILLER PIC X(24) VALUE "FLIPPER         0000031".
       01 PLAY-LIST REDEFINES PLAYS.
          05 PLAY              OCCURS 27.
             10 PLAY-NAME      PIC X(16).
             10 PLAY-SPEED     PIC 9(4).
             10 PLAY-TIME      PIC 9(3).
             10 FILLER         PIC X.
       01 I                    PIC 99.
       01 SHOWN-KICK           PIC -9(6).
       01 SHOWN-SCORE          PIC 9(9).
       PROCEDURE DIVISION.
       MAIN-LINE.
           INITIALIZE MACHINE
           MOVE 1 TO GAME-OVER
           PERFORM VARYING I FROM 1 BY 1 UNTIL I > 27
               MOVE PLAY-NAME(I) TO HIT-ON
               MOVE PLAY-SPEED(I) TO HIT-SPEED
               MOVE 0 TO NORMAL-X
               MOVE 1 TO NORMAL-Y
               MOVE PLAY-TIME(I) TO BALL-TIME
               CALL "TABLE" USING HIT-ON HIT ANSWER JUMP-TO DMD-TEXT
                                  MACHINE SETTINGS
               COMPUTE SHOWN-KICK ROUNDED = KICK * 100
               MOVE SCORE TO SHOWN-SCORE
               DISPLAY FUNCTION TRIM(HIT-ON) " " SHOWN-SCORE " "
                   SHOWN-KICK " " BALL-NO " " MULTIPLIER " "
                   LIT-A LIT-B LIT-C " " LIT-PIC LIT-VALUE LIT-USAGE
                   " " JACKPOT-LIT " " WARNINGS TILTED SAVED GAME-OVER
                   " [" FUNCTION TRIM(DMD-TEXT) "]"
           END-PERFORM
           STOP RUN.
