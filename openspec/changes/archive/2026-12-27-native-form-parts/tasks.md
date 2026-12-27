# Tasks

Paths are under `apps/native/src/`.

- [x] 1.1 Create `forms/row/useFormRow.ts` from `ascents/form/device/useAscentRoute.ts`, and modify `AscentSteps`.
- [x] 1.2 Create `forms/row/FormNotice.tsx` and `forms/row/FormWaiting.tsx`, delete `RouteNotFound`, and modify `AscentScreen` and
      `stories.test.ts`.
- [x] 1.3 Create `forms/fields/page/TextStep.tsx` from `AscentNotes` and `useOpenStep.ts` from `AscentForm`, which use them, and
      modify `stories.test.ts`.
- [x] 1.4 Modify `apps/native/AGENTS.md`: the pieces in its lines on forms.
- [x] 1.5 Verify in the app on both systems: the ascent form by link, found and unknown, its "not found" page the same before and
      after; Done keeps the notes, every other way out asks; Log pressed together with the notes' row does not close them.
- [x] 1.6 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`, and
      `expo export` for both systems.
