# Tasks

## 1. The warning, test first

- [x] 1.1 `apps/native/src/ui/kind/LinkCard.test.ts`: 21 rows warn once, 20 do not, and a release build never does. Seen red
- [x] 1.2 `LinkCard.tsx` warns in development above 20 rows

## 2. The lint rule, test first

- [x] 2.1 `scripts/eslint/noOldLists.test.ts` runs the repo's own `eslint.config.js`: a new use fails, a type import and
      the six named files pass, and the shared entries still hold in those files. Seen red
- [x] 2.2 `eslint.config.js`: the entries in both native blocks, and a block for the six files without them

## 3. The guide

- [x] 3.1 `apps/native/AGENTS.md` names both checks

## 4. Verify

- [x] 4.1 prettier, eslint over `apps/native`, the root and native vitest projects, typecheck, `lint:unused`,
      `lint:duplication`, `lint:health`
