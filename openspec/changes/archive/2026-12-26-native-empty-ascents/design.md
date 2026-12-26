# Design

## 1. Guidelines

The table of `native-empty-states` (design section 1) covers the notice: symbol, title, sentence, at most one button. This
change adds no control and moves none, so no other page of the guidelines is touched. The type filter stays where it is, a
menu behind a bar button on iOS and Material's chips on Android.

## 2. The reasons

`listState` in `ascents/list/filter.ts` decides, in this order. "Offline" is the app's rule: not connected, and an attempt
to connect has failed. "Answered" is explained in section 3.

| Situation                                                                     | State           | Notice                                      | Symbol           | Button   |
| ----------------------------------------------------------------------------- | --------------- | ------------------------------------------- | ---------------- | -------- |
| The route is here and the filter leaves rows                                  | `rows`          | None. `loading` until it is known who reads |                  |          |
| The read of the route or of its ascents failed                                | `failed`        | "Something went wrong"                      | `alert-triangle` | Retry    |
| The read has not answered                                                     | `loading`       | None                                        |                  |          |
| No such route, the guidebook has arrived                                      | `notFound`      | "Route not found"                           | `map-pin-x`      |          |
| No rows, the activity has arrived, the route has no ascent of any type        | `empty`         | "No ascents yet"                            | `mountain`       |          |
| No rows, the activity has arrived, a type is chosen and other types have some | `empty`         | "No flashes yet" and the like               | The type's       | Show all |
| The stream has not arrived, offline                                           | `notDownloaded` | "Not downloaded"                            | `no-signal`      |          |
| The stream has not arrived, otherwise                                         | `loading`       | None                                        |                  |          |

`ascents/[id]` runs the same rule over its own read and the activity stream: found it redirects, and `notFound` reads
"Ascent not found". It has neither `rows` nor `empty`. The rule for one missing thing is a function of its own,
`missing(read)` in `sync/read/`, which `listState` uses for the route and for the ascents.

A stream that has arrived once counts as arrived, also offline, as today: the device then answers for what it holds.

The type filter and the header go only where the route is missing (`notFound`, `failed` or `notDownloaded` without a route),
as they do today for `notFound`. Everywhere else they stay, so a reader who chose a type can always go back to "All", and
nothing jumps.

## 3. A read that has answered

A watched query still holds its older answer when a stream reports that it has arrived (`apps/native/AGENTS.md`). Without
care the page would say "Route not found" for a moment on a first sync, and now also speak it. The profile's numbers solve
this by a query that changes with the state, and by ignoring what is held until the changed query has answered
(`fetchReason === 'settings-changed'`).

`sync/read/useRead.ts` does the same for any query: `useRead(sql, parameters, arrived)` gives `data`, `answered`, `failed` and
`retry`. The query's text ends in a comment with `arrived` and the number of tries, so either change makes PowerSync read
again. `answered` and `failed` are false until then. So "Retry" needs no new mount, and the placeholders show meanwhile.

`refresh` of PowerSync's own `useQuery` is no option for "Retry": only a query that runs once has it.

`failed` counts the reads of the route and its ascents. The files' read only fills the thumbnails, but "Retry" reads them
again too.

## 4. Where the code goes

- `sync/read/offline.ts`: `isOffline(status)`, taken out of `profile/numbers.ts` and `markdown/names/references.ts`, which hold
  the same line today. `src/sync` is full, so `essentials.ts`, which asks the same status, moves into the new folder with it.
- `sync/read/useRead.ts`: section 3.
- `ascents/screen/notice.ts`: `noticeOf` gives the props of `ContentNotice` from the state, the filter, whether other types
  have ascents and which thing is missing, or `undefined` for `rows` and `loading`. A plain module with a Node test.
- `AscentList` takes `notice` instead of choosing a text, and draws it as `ListEmptyComponent`.
- `AscentLink` uses `AscentList` with no rows, inside a `SafeAreaProvider` of its own, as `AscentsScreen` has one.
- `ContentNotice` gets `announce` (section 6).

## 5. The room

The list's content is at least as high as what shows of it, so that the notice stands in the middle of the free part below
the header.

- iOS: `minHeight` is the height of `useSafeAreaFrame()` less the insets at the top and bottom, both measured by the page's
  own `SafeAreaProvider`, which counts the bars. `flexGrow: 1` alone would let the page scroll and put the notice too low.
