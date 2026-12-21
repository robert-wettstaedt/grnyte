# Plan review

Status: clean (2026-12-21)

## Rounds

- Round 1: snapshot `71e40d6dd57ca47efe996553e0d6a7128df8b468`, on base `8a20762d1`. Reader, grounding, security. 3 blockers, 1 major, 11 apply-notes; all hold. After the round the branch moved to `develop` (`12a00f2a9`), where the same work had merged; the map, colour and CSS files are identical there.
- Round 2: snapshot `d11c4bd008f87ea913f80f533f4caf2b15109758`, on base `12a00f2a9`. New reader; grounding and security resumed. Clean: 0 blockers, 0 majors, 7 apply-notes; every `fixed` row confirmed.
- After round 2: the apply-notes, the subtraction pass (`decodeApproach`, its cache and two unreachable `try` blocks go) and the test-first pass were folded in. No reviewer has read those edits.

## Paraphrases

### Round 1 (reader)

**What this proposes.** Move the web map's rules into `@grnyte/shared` so the native app can reuse them: the approach-path polyline codec, one tile-address builder for template and WMS layers, the camera ownership rules, the credit sanitising walk, and the grade/ascent colours as plain values. The web app switches to the shared modules at once: `TileWMS` is replaced by `ImageTile`, the Svelte camera module becomes a thin reactive wrapper, and `parseCredit` keeps only the `DOMParser` step. Stored path text and the look stay the same; an OpenLayers comparison test and a CSS comparison test prove it. Zoom tiers and the donut are left to #1364.

**How the existing system works, per this plan.** The web map runs on OpenLayers. Paths are encoded by projecting to EPSG:3857 metres and letting OpenLayers project back and round, which affects the last digit. Template layers use `ImageTile` with a filled bbox placeholder that is percent-encoded afterwards; WMS layers use `TileWMS`. The camera module holds plain rules plus three `$state` values, of which only the owner is read reactively. Credits are parsed with `DOMParser`; grade colours are hex in TypeScript and duplicated in CSS, while the dark ungraded and ascent-status colours exist only in CSS as oklch.

### Round 2 (reader)

**What this proposes.** The change moves five sets of map rules out of the SvelteKit app into `@grnyte/shared`, so the native map can use them: the approach-path codec, the region-layer address builder, the camera-ownership state machine, the credit walk, and the grade and status colours. The web app switches to the shared versions at once. It draws WMS layers with `ImageTile` instead of `TileWMS`, wraps the plain camera so that only its owner is reactive, and keeps its own `DOMParser` call. Stored paths keep the same bytes. A web test compares the new code with OpenLayers, and another compares the shared colours with `grnyte.css`. Users should see no difference, so there are no spec deltas; the zoom tiers and the donut are left to #1364.

**How the existing system works, per this plan.** Paths are encoded by projecting degrees to EPSG:3857, and OpenLayers' `Polyline` format projects them back before rounding. Template layers draw through `ImageTile` with `bboxTileUrl`, where `fillBbox` fills the box and then percent-encodes; WMS layers draw through `TileWMS`, which builds its own query. `createCamera` keeps the owner, whether anything was framed and a count of running moves in `$state`, reads them through `untrack`, and `Map.svelte` reads only the owner-derived values. `parseCredit` uses the browser's `DOMParser`. The colours exist as hex in `color.ts` and again in the CSS, where some exist only as `oklch`.

## Claims

Round 1, grounding. 29 claims checked; the 26 that hold cover the OpenLayers defaults and parameter order, the never-throwing decoder, who reads the camera's state, the redefinable getters, the importers and the colour tokens.

| Claim                                    | Status       | Evidence                                                          |
| ---------------------------------------- | ------------ | ----------------------------------------------------------------- |
| The shared typecheck rejects DOM globals | contradicted | `vitest` pulls in `@types/jsdom`, which references `lib.dom` (P1) |
| Only the commas differ from `TileWMS`    | contradicted | `TileGrid.js:476-485` adds in another order (P2)                  |
| OpenLayers clamps latitude to the square | contradicted | `epsg3857.js:37,100` clamps to `MAX_SAFE_Y` (P3)                  |

