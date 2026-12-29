# Plan review

Status: clean, 2026-12-29

Round 1: `ed4435e7c`. Round 2: `3311cdbcf`: #P1 to #P8 confirmed, stopped on convergence (#P9).

## Paraphrase, round 1

**What this proposes.** On Android, `Icon` stops drawing a Material Symbol as a JavaScript SVG (three native views). It draws one React Native `Image` from the vector file already compiled into the build, tinted by the system. A small function, `compiled(uri)` in `symbol.ts`, looks at the resolved address. A plain resource name means `Image`. Anything else (Metro, or a file that came with an over-the-air update) keeps today's SVG path. `generate.ts` also writes files for the six Material names without an SF Symbol. iOS, the Lucide icons and all callers stay as they are, and looks must not change. A temporary release build measures both ways and compares pixels.

**How the existing system works.** A shared list maps each name to Lucide, and optionally to an SF Symbol and a Material Symbol. `symbolOf` picks one per platform. `Icon` draws Material Symbols from path strings in `generated.ts`. Native controls get the compiled vector file through `nativeIcon`, from `drawables.ts`. `generate.ts` writes both files and today leaves out drawables for names without an SF Symbol. React Native's `Image` can draw a vector only when it is compiled into the build, and the resolved address shows whether it is.

## Claims

Checked at `ed4435e7c`: all hold except #P1 and #P2, the library claims included. Not checked: devices, timings, PNG files.

## Findings

| #    | raised by         | file                    | severity   | claim                                                                                                       | status     | reason                                                                          |
| ---- | ----------------- | ----------------------- | ---------- | ----------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------- |
| #P1  | reader, grounding | `design.md`             | blocker    | In an update, unchanged content under a new name gets a resource name the build lacks: the icon stays empty | fixed      | Table corrected, limit accepted under Risks, spec narrowed, rule in `AGENTS.md` |
| #P2  | reader, grounding | `design.md`, `tasks.md` | major      | The benchmark is not on #1763 and not described                                                             | fixed      | Described, and its place on #1792 named                                         |
| #P3  | reader            | `design.md`, `tasks.md` | major      | The empty frame on a change is checked last, with no way out                                                | fixed      | Checked first; `defaultSource` is the way out                                   |
| #P4  | reader            | `design.md`             | major      | No check of the over-the-air scenario                                                                       | fixed      | Said as unseen under Risks; the branch is seen with Metro                       |
| #P5  | reader            | `design.md`             | apply-note | The Metro address depends on an import of Expo UI                                                           | fixed      | Said below the table                                                            |
| #P6  | reader            | `tasks.md`              | apply-note | The header in `drawables.ts` names native controls only                                                     | fixed      | In 1.5                                                                          |
| #P7  | grounding         | `tasks.md`              | apply-note | `react-native-svg` cuts fractional sizes                                                                    | apply-note | Under 2.3                                                                       |
| #P8  | grounding         | `tasks.md`              | apply-note | 1.3 to 1.5 name no check                                                                                    | fixed      | Added                                                                           |
| #P9  | reader            | `tasks.md`              | major      | The proposal lets an icon come some frames after its row, 2.1 does not                                      | apply-note | Only a change must have no empty frame; under 2.1                               |
| #P10 | reader, grounding | `spec.md`               | apply-note | The first sentence covers the accepted rename                                                               | fixed      | "under the same name"                                                           |
| #P11 | grounding         | `design.md`             | apply-note | The benchmark's second time does not wait for images                                                        | apply-note | Under 2.2                                                                       |
