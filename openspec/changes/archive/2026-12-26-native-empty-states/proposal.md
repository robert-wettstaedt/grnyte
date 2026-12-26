# One view for "there is nothing to show"

## Why

The native app tells an empty list, a missing entry or a failed read with one grey line at the top of an otherwise blank
page. #1588 asks for a finished look: a symbol, a short title, one sentence that helps, and a button where there is
something to do. This change builds that view once, so that every page can use it.

## What Changes

- A reusable view with a symbol, a title, a sentence and at most one button, in the middle of the room it gets. On iOS it
  is Apple's own `ContentUnavailableView`, on Android the same arrangement from Material's parts.
- A symbol for "this place is gone" on both platforms, where the shared icon list has only a Lucide drawing today.
- Stories for each state that #1588 names.

The issue is done in three pull requests, each a change of its own: this view, the pages of a route's ascents
(`native-empty-ascents`), then the map's place, search and climber filter (`native-empty-map`).

## Non-goals

- Using the view on a page. The two changes above do that, and bring the texts.
- "Video unavailable" and "Preparing" in the photo viewer: they already have a symbol, a title and a sentence in the
  middle, in the viewer's own black and white, inside a view that zooms and drags.
- Messages inside a form, a refused write, names inside running text, and the retry page before the app has opened its
  store.
- An illustration, a card around the view, a second button.
- Any visible change to the web app.

## Capabilities

### New Capabilities

- `interface/content-notices`: what a native page shows in place of content it does not have.

### Modified Capabilities

None.

## Impact

- `apps/native`: `src/ui/notice/` (new), the generated icon files, the layout notes in `AGENTS.md`.
- `packages/shared`: `src/theme/icons.ts`, one entry gets its two platform symbols. The web draws the Lucide name and does
  not change.
- No entity module, route, table, message, remote function or mutator. No URL or `manifest.id` changes, so nothing happens
  to open tabs. No native build.