- Android: `flexGrow: 1`. The page starts below its bar, and the padding at its end counts into the height.
- Only while a notice shows, so that the list with rows stays as it is, with its landing on a linked row.

`ListEmptyComponent` has no view around it, so the notice's own `flexGrow: 1` takes what the header leaves.

## 6. Speaking

The view speaks its title and sentence itself when the page sets `announce`, on both platforms. iOS has no live region, and
on Android TalkBack stayed silent when one appeared together with its words (checked on a phone). It waits one second after it appears and after its words change, because VoiceOver moves its focus when the
filter's menu closes, which would cut the words off. `useLater` cannot do this wait: it gives its first value at once, and the
view appears together with its words. So the view starts a timer of its own, and remembers the last words it spoke: a page
that comes back to the front does not say them again.

The page sets `announce` while it is in front. A search leaves it off, because `SearchCover` speaks already. Placeholders say
"Loading…" once, as today.

## 7. What moves

| Change the reader sees                        | How it moves                                                          | Reduced motion |
| --------------------------------------------- | --------------------------------------------------------------------- | -------------- |
| A type is chosen that has no ascents          | The rows fade out (150 ms) while the notice fades in                  | At once        |
| Another empty type is chosen                  | Symbol and words change in place, without a fade                      | Same           |
| "Show all" is tapped                          | The notice goes at once, the rows fade in                             | At once        |
| The placeholders end in a notice              | At once: the list starts anew after loading and skips its first fades | Same           |
| "Retry" is tapped                             | Placeholders at once, then rows or the notice                         | Same           |
| The connection returns under "Not downloaded" | Placeholders at once, then the rows                                   | Same           |

## 8. Texts

| Key                     | English                                                               | German                                                                                  |
| ----------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `ascents_none_title`    | No ascents yet                                                        | Noch keine Begehungen                                                                   |
| `ascents_none_body`     | When somebody logs this route, it shows up here.                      | Sobald jemand eine Begehung einträgt, erscheint sie hier.                               |
| `ascents_none_flash`    | No flashes yet                                                        | Noch keine Flashes                                                                      |
| `ascents_none_redpoint` | No redpoints yet                                                      | Noch keine Durchstiege                                                                  |
| `ascents_none_attempt`  | No attempts yet                                                       | Noch keine Versuche                                                                     |
| `ascents_none_repeat`   | No repeats yet                                                        | Noch keine Wiederholungen                                                               |
| `ascents_none_typeBody` | This route has other ascents.                                         | Zu dieser Route gibt es andere Begehungen.                                              |
| `ascents_showAll`       | Show all                                                              | Alle anzeigen                                                                           |
| `error_gone_body`       | It may have been deleted, or you no longer have access to its region. | Vielleicht wurde der Eintrag gelöscht, oder du hast keinen Zugriff mehr auf die Region. |

`routes_notFound`, `ascents_notFound`, `error_generic_*`, `error_notDownloaded_*` and `common_retry` exist and are taken as
they are. `error_notfound_body` ("It moved or is gone, …") is not taken: it does not say that access to a region may have
ended.

## 9. Differences from the PWA page

| PWA                                                     | App                                           |            |
| ------------------------------------------------------- | --------------------------------------------- | ---------- |
| "No ascents yet." as a line, also for a type nobody has | A notice that names the type, with "Show all" | on purpose |
| Offline and never downloaded: a notice, the chips go    | A notice, the filter stays                    | on purpose |
| A failed read: a line without a way on                  | The notice with "Retry"                       | on purpose |
| Not found: the web's own view with its general sentence | The notice, with the region named as a reason | on purpose |

## 10. Subtract and test first

- Subtract: the two copies of the offline rule, the grey line in `AscentList` with its style, and `AscentLink`'s own scroll
  view, placeholders and text.
- Test first, each seen red: `listState` and `missing` (offline, failed, order of the reasons), `isOffline`, `noticeOf`.
  `useRead` is a hook, and the app has no runner for hooks: what it decides from a result, `readOf(result)`, is a plain
  function with a test.

## Risks

- A failed read of the local database cannot be caused by hand. The rule has a test, and the story shows the look. "Retry"
  itself is checked with a query broken on purpose in a local edit, which is then reverted.
- iOS reports the top inset of a pushed page late, so the notice could move once after it shows. It is looked at in a
  recording; the fallback is to draw the notice only once the top inset is there.
- Whether VoiceOver really speaks can only be heard, on an iPhone by the user. TalkBack was heard on a phone, once for each
  notice, and iOS makes the same call.
