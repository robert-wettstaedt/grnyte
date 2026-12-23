# Tasks

## 1. The lint rule, test first

- [x] 1.1 `scripts/eslint/oneComponentPerModule.test.ts`: what counts and what does not, seen red
- [x] 1.2 `scripts/eslint/oneComponentPerModule.js`, on for `**/*.tsx` in `eslint.config.js`; it reports the four
      components on `develop`

## 2. The app follows it

- [x] 2.1 `apps/native/src/stories.test.ts` accepts a part that only its own folder imports, seen red both ways
- [x] 2.2 `src/start/` with `SignedIn`, `ProfileCheck` and `TryAgain` with its story
- [x] 2.3 `(tabs)/_layout.android.tsx` without `TabIcon`

## 3. Rules

- [x] 3.1 The root and native `AGENTS.md`, and the code reviewer's brief in the review skill

## 4. Verify

- [x] 4.1 prettier, eslint, the root and native vitest projects, typecheck, `lint:unused`, `lint:duplication`,
      `lint:health`
- [x] 4.2 The app bundles for iOS and Android
