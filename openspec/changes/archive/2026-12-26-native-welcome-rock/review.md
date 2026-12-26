# Review

Status: clean (2026-12-26)

## Rounds

- Round 1: `eeaf1ff37e001d6cd195ecd379628c0c8aed2667`. Reader and grounding ran. Not clean.
- Round 2: `9b6705114ae385491289d7d6ab7f01ebc7289ed0`. A new reader and the same grounding reviewer. Clean: every fixed row confirmed, two apply notes and four nits.

## Paraphrases

### Round 1

**What this proposes.** The logo on the native welcome page becomes touchable. A drag pulls it with growing resistance and takes the rings' summit along. Letting go sends it back on a spring that overshoots once and keeps the finger's speed. A tap ("knock") lights the five faces in turn, sends one bright wave outward, pushes the rings on by one ring distance and gives one light haptic tick. With reduced motion the logo still follows the finger and returns without overshoot, and a tap gives only light and tick. The work is a new `rock/` folder (`pull.ts`, `knocks.ts`, `useRock.ts`), changes to `rings.ts`, `timeline.ts`, `Logo.tsx`, `Backdrop.tsx`, `WelcomeScreen.tsx` and `haptics.ts`, and one line in `apps/native/AGENTS.md`.

**How the existing system works, per this plan.** The welcome page is a scroll view over a full-window Skia backdrop whose single shader draws contour rings around the logo. Everything that moves by itself (landing, light on the faces, wave, ring growth) is a pure function of one clock in seconds. That clock runs only while the page is in front and motion is not reduced, and reduced motion sets it to `SETTLED`. The rings' summit, the wave's front and the strength of its bright lines are already shader uniforms, so a touch can feed them without new drawing. The logo is its own canvas of six shapes inside a view that the landing moves.

### Round 2

**What this proposes.** The logo (the "rock") on the native welcome page becomes touchable. A drag pulls it against growing resistance with the rings' summit following, and on release it springs back with the finger's (shortened) speed, passing its place once; caught in flight it continues from where it is. A tap (a "knock") lights the five faces in turn, ticks once, and, after the landing and without reduced motion, sends one wave that pushes the rings out by one ring distance, with at most three such waves at a time. With reduced motion the pull and the light stay, the return does not overshoot, and there is no wave. The rest of the page, its accessibility tree included, stays as it is.

**How the existing system works, per this plan.** The page is a scrollable `WelcomeScreen` with a six-shape Skia `Logo` and a `Backdrop` that draws contour rings in one shader. Everything that moves by itself is a pure function of one clock (`useClock`, `timeline.ts`): landing, light on the faces, the revealing wave from `WAVE` on, and the slow growth of the rings. The clock runs only while the page is in front and motion is not reduced; it lives above the page, which the language keys, and goes to `SETTLED` under reduced motion. The summit, the wave's front and its bright-line strength are already shader uniforms, computed by `ringUniforms`.

## Claims

Round 1, contradicted: a `zIndex` keeps the logo under the buttons (P1), `withSpring` carries the release speed (P3), the
photo viewer combines tap and pan simultaneously (P4), the innermost ring is wider than the logo (P5). Every other claim
about the page, the clock, the uniforms, the haptics, the gesture handler's limits and cancel flag, the interruption of
`withDelay`, `ReduceMotion.Never`, `float4` uniforms and the scroll view on both platforms holds as read. All numbers
hold except "1 to 1 at first" (P9).

## Findings

| #   | Raised by         | Where                              | Severity   | Claim                                                                                                 | Status     | Reason                                                                              |
| --- | ----------------- | ---------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------- |
| P1  | reader, grounding | design, decision 1                 | blocker    | A `zIndex` on the logo puts it over the buttons                                                       | fixed      | `isolation: 'isolate'` around the group, both views named, scenario and check added |
| P2  | reader            | delta spec                         | major      | A touch breaks "The entrance is one chain" and "At rest only the rings move"                          | fixed      | Both are MODIFIED now                                                               |
| P3  | grounding         | design, decision 3                 | blocker    | `withSpring` drops a start speed that points outward                                                  | fixed      | The return is a function of time, tested in Node; scenario and check added          |
| P4  | grounding         | design, decision 1                 | blocker    | The photo viewer lets tap and pan compete                                                             | fixed      | Reference corrected, with the reason to differ                                      |
| P5  | grounding         | design, risks                      | blocker    | The innermost ring is often under the logo                                                            | fixed      | Reason replaced; the check stays                                                    |
| P6  | reader, grounding | design, decision 1                 | apply-note | A still touch never activates the pan, and its translation lacks the first move                       | fixed      | `onBegin` with the absolute place, release in `onFinalize`; checked in 5.1          |
| P7  | reader, grounding | design, decision 4                 | apply-note | A language change drops the knocks                                                                    | fixed      | Accepted and said                                                                   |
| P8  | reader, grounding | tasks 4.3                          | apply-note | The stories have no way to set the rock                                                               | fixed      | Stories of `Backdrop`                                                               |
| P9  | reader, grounding | design, scores                     | nit        | The rock follows at 0.75, not 1 to 1                                                                  | fixed      | Text corrected; the curve is the chosen sketch's                                    |
| P10 | reader, grounding | tasks 4.5                          | apply-note | The page's entry in the native `AGENTS.md` becomes false too                                          | fixed      | Task widened                                                                        |
| P11 | reader            | design, decision 2                 | apply-note | The inverse has a pole at 360                                                                         | fixed      | Limited to 340, with a test                                                         |
| P12 | grounding         | tasks 2.1, 3.1                     | apply-note | Callers change later than what they call                                                              | fixed      | Rest values until then                                                              |
| P13 | grounding         | tasks 4.1                          | apply-note | No verification step                                                                                  | fixed      | Added                                                                               |
| P14 | reader            | delta spec                         | nit        | Unconditional sentences against reduced motion and the landing; the summit with reduced motion unsaid | fixed      | Exceptions are in the sentences                                                     |
| P15 | reader            | delta spec, "Nothing moves unseen" | nit        | The return moves the summit                                                                           | fixed      | Summit named                                                                        |
| P16 | reader, grounding | delta spec                         | nit        | The shrink is in no requirement                                                                       | fixed      | Added                                                                               |
| P17 | grounding         | delta spec                         | nit        | The tap's limits are exclusive                                                                        | fixed      | "More than 8 dp", "longer than 0.4 seconds"                                         |
| P18 | grounding         | design                             | nit        | "A third at most" and "within a second" are slightly off                                              | fixed      | Both corrected                                                                      |
| P19 | grounding         | proposal                           | nit        | No Non-goals heading                                                                                  | fixed      | Renamed                                                                             |
| P20 | reader, grounding | design, decision 1                 | apply-note | A second finger makes the rock jump                                                                   | apply-note | Under task 4.2                                                                      |
| P21 | grounding         | design, decisions 1 and 3          | apply-note | `onFinalize` has no velocity                                                                          | apply-note | Under task 4.2                                                                      |
| P22 | reader            | design, decision 4                 | nit        | A language change also loses what was left of a push                                                  | fixed      | Sentence corrected                                                                  |
| P23 | reader            | delta spec                         | nit        | Two sentences lacked the exception for reduced motion                                                 | fixed      | Added                                                                               |
| P24 | reader            | tasks 1.1, 1.2                     | nit        | An export comes after its use                                                                         | fixed      | Moved                                                                               |
| P25 | grounding         | design, "What moves"               | nit        | A unit is missing, and a throw passes the place by more than a tenth                                  | fixed      | Unit added; the tenth is for a release without speed                                |
