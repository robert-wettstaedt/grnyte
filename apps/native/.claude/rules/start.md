---
paths:
  - 'src/start/**'
  - 'src/auth/screens/**'
  - 'src/auth/ui/**'
  - 'src/auth/signedOut/**'
  - 'src/logo/**'
  - 'src/app/signed-out/**'
  - 'src/app/_layout.tsx'
  - 'scripts/splash.mjs'
---

# Splash, welcome page, signed-out pages

- Whatever a start shows first ends the splash with `endSplash()`, or the app stays behind it for good: the welcome
  page, `TryAgain` and `SplashExit` over the signed-in app do today. A page whose logo moves stands still until
  `endSplash()` answers.
- A development build shows the splash differently: judge its look in a Release build, or in a debug build with its
  bundle built in.
- One clock in seconds drives the welcome page (`useClock.ts`, held by the route): `timeline.ts` and `rings.ts` are
  pure functions of that time and `place.ts` of the page's layout, each with Node tests. A story shows any moment by
  its clock. Only what answers a finger runs beside it (`rock/`), since it answers also while the clock stands.
- Nothing of the welcome page shows before it has read its own layout, which is final only once both native buttons have
  their height.
- A signed-out screen takes its flows as props, so its stories run without a server; the routes pass the real ones. What
  the flow holds between two pages lives in memory in `src/auth/signedOut/`, never in route parameters.