## Findings

| #   | raised by           | file:line                                  | severity   | claim                                                                             | status     | reason/evidence                                                                      |
| --- | ------------------- | ------------------------------------------ | ---------- | --------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------ |
| P1  | reader, grounding   | design.md:8, 68; tasks.md:28               | blocker    | DOM types already reach the shared typecheck, so the `document` check cannot fail | fixed      | design 1: sources typecheck without tests; task 1.2; tsconfig in x-paths             |
| P2  | reader, grounding   | proposal.md:56; design.md:150; tasks.md:16 | blocker    | `BBOX` numbers differ from `TileWMS` in their last digits, not only the commas    | fixed      | Context, design 7 and proposal say so; 2.1 compares numbers and includes tile 5/4/24 |
| P3  | grounding           | design.md:73                               | blocker    | OpenLayers clamps `y` at `MAX_SAFE_Y`, not at the square                          | fixed      | design 2; 1.3 and 1.4 test latitudes above 85.06                                     |
| P4  | reader, grounding   | design.md:139                              | major      | The status colour key `project` is not an ascent type; it is `attempt`            | fixed      | design 6, task 6.1                                                                   |
| P5  | security            | design.md:123; tasks.md:28                 | apply-note | The credit walk has no depth limit of its own                                     | apply-note | under 4.1                                                                            |
| P6  | security            | design.md:123; tasks.md:50                 | apply-note | What a parser must do is not written down                                         | apply-note | under 4.1 and the follow-up for #1288                                                |
| P7  | security            | design.md:94; tasks.md:18                  | apply-note | WMS must load through `loadWithoutCors`                                           | apply-note | under 2.3                                                                            |
| P8  | reader, grounding   | tasks.md:22                                | apply-note | `toSorted` is not in the library's `lib`                                          | apply-note | under 3.1                                                                            |
| P9  | reader              | design.md:63                               | apply-note | A subfolder counts as a module, so `map/` would hold eight                        | fixed      | design 1: the coordinate code sits in `geo/`                                         |
| P10 | reader              | tasks.md:39                                | apply-note | More passages of `add-native-app` go stale                                        | apply-note | under 6.1                                                                            |
| P11 | reader              | design.md:73                               | apply-note | `pinFrame.ts` has Mercator helpers the plan does not name                         | fixed      | design 2 says why they stay                                                          |
| P12 | reader              | tasks.md:35                                | apply-note | The CSS test has no path                                                          | fixed      | task 5.2                                                                             |
| P13 | grounding           | tasks.md:43                                | apply-note | `collect` becomes a new `lint:health` finding                                     | apply-note | under 4.1                                                                            |
| P14 | grounding           | tasks.md:11                                | apply-note | `Coords` lives in the web app                                                     | apply-note | under 1.5                                                                            |
| P15 | grounding           | tasks.md:17                                | apply-note | `layers.svelte.test.ts` ends up empty                                             | apply-note | under 2.2                                                                            |
| P16 | grounding           | tasks.md:52                                | apply-note | `generate` needs an `https` public origin                                         | apply-note | under 7.1                                                                            |
| P17 | grounding, reader   | tasks.md:38                                | apply-note | The shared AGENTS.md names a typecheck that would skip the tests                  | fixed      | task 4.3                                                                             |
| P18 | grounding           | design.md:84                               | apply-note | No task or follow-up drops #1364's private projection                             | fixed      | Workflow follow-up                                                                   |
| P19 | grounding           | proposal.md:62                             | apply-note | The proposal contradicts the agreed merge order                                   | fixed      | proposal, Impact                                                                     |
| P20 | grounding, security | tasks.md:34                                | apply-note | `proseText` recurses too, so the cap must cover both                              | apply-note | under 4.1                                                                            |
| P21 | security            | tasks.md:35                                | apply-note | The parser contract leaves out nested links                                       | apply-note | under 4.1                                                                            |
| P22 | grounding           | tasks.md:9                                 | apply-note | A test tsconfig that extends the first inherits its `exclude`                     | apply-note | under 1.2                                                                            |
