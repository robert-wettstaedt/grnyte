# Proposal

## Why

From iOS 26 on, a page's content blurs as it scrolls under the buttons at the top. Our forms do not show it: their
fields run visibly behind the round buttons.

## What Changes

- On iOS 26 and later, fields fade out softly under the top buttons, in every form.

The system's own modifier does it, `scrollEdgeEffectStyle('soft', 'top')` from Expo UI, on the SwiftUI form. Checked
before: `'automatic'` changes nothing, and neither does the router's `scrollEdgeEffects`.

No spec changes: `interface/native-look` already asks for the system's bar with content scrolling under it.

## Motion

The one visible change is the blur itself. The system fades it in with the scroll position and needs no animation of ours.

## Non-goals

- Android, whose top bar has a background of its own.
- The settings page and the pages of the map's sheets. The system blurs them by
  itself, with a hard edge on iOS 27. Why it does not for the form was not checked.
- The hard style, with a defined edge below the bar. In landscape it would end where the form does, at 672 points.

## Impact

- `apps/native`: `src/forms/FormBody.tsx`, iOS only. No new dependency.
- No entity module, route or table changes. Nothing here is client-breaking.
