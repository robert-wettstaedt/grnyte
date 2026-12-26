# Plan review

Status: clean (2026-12-26)

## Rounds

Changed while it was applied, and reviewed with the code: the splash ends once the profile is known, or after a second
without a takeover (design decision 4). The foldable fix (D1) was reviewed with the code too. P15's reason below speaks of the plan before that.

### Round 1, snapshot 4e4a3d72639b6baa71e9d71e2b151183cf16a4d3

Reader and grounding ran. Not clean: 9 majors, 8 apply notes, no blocker.

**What this proposes** (reader): The native app gets a still splash: the 132 dp logo centred on the page background, light and dark. It is held until the first real page can show. Signed out: the welcome logo's landing starts exactly at the splash logo, scaled where the page's logo is smaller. Its overshoot is limited by the room up to the safe area. Signed in: a takeover of at most half a second lies over the already mounted app. Light crosses the faces, then the logo grows and fades. It is skipped with reduced motion. New code: `splash.ts` (hold, is-up, release), `opening.ts` (numbers), `Takeover.tsx`, a script and an image, plus the `expo-splash-screen` dependency.

**How the existing system works, per this plan** (reader): There is no splash today. The root layout renders nothing until `guard()` has read the session store, then shows the retry page, the signed-out stack or the app. The welcome page stays invisible until its layout is read, then calls `onLayoutKnown`, which starts the route's clock. `landFrom` starts the logo in the window's middle, or higher where the buttons or the safe area are near. The splash package removes a storyboard view on iOS. On Android it cancels every draw until `hide()`, then fades the system splash.

**Claims** (grounding, 27 checked): 23 hold. One holds only for the first launch in a process (Android cancels every draw until `hide()`), see P3. Not checkable in the code: the 192 dp circle, and the canvas drawing in the views' frame, which was measured since and does not hold (it comes one to three frames later). Not checked: the tablet-turn ring jump. All sums hold.

### Round 2, snapshot 072e39dce9ce2359f6c44db9648b7525757e7515

Reader (fresh) and grounding ran. Not clean: 5 majors, 1 reopened, 3 apply notes, no blocker. P1 to P4 and P6 to P13 are confirmed.

**What this proposes** (reader): The app gets the same still splash on both platforms: a 132 dp logo on the page background, through `expo-splash-screen`. JS holds it until the first page has its layout. On the welcome page, the existing landing then starts from the splash logo's exact place and size. On a signed-in start into the tabs, a half-second overlay lights the rock's faces once, then grows and fades into the app already mounted below. With reduced motion, a link above the tabs, the retry page or the profile step, the splash just goes.

**How the existing system works, per this plan** (reader): There is no splash today. The root layout renders nothing until `guard()` has read the session, then shows the retry page, the signed-out stack or the app. The welcome page hides itself until it knows its layout, then tells its route, which starts the entrance clock. `landFrom` picks the logo's start: the window's middle, or higher where the buttons or the overshoot leave less room. `Logo` and `light()` draw the faces as a function of time.

**Claims** (grounding): every changed claim holds, but the rule for the tabs misses the place sheet (P5).

### Round 3, snapshot 342b9b700f37bd5376a016f04ff7b66fc6434997

Reader (fresh) and grounding ran. Not clean: one finding above an apply note, raised by both (P22), and a broken line in `x-paths` (P23). P5 and P14 to P21 are confirmed otherwise.

**What this proposes** (reader): The native app gets a still splash on iOS and Android: the logo at 132 dp in the window's middle on the page background, light and dark, through `expo-splash-screen`. It is held until the first page (welcome, retry, app or profile step) can show whole. That page stands still beneath it until the splash is gone. The welcome page's landing then starts from exactly the splash's logo, in position and size, in every window. A signed-in start on `/` without reduced motion gets a takeover of half a second: light crosses the faces, then the logo grows and fades into the app.

**How the existing system works, per this plan** (reader): There is no splash today. The root layout renders nothing until `guard()` has read the session, then shows the retry page, the signed-out stack or the app. The welcome page renders nothing until its layout is known, then calls `onLayoutKnown`, and the route starts the clock. `landFrom` decides how far below its place the logo starts, less far where the buttons or the safe area are near. `light(t)` lights the faces between 0.44 and 1.62. A start without a link stands first on `/`, an empty page over the tabs, and links to sign-in pages are sent to `/`.

**Claims** (grounding): all changed claims hold but one: a start by a notification stands on `/` as well (P22).

### Check of the round 3 fixes, snapshot 4fcdd7dfb6b90b05339f760900b78e5e448dd181

Grounding only, on those edits: clean. P22 to P24 are confirmed.

## Findings

