# Native refusal notice

## Why

A write queued on the phone can be refused after its form has closed. The app shows that in a temporary white card
(`apps/native/src/temp/refusals/`) that prints the server's message as sent, which is a message key in JSON, and
offers only Dismiss. The words of a refused comment or ascent are lost with it.

## What changes

- A notice on the app's own overlay (#1270) replaces the card. One notice per first refusal (the root), over every
  screen and sheet, until dismissed. It names the change, gives the reason in words, counts the writes that wait with a refused
  create, and says when the subject of a refused edit is gone.
- A refused edit offers "Discard my edit" and a refused ascent create "Discard": the notice hides at once, a toast
  offers Undo for 8 s, and the refusal is deleted when the toast closes. Every other refusal offers "Dismiss".
- A refusal that carried words (a comment, an ascent's notes) offers "Share", which opens the system's share sheet
  with them. The sheet holds Copy on both platforms.
- The rule that groups refusals under their root moves from the web's database module into `packages/shared`, and
  both apps read it there. The web's notice does not change.
- `apps/native/src/temp/refusals/` is deleted.

The behaviour is specified in `sync/offline-writes` ("A refusal that arrives later is shown until dismissed" and the
requirements that build on it). This change adds no requirement there, so it carries no spec delta. It adds the notice to
the custom overlays that `add-native-app` allows (`interface/native-look`).

## Non-goals

- **Open, and saving a refused create again.** Both need the ascent form and the comment thread, which the app does
  not have. Until then the specification is met in part, and #1475 holds the rest.
- **A Copy button.** It needs a clipboard module, so a new native build. The share sheet gives the words back today.
- German: the app reads English only until #1301 is merged. Every text used here exists in both languages.
- The refusal notification (#1285), the update notices.

## Impact

- `packages/shared/src/queue/refusals.ts`, `apps/web/src/lib/sync/powersync/db/db.svelte.ts`, `apps/native`.
- Table read: `write_outcomes`, local to the device. No schema change, no route, remote function or mutator changes,
  nothing that breaks an open tab.
