# Tasks

Paths are under `apps/native/src/forms/`, if not said otherwise. Nothing can be removed first: every branch of `FormButton` and `FormBar` has a caller or is iOS's.
No test comes first either: there is no component test runner, and no logic outside the components changes. The story and the phone are the check.

## 1. Build it

- [x] 1.1 `actions/FormButton`: takes an `icon` that Android draws in the label's place. Stories for it, idle and busy.
- [x] 1.2 `actions/FormBar.android.tsx`: hands the checkmark over for an action that `saves`. `actions/bar.ts`: the comment on `saves` names both platforms.
      Texts: no new key.

## 2. Check it on an Android phone

- [x] 2.1 The first look: the ascent form in German, light and dark, shown to the maintainer.
- [x] 2.2 `FormScreen.tsx`: `titleBelow` measured with the longest German title at 360 dp wide and in large text. `apps/native/AGENTS.md` follows.
      The longest takes 172 of 216 dp, so 145 and 180 stay.
- [x] 2.3 `apps/native/src/blocks/form/location/page.ts`: the location picker hides the system's back arrow from the start, so its title is not cut.
- [x] 2.4 Every form's title in German at 360 dp wide, saving and refused, and TalkBack. The motion recorded, also with reduced motion.

## 3. Sweep

- [x] 3.1 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
