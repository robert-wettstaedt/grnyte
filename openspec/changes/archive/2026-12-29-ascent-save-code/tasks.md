# Tasks

Each test runs on a device database (`deviceDatabase`), as those of the route's form, and is seen red first. No code is
removed first: the web's `ascentEditWas` stays, because `wasOf` is shared already.

- [x] 1.1 Create `form/device/editedAscent.ts`. Verify by test: found by number and by uuid, nothing read as `null`, `null`
      for one that is not there, `undefined` while the server's copy is on its way but not offline or with an edit queued.
- [x] 1.2 Create `form/device/saveAscent.ts`. Verify by test: a change shows at once and only it is named as replaced, a
      value can be taken away, a stored rating of 0 and the conditions survive an edit of the notes, nothing changed queues
      nothing, an ascent not uploaded yet goes by its uuid, one that is gone is refused with `ascents_notFound`.
- [x] 1.3 Create `deleteAscent.ts`. Verify by test: the row goes at once, the delete names the ascent by its uuid,
      uploaded or not, a create, edit and delete made offline send nothing, a second delete queues nothing.
- [x] 1.4 Name both in the `src/ascents/` entry of `apps/native/AGENTS.md`.
- [x] 1.5 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`. There
      is no screen to drive.
