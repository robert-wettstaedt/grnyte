# Tasks

## 1. The way back

- [x] 1.1 A test in `src/start/` that runs the router's own functions over the route files: which pages a cold start on
      a link puts in the stack. See it red.
- [x] 1.2 The anchors: `(tabs)` on the root, `explore` on both tab layouts, `index` on Feed and Profile.
- [x] 1.3 `index` goes back to the tabs under it, without a transition.
- [x] 1.4 The rule in `apps/native/AGENTS.md`: which navigators name an anchor.
- [x] 1.5 A link without a page does nothing in the running app: `index` would come up over a form with unsaved input,
      and stay there when the person keeps editing.

## 2. Check it

- [x] 2.1 Prettier, eslint, vitest, the typecheck, `lint:unused`, `lint:duplication`, `lint:health`, and a bundle for
      both systems.
- [x] 2.2 On an Android phone, from a closed app: a photo, a form, the settings, a map sheet and an unknown address by link,
      each with back. A normal start with back on Explore. A start signed out, then sign-in. A recording of the start.
      A link to the app's root over a form with unsaved input: the form stays.
- [x] 2.3 The same on an iPhone simulator, with the back button in view, and a place by link as before. The start signed
      out and the sign-in were checked on Android only: both systems run the same code there.
- [x] 2.4 No new warning in the console, signed in. Signed out the router says once that it skips the
      anchor `(tabs)`, which is right there and hidden on the screen.

## Discovered

- [later] #1583 A link into a tab not opened yet, while the app runs, still has no way back: there the router uses no anchors.
