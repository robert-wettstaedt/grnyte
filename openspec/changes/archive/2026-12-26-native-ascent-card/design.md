# Design

## Context

`eventCard` (`packages/shared/src/entities/feed/event/card/card.ts`) returns what an entry says: up to four `rows` and an
`overflowCount`, the `files` of the whole card, and `accolade`, the one claim it may make. A row holds its `entity`, the
climber's `note`, and `ascent` with the climber's own grade, stars and conditions. `FeedEntry` (#1574) draws the sentence
and takes the rest as `children`, already inside the page's margin.

`AscentRow` (`apps/native/src/ascents/row/AscentRow.tsx`) draws an ascent in the list of a route's ascents. Its outer half has nothing to do with
ascents: a view that moves with its neighbours, the press, the button for screen readers behind it, the corners and the line.

The look was agreed on a sketch: entries stand open on the page and only the climbs sit in a box; the claim is a slim
strip heading that box.

## Goals and non-goals

One component for one ascent and for a session, checked in Storybook. Not the list, its data or its place in a page.

## Decisions

1. **Shared shell.** `ascents/row/opening/ToggleRow.tsx` takes over from `AscentRow` everything outside the content: `Animated.View`
   with the layout spring, the highlight, the outer `Pressable`, the hidden button behind it, the corners from `groupRow`
   and the separator. Props: `children`, `expanded`, `first`, `ground`, `highlight`, `indent`, `label`, `last`, `onToggle`,
   `testID`. `ground` is a prop because a group on the route page is white on grey in the light theme of iOS, and the feed's
   page is white, so there the climbs are the grey part (`surface`). Without `onToggle` the row is plain: no press, and
   the view behind the content still carries the label for screen readers, as text instead of a button. The label never sits on the row
   itself, because that would hide the link on the route's name.

   **One row for both.** `ascents/row/opening/OpeningRow.tsx` stands in that shell and holds all that is the same below the first
   line: the arrow, the note (`RowNote`), the photos (`Thumbs`) and what only the open row shows (`foot`), with their motion. The
   picture at the start and the first line go in as `leading` and `head`. `Climb` is built from it. The route's `AscentRow` moves
   onto it in a pull request of its own, which also settles #1595.

   Alternative: `AscentRow` with a flag for the feed. Rejected: the first lines differ (climber against route, own grade
   against the community's), so the flag would branch there; slots do not.

   **The arrow.** A chevron of 16, muted, after the grade: down while closed, up while open. Only a row that opens has one; a plain
   row keeps its room, so that the grades line up. Apple's disclosure controls and Material's older page on list controls ask for
   such a sign. The whole row stays the button. Alternative: "more" at the end of a cut note. Rejected: it says nothing on
   a row that opens for its photos or its grade.

2. **What a climb shows.** `feed/ascent/Climb.tsx`:
   - Closed: `TypeBadge`, the route's name (16/22, semibold, one line, two at large text), the community's `Stars` and
     `GradeTag` at the end, and below it up to two lines of the note through `renderNote(markdown, preview)`, as in the
     ascent row.
   - Open: the whole note, then "Opinion" (`events_ascentOpinion`) with the climber's own `GradeTag` and `Stars`, then the
     conditions (`conditionsOf`). A grade is always the badge, never plain text.
   - The route's name is a link (`onRoute`), as the climber's name is in the ascent row.
   - A row opens only if there is more to see: a note, an own grade, own stars, conditions or, in a session, photos (decision 6). Else it is plain. A note
     counts if two lines cut it, if it has a link, which only the whole note follows, or if it has a small heading or code, whose height does not tell. Only drawing tells whether it is cut: the whole note is
     drawn once more, invisible, behind its preview, and only where nothing else opens the row.
   - A row whose ascent was deleted has no name of its own: no log entry stores one. It says "Ascent" (`common_ascent`) beside a trash
     icon, both muted, as on the web, and is plain without a link.
   - Stars of 0 mean that a rating was taken back. They count as none, for the row and for the climber's own.

   `Climb` keeps its own open state. The page may forget it when the entry leaves the list, as with any list row.

3. **The app's entity.** `CardEntity` has the climber's grade and rating, not the route's, and its files carry the web's `bunnyStreamFk`,
   by which the sentence tells a video from a photo. `feed/ascent/entity.ts` extends it with `files?: (MediaFile & { bunnyStreamFk: string | undefined })[]`,
   `gradeFk?: number`, `rating?: number`, and `routeId?: number` for the link. The mapper of #1577 fills them, `bunnyStreamFk` from `guid`. A route without a grade or rating shows
   neither.

4. **The claim.** `packages/shared/.../card/claim.ts` has `claimMessage(claim, name)`: the message key and its parameters for a
   project (days up to 60, months from 61, years from 351), the hardest climb in twelve months, and a community
   favorite. The web resolves it with `resolveMessage`, the app with `messageByKey`; both pass the route's name, or their word for a
   route without one. `ClaimStrip.tsx` draws it: a medal of 16 and one line of 13/18 semibold, on the app's color at 15 % over the climbs' ground, 8
   above and below. A long name wraps. The strip is the first part of the group (`groupRow(true, false)`), so the climbs below have
   the inner corners above: none on iOS, 4 with a gap of 2 on Android.

   The tint itself is too light for text there (3.9:1 on iOS, 4.2:1 on Android). The strip's text gets a role of its own in
   `theme/roles.ts`, `onTintWash`: the web's `primary-700` and `primary-300` on iOS (7.1:1 and 7.2:1), Material's `onPrimaryContainer` on Android.
   `roles.test.ts` checks 4.5:1 for iOS; Android's palette exists only on the device.

   The climb a claim is about comes first (`climbOrder` in `feed/ascent/rules.ts`), for the community's too, whose text names no route. `CardAccolade` in the shared
   `card.ts` gets the `ref` of the event it was read from, so the row is found by its ref and not by comparing names or claims. If that
   climb is beyond the four rows, the order stays; then only "Community favorite" does not say which climb it means. The web has the same gap.

5. **More than four.** The group ends with "2 more" (`events_moreEntities`) as a plain muted row, as on the web. It leads nowhere until an entry
   has a page of its own.

6. **Photos.** Each climb of a session shows its own photos in its row, under the note: `Thumbs` of the ascent row, 64 high and at least 48 wide, which a finger needs, growing to 96 when the
   climb opens. One strip for the whole session, as on the web, looked as if the photos belonged to every climb. `photosOf` reads them from
   the row's entity, which holds all files of its ascent. A climb with photos can always be opened. Photos of climbs beyond the four rows
   are counted in the last line ("2 more · 3 photos", `leftOut`).
   An entry about a single climb keeps them large: `PhotoStrip.tsx` shows `MediaTile`s of 150, uncredited, in a sideways `ScrollView`, from 68, where the
   sentence starts, through the page's margin to the screen's edge. #1579 uses it too.

7. **Order.** `AscentEntry.tsx` composes `FeedEntry`, the group and, for a single climb, the large photos: photos, then the climb. With any claim it is the
   climb, then photos, so the strip follows the sentence. `FeedEntry` and `groupRow` both keep 16 from the edge; the group takes the frame's back with a
   negative margin.

8. **Screen readers.** The strip is read as text. A climb is one button: route, how it went, stars, grade, then "Opinion" with the
   climber's own grade and stars, conditions (`spokenClimb`), with its open or closed state; the note and the photos follow on their own. The link on the route's name
   stays reachable by itself, in a plain row too.

9. **The frame moves along.** `FeedEntry` and its line on iOS become `Animated.View`s with the layout spring, as `AscentRow` is. Otherwise the entry below and the line would be at their end
   at once while the climb still grows, and would cross it when it closes.

### Checked before building by hand

| Part            | System or library option                                       | Decision                                                                                                                                                                              |
| --------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Group of rows   | `@expo/ui` `List` and `FieldGroup`                             | They draw a whole screen's list with its own scrolling or a form's rows. A row here grows in place inside another list. `groupRow` and `SEPARATOR` hold the system's measures already |
| Row that opens  | `@expo/ui` `DisclosureGroup` (iOS only)                        | Hides its content behind a chevron; here the closed row already shows two lines of the note. `ToggleRow` is what the route page uses                                                  |
| Strip of photos | React Native `ScrollView`, `FlatList`                          | `ScrollView`: a card rarely has more than a handful of files                                                                                                                          |
| Claim           | HIG "Color": tint sparingly, for what matters; Material "Card" | One tinted strip, only on entries that earned it                                                                                                                                      |

### What the person can see change

| Change                                       | How it moves                                                                                                                                                                                                                                                                                                                               |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A climb is pressed                           | iOS: the ground turns to the selected color while the finger is down, and the color shrinks with a closing row. Android: ripple. As in the ascent row                                                                                                                                                                                      |
| A climb opens or closes                      | Its height, the rows and photos below it and the line at its end move with the layout spring (0.4 s, no bounce). The note keeps its style, so no words jump. It is uncovered from above at the pace of what moves below it. What closing cuts off fades, 150 ms; a note that names places stays as it is, or its names would be read again |
| The arrow of a climb                         | Turns by 180 degrees on the same spring                                                                                                                                                                                                                                                                                                    |
| Own opinion and conditions appear, disappear | Fade, 150 ms                                                                                                                                                                                                                                                                                                                               |
| The name of a route is pressed               | Opacity 0.6 while the finger is down                                                                                                                                                                                                                                                                                                       |
| A photo arrives                              | `MediaTile` as everywhere                                                                                                                                                                                                                                                                                                                  |
| The photos of a climb grow or shrink         | From their top left corner, 64 to 96, on the layout spring with the row (`Thumbs`). Closing scrolls them back to the first                                                                                                                                                                                                                 |
| The claim                                    | Does not move: it is there with the entry, and something this small should not draw the eye by moving                                                                                                                                                                                                                                      |

With reduced motion everything is there at once (`useLayoutMotion`).

Every part of the entry below a climb (rows, "more", photos) carries the layout spring too. Entries below this one move because each is a
`FeedEntry`; what else stands in the list belongs to the page (#1578).

### Guideline pages opened

| Page                                                                                                            | What it says                                                                                                                                                            | Here                                                                                                                                             |
| --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| [Apple, Disclosure controls](https://developer.apple.com/design/human-interface-guidelines/disclosure-controls) | Hide details until they are relevant; a triangle or button shows that there is more, one per view at most                                                               | Follows with an arrow that turns. Differs: one per climb, so several per entry, and the whole climb is the button. Screen readers hear the state |
| [Apple, Color](https://developer.apple.com/design/human-interface-guidelines/color)                             | Do not use the color of interactive things for text that does nothing; never color alone                                                                                | Differs: the strip is in the app's color and does nothing. Chosen by the owner, as on the web. A medal and words say the same                    |
| [Apple, Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)       | Rows suit short text; large images belong in another view                                                                                                               | Differs a little: photos in a row are small until it opens. Large ones stand outside of the group                                                |
| [Apple, Typography](https://developer.apple.com/design/human-interface-guidelines/typography)                   | 17 by default, at least 11                                                                                                                                              | Differs: 16 and 13, as in the ascent row                                                                                                         |
| [Material, Lists](https://m3.material.io/components/lists/guidelines)                                           | Contained lists use gaps and filled items; one to three lines of supporting text; the leading icon relates to the label; an item that expands does so across the screen | Follows with gaps, two lines and the type as leading icon. Differs: it expands in place, because what is added is a line or two                  |
| [Material, Cards](https://m3.material.io/components/cards/guidelines)                                           | One subject per card; no card where space is enough                                                                                                                     | Follows: only the climbs are contained, the entry is open                                                                                        |

### Differences from the web

| Web                                                       | App                               |                                              |
| --------------------------------------------------------- | --------------------------------- | -------------------------------------------- |
| The climber's own grade, stars and conditions always show | After a tap                       | On purpose, chosen from the sketch           |
| The whole note                                            | Two lines, whole after a tap      | On purpose, as in the ascent row             |
| The banner heads the whole card                           | It heads the climbs' group        | On purpose, chosen from the sketch           |
| One strip with all photos of a session                    | Each climb's own, in its row      | On purpose, chosen by the owner, decision 6  |
| A single climb's photos stand above it                    | Below it if there is a claim      | On purpose, see decision 7                   |
| The climbs keep their order                               | The claim's climb comes first     | On purpose                                   |
| A row has the topo's picture and the path of its places   | Neither: type, name, stars, grade | On purpose; the route's page is one tap away |
| Reactions under each climb                                | Missing                           | Open: #1576                                  |

## Risks

- The extraction changes a finished component. Its stories are compared before and after, on both platforms, open and closed.
- `FeedEntry` with the spring also moves when a name arrives and its sentence takes a second line. Its stories are looked at again.