| #   | raised by         | where                                                        | severity   | claim                                                                                           | status | reason                                                                        |
| --- | ----------------- | ------------------------------------------------------------ | ---------- | ----------------------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------- |
| P1  | reader, grounding | tasks.md:11-17, :31                                          | major      | The package is installed after the tasks that import it                                         | fixed  | Task 1.1 installs it                                                          |
| P2  | reader, grounding | design.md:96, tasks.md:14                                    | major      | The story can never play, since nothing holds the splash there                                  | fixed  | `SplashExit` decides, `Takeover` plays (decision 4)                           |
| P3  | reader, grounding | design.md:21, native-app-start/spec.md:25, :39               | major      | A second Android start in a living process is not held                                          | fixed  | The spec names a new process. The case is a non-goal, and 4.5 checks it       |
| P4  | reader            | design.md:21-22, :59, :97-101, :115-118                      | major      | On Android the clocks start before the splash is gone                                           | fixed  | `endSplash()` answers when it is gone, and the clocks begin then (decision 2) |
| P5  | reader            | design.md:95, native-app-start/spec.md:39                    | major      | A start by a link into a modal hides the takeover behind it on iOS                              | fixed  | Reopened in round 2 for the place sheet. Now no start by a link plays it      |
| P6  | reader, grounding | tasks.md:53                                                  | major      | "After an update's restart" cannot be run                                                       | fixed  | Dropped                                                                       |
| P7  | grounding         | native-welcome-page/spec.md:22                               | major      | Contradicts "The page fits every window" of the main spec                                       | fixed  | That requirement joins the delta and excepts the moving logo                  |
| P8  | reader            | design.md:82-83, tasks.md:24                                 | apply-note | The overshoot's limit turns negative for a logo resting below the middle                        | fixed  | Only a way from below is held, and 2.1 tests the other                        |
| P9  | reader            | design.md:120-131                                            | apply-note | The guidelines are not linked                                                                   | fixed  | Both pages are linked                                                         |
| P10 | reader            | design.md:105                                                | apply-note | The opening's own curve is an exception to the app's spring                                     | fixed  | Decision 4 says why, and 3.4 names it                                         |
| P11 | reader            | design.md:140, tasks.md:39-46                                | apply-note | A signed-in start in an Android release build needs an HTTPS server                             | fixed  | 4.2 uses a debug build with its bundle built in                               |
| P12 | grounding         | native-app-start/spec.md:30, tasks.md:43-44                  | apply-note | With reduced motion the logo does not start at the splash's                                     | fixed  | Said only where the entrance plays                                            |
| P13 | grounding         | design.md                                                    | apply-note | No statement on synced or server reads                                                          | fixed  | Added to the context                                                          |
| P14 | reader            | design.md:70, tasks.md:13-15                                 | major      | A second `endSplash()` in the wait answers at once, so the clock starts under the splash        | fixed  | Every call gets the first one's answer, and 1.3 tests it                      |
| P15 | reader            | design.md:88, :112-119, native-app-start/spec.md:39          | major      | The takeover also plays into the profile step, which the spec forbids                           | fixed  | The spec allows it: the profile is not known yet when the splash goes         |
| P16 | reader            | tasks.md:16                                                  | major      | `SplashExit` fails `src/stories.test.ts`, which is outside `x-paths`                            | fixed  | Added to 1.4 and to `x-paths`                                                 |
| P17 | reader            | design.md:79                                                 | major      | Times that may only get shorter leave no way out                                                | fixed  | The spec's fifth of a second is the limit, and the fade gives way             |
| P18 | reader            | design.md:158, tasks.md:46-59                                | major      | No check starts into the retry page or the profile step                                         | fixed  | 4.5 does                                                                      |
| P19 | reader, grounding | design.md:118                                                | apply-note | A plain start stands on `/`, not on the tabs                                                    | fixed  | Decision 4 names `/`                                                          |
| P20 | grounding         | native-app-start/spec.md, reduced motion                     | apply-note | "In one step" contradicts the fade on Android                                                   | fixed  | The scenario says "directly"                                                  |
| P21 | grounding         | tasks.md 3.4, design.md risks                                | apply-note | The rule "release build only" is broken by 4.2                                                  | fixed  | Both name the debug build with its bundle built in                            |
| P22 | grounding, reader | design.md:120-121, native-app-start/spec.md:39, tasks.md 4.5 | blocker    | A tapped notification starts on `/` like the icon, so the rule cannot keep the takeover from it | fixed  | The rule speaks of links to a page only, as both propose                      |
| P23 | grounding, reader | .openspec.yaml:13                                            | major      | Two entries of `x-paths` share a line, so neither folder matches                                | fixed  | The line break is back                                                        |
| P24 | grounding         | design.md, decision 4                                        | apply-note | A bare link and a link to a sign-in page also stand on `/`                                      | fixed  | The spec says "a link to a page"                                              |
