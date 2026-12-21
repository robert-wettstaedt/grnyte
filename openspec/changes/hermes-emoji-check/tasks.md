# Tasks

Every new test is seen red once. "Shared tests" means `npx vitest run` in `packages/shared`.

## 1. The emoji check

Seams, agreed with the maintainer:

- `toggleReactionSchema`, the module's public check: every new test goes through it, in
  `packages/shared/src/entities/feed/reaction/schema.test.ts`. It misses how Hermes itself behaves.
- The web's `mutators.server.test.ts` and the queue's emoji tests, unchanged: a reaction still saves.
- An iOS Release build, by hand (2.3): what Hermes refuses, a literal `/.../v` included.

Test first, one slice at a time:

1. An engine without `v`: with a `RegExp` that refuses the flag with Hermes's own error in place, the module is imported
   afresh (`vi.resetModules()`, then a dynamic import) and a tap parses. Red on today's code; `emoji-regex` makes it
   green. The import comes after the stub, so a `v` expression built at load is caught too.
2. Bare `❤` and `©` are refused. Red once only slice 1 is in; the rule of design 2 makes it green.
3. The other cases of 1.3, then 1.4. They pass at once, so each is seen red by the break it names.

To remove, before slice 1 adds anything: the `v` expression with its comment, and the comment above `emoji:` in
`toggleReactionSchema`, which repeats the one on `normalizeEmoji`.

- [x] 1.1 Add `emoji-regex` 11 to the `dependencies` of `packages/shared/package.json` (modify). Verify `npm ls emoji-regex` shows version 11 under `@grnyte/shared`, and that the lock file changes nothing else.
- [x] 1.2 Replace `isEmoji` in `packages/shared/src/entities/feed/reaction/schema.ts` as design 1, 2 and 4 describe, and drop the repeated comment above `emoji:` (modify). Verify with slices 1 and 2.
- [x] 1.3 Extend the emoji tests in `schema.test.ts` (modify): a flag, a keycap, the flag of England and an emoji newer than `emoji-regex` 8 pass; a bare `❤`, `©`, `🇽🇽` and `👩‍👍` fail. Verify each is seen red once: the bare symbols in slice 2, the newer emoji with `emoji-regex` 8, the flag with the package's source compiled with `u`, and the two false pairs with the short pattern design 1 rejects.
  - Apply note (#P2): the flag of England goes red under the `u` break too. The keycap needs its own: take `\uFE0F` out of the lookahead of the design 2 rule.
- [x] 1.4 Add a test that runs every code point, alone and with U+FE0F, through `toggleReactionSchema`, and expects what `\p{RGI_Emoji}` says of the same string once U+FE0F is dropped after a `\p{Emoji_Presentation}` character (modify). A difference is allowed only for a code point the engine's Unicode version has not assigned. Verify it is red without the rule of design 2.
  - Apply note (#P5): about 2.2 million parses take around 3 s in plain Node, and Vitest stops a test at 5 s. Give this one its own timeout.

- [x] 1.5 Bundle `emoji-regex` into the server build with `ssr.noExternal` in `apps/web/vite.config.ts` (modify). Verify the built server code accepts every sequence of `\p{RGI_Emoji}` and holds no version 8.

## 2. Verification sweep

- [x] 2.1 Over the touched paths: `npx prettier --write`, `npx eslint`, the shared tests, the web's `mutators.server.test.ts` and the queue's emoji tests, both typechecks, `npm run lint:unused`, `lint:duplication`, `lint:health`, and a production web build. Verify all clean.
- [x] 2.2 Run the shared mutation tests over `schema.ts`. Verify the survivors in the emoji check are listed under this task.
  - None survived in the emoji check. The ones in the file are in `optimisticReactionId` and `postCommentSchema`, which this change does not touch.
- [x] 2.3 Run the changed module in an iOS Release build of a throwaway copy of the prototype, never committed, whose Metro config points `@grnyte/shared` and its `#` imports at this branch and which imports `emoji-regex` by name. Verify it gives Node's answers, bundled with the build, for the cases of 1.3 and for this set: every sequence of `\p{RGI_Emoji}`, each also doubled, followed by a letter, and with U+FE0F added and removed, plus every `\p{Emoji}` character.
- [x] 2.4 Drive the web app at 375x667 and 1280x800: react to a card from the quick row and from the picker, reload, and clear it. Verify the chip is saved and there are no console errors.

## Discovered

- [x] [blocks-PR] The production server build resolved `emoji-regex` 8 and would have refused 1,680 valid sequences. Fixed in 1.5.
- [x] [later] #1374 Run the same check in an Android Release build on a phone. No differences from Node over 21,021 strings.
- [ ] [later] #1374 Save an emoji reaction from the native app on an iPhone and an Android phone, once it exists.
- [ ] [later] #1374 Drop `userId` from `toggleReactionSchema` and from `toggle.svelte.ts`: nothing reads it any more.
