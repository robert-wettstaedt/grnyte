# Tasks

## 1. Build it

- [x] 1.1 `turnsSolid` in `surface.ts`, test first: glass at half height, solid above the measured height and at full height.
- [x] 1.2 The place's sheet takes its height from `onLayout`; ground and cards follow `turnsSolid` in place of the height at rest.
- [x] 1.3 The cards change at once (`useRowGround`), without the grey flash of a fade.
- [x] 1.4 A sheet that comes back at full height starts solid.
- [x] 1.5 `AGENTS.md` and the comment of `SolidGround`: a sheet's page on iOS is told its height while it is pulled.

## 2. Check it

- [x] 2.1 A recording beside Apple's Maps to the user, before the review.
- [x] 2.2 Slow pull and flick, up and down, light and dark, with reduced motion too; search results at full height.
- [x] 2.3 A phone without a home indicator, whose heights differ.
- [x] 2.4 Prettier, eslint, native tests, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
