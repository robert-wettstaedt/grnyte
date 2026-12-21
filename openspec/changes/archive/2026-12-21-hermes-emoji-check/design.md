# Design

## Context

`toggleReactionSchema` first runs `normalizeEmoji`, which drops the variation selector U+FE0F after an emoji that
needs none, then `isEmoji`. The server parses every tap with it, and so does the device queue in `apply`. A throw in
either means the reaction is not saved.

Measured on 2026-12-21 in an iOS Release build of `prototypes/mobile-shell/` (React Native 0.88.2, Hermes
260318099.0.5) on a simulator, running the shared module itself:

| Check                                     | Result                                             |
| ----------------------------------------- | -------------------------------------------------- |
| The module loads, `normalizeEmoji`        | works, right on all 21,029 test strings            |
| `\p{RGI_Emoji}` with `v` (today)          | throws "Invalid flags" for every input             |
| `\p{RGI_Emoji}` with `u`                  | throws "Invalid property name"                     |
| `emoji-regex` 11 plus the rule below      | same answer as today's check on all 21,029 strings |
| An invented property and an invented flag | throw, so the probe can fail                       |

The strings were every sequence of `\p{RGI_Emoji}`, each also doubled, followed by a letter, and with U+FE0F added and
removed, plus every `\p{Emoji}` character. Node's answers were bundled with the build.

An Android Release build on a phone, with the same Hermes version, gave the same answers as Node on all 21,021 strings.

## Goals / Non-Goals

**Goals:**

- One check that gives the same answer in browsers, Node and Hermes.
- No emoji accepted today is refused.

**Non-Goals:**

- A wider or narrower idea of what a reaction may be.

## Decisions

### 1. `emoji-regex` finds the emoji

The package is one ordinary regular expression that spells out every emoji sequence, so the engine needs neither the
`v` flag nor its own list. `isEmoji` anchors its source: `^(?:...)$`.

Alternatives:

- **Generate the expression from `\p{RGI_Emoji}` with `regexpu-core`.** Exact, but about 8 KB compressed instead of
  2 KB, with a generated file and its script to keep.
- **A short pattern built from `\p{Emoji}` parts.** No dependency, but it accepts pairs that are no emoji, such as
  `🇽🇽` or `👩‍👍`.
- **Load a polyfill for `v` in the native app only.** The three could then disagree about an emoji.

### 2. One rule refuses bare text symbols

`emoji-regex` also matches characters that show as text unless U+FE0F or a skin tone follows, such as `❤` and `©`.
Today's check refuses them. A second expression finds such a character without either:

`(?!\p{Emoji_Presentation})\p{Emoji}(?![\uFE0F\p{Emoji_Modifier}])`

It uses the engine's own `\p{...}` tables, which Hermes has for single characters. An emoji newer than those tables
is not `\p{Emoji}` there, so the rule never refuses it.

`isEmoji` alone would now accept 31 emoji with a U+FE0F they do not need, such as `⌚` followed by it. That never shows:
`normalizeEmoji` drops the selector first, so the check is compared with today's through the schema, not on its own.

### 3. The dependency belongs to `@grnyte/shared`

The root `node_modules` already holds `emoji-regex` 8 for build tools, so npm puts version 11 under
`packages/shared/node_modules`. A consumer that resolves the import from the wrong folder gets version 8, which lacks
newer emoji: the prototype did exactly that in the first run. The tests check an emoji that version 8 does not know.

The web's server build did it too. Vite leaves the import external there, and the adapter then resolves it from
`apps/web`. `ssr.noExternal` makes Vite bundle it from `packages/shared` instead. The tests cannot see this, because
they do not run the built server.

### 4. The expressions are built at load

Today's expression is built inside the call, because an engine without `v` would otherwise fail to start. Neither new
expression has that problem, so both are module constants.

## Risks / Trade-offs

- [The package lags behind a new Unicode version] → the check refuses the newest emoji until the package is updated,
  as an old engine does today.
- [An old tab refuses one of the nine new emoji while the server accepts it] → the picker does not offer them.
- [Android behaves differently] → an Android Release build on a phone gave the same answers as Node.
