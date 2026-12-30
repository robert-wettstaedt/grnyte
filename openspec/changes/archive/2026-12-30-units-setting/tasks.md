# Tasks

- [x] 1.1 `words.test.ts`: metric on a phone in the US reads kilometres, imperial on one in Germany reads miles. Verify:
      red on the old `wordsOf` with the phone's region mocked.
- [x] 1.2 `wordsOf` and `PlaceDistance` take `imperial`; `PlacePage` and `RouteScreen` pass it from `useReader()`. Remove
      the read of the phone's region from `words.ts`. Verify: 1.1 is green.
- [x] 1.3 Lint: only `account/reader.ts` may use `isImperialRegion` in the native app. Verify: the old `words.ts` is refused.
- [x] 1.4 On an iPhone and an Android phone: with a place open, change the units and go back. Verify: the line changes
      without a restart, on the place sheet and on the route page.
- [x] 1.5 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 1.6 The review loop ends on a clean round.
