# Design

"Notice" here is the view that stands in for missing content. It is not the notice of a refused write
(`ui/refusals/`) or a toast.

## 1. Guidelines

| Page                                                                                                      | What it says                                                                                                                    | This view                                                                    |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [Apple: ContentUnavailableView](https://developer.apple.com/documentation/swiftui/contentunavailableview) | For "a network error, a list without items, a search that returns no results": label, description, actions                      | Used as it is                                                                |
| [Apple: Writing](https://developer.apple.com/design/human-interface-guidelines/writing)                   | Give a blank screen a clear next step, with a button if possible; no crucial information; errors without blame and without "we" | At most one button; the texts of the two later changes follow it             |
| [Material 3: Buttons](https://m3.material.io/components/buttons/guidelines)                               | Filled for the most important action, tonal below it; one to three words, on one line                                           | Outlined, Material's medium emphasis: the way on is not what the page is for |
| [Material 3: Applying type](https://m3.material.io/styles/typography/applying-type)                       | Headline for short, high-emphasis text on small screens; body for passages                                                      | `headlineSmall`, `bodyMedium`                                                |

Material 3 has no page on empty states: only its first two versions do, and those do not count here. So Android has no
guideline to differ from. It takes Apple's arrangement, drawn with Material 3's type, color roles and button.

## 2. What was checked before building by hand

| Option                                                             | Result                                                                                                                                                             |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ContentUnavailableView` in `@expo/ui/swift-ui`                    | Taken on iOS. The app's minimum is above the iOS 17 it needs                                                                                                       |
| An equivalent in `@expo/ui` or `@expo/ui/jetpack-compose`          | None: Compose has no such component                                                                                                                                |
| Compose `Column`, `Icon`, `Text`                                   | Not taken: Expo UI's Compose has no way to mark a heading. React Native's text has it, in Material's sizes                                                         |
| `FormButton`, the app's own button (`ActionButton` outside a form) | Taken, `outlined` and `inline`: `bordered` on iOS, Material's outlined button on Android. On iOS it comes without a `Host`, so it fits the view's slot for actions |
| Compose `FilledTonalButton`                                        | Not taken: a second button beside the app's own, for a small difference                                                                                            |
| The photo viewer's `PageNotice`                                    | Black and white only, no button, and it lives in a zooming view                                                                                                    |
| The web's `EmptyState` and `ErrorState`                            | An illustration and filled tiles: the web's look, not the platform's                                                                                               |

## 3. The view (`ui/notice/ContentNotice.tsx` and `.android.tsx`)

Props: `icon` (`SymbolIconName`), `title?`, `description`, `action?: { label, onPress }`, `testID?`. It takes finished
texts and reads nothing itself. The shared props sit in `ui/notice/props.ts`. The button's test id is always
`noticeAction`: a page shows one notice at a time.

- A React Native view with `flexGrow: 1` centers a `Host` that has the height of its content (`matchContents`, vertical).
- The page gives the room: the content of its scroll view or list is at least as high as what shows of it. Under iOS bars
  that is its height less the insets, because `contentInsetAdjustmentBehavior` moves the content without making it
  shorter: `flexGrow: 1` alone would put the notice too low and let a short page scroll. Without bars `flexGrow: 1` is
  enough. A taller notice then scrolls by itself. The first page under bars is in `native-empty-ascents`, which measures it.
- iOS: `ContentUnavailableView`, with the button in its slot for actions, at most 480 pt wide: on a tablet its sentence ran
  over the whole window. The `Host` ignores the safe area, or its content would move while it scrolls under a bar.
- Android: `Icon` 48 dp in the muted color, 16 dp, title in `headlineSmall`'s size (24/32), 8 dp, sentence in `bodyMedium`'s
  (14/20) in the muted color, 24 dp, button; at most 400 dp wide with 24 dp at the sides. The icon is hidden from TalkBack,
  and the title has the role of a heading.
- The view does not speak by itself. A live region does not help on Android: TalkBack reads one when its words change, but
  stayed silent when the view appeared (checked on a phone). iOS has none. A search would also read out every letter typed, and
  `SearchCover` already speaks once the typing has rested. A page whose reader needs to hear it calls `useAnnounce`.

`map-pin-x` gets `sf: 'mappin.slash'` and `md: 'location_off'`. `npm run icons` writes the generated files.

## 4. What moves

| Change the reader sees                                            | How it moves                                                                           | Reduced motion |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------- | -------------- |
| The notice takes the place of rows                                | Fades in, 150 ms, where it stands (`useLayoutMotion`'s `fadeIn`)                       | At once        |
| It takes the place of placeholders in a list                      | At once, as rows do: the list starts anew once it has loaded and skips the first fades | Same           |
| It takes the place of placeholders on a page without a list       | Fades in, as over rows: nothing there skips the fade                                   | At once        |
| It goes because rows arrive                                       | At once: the rows bring their own fade                                                 | Same           |
| Its words change while it stands (another filter, another search) | In place: a fade of the whole view would blink                                         | Same           |
| The free room changes (rotation, keyboard)                        | Stands in the new middle at once, with the page's own change                           | Same           |
| Press on the button                                               | The platform's own                                                                     | System's       |

## 5. Subtract and test first

- Subtract: nothing here can go first. The grey lines that this view replaces go with the pages that use it, in the two
  later changes, and the photo viewer's notice stays.
- Test first: the view decides nothing, so it has no rule to test in Node. The symbol list has one: `icons/generate.test.ts`,
  seen red before the generated files were written. `stories.test.ts` and `platformFiles.test.ts` cover the new files. The
  rest is seen on the devices. Which notice a page shows is a rule, and is tested first in the later changes.

## Risks, and what the simulator showed

- The `Host` holds its content to its own height, and `ContentUnavailableView` takes all the height it is offered, so it
  could report too little and cut long text. It does not: at the largest text nothing is cut, upright and sideways, and the
  page scrolls to the button.
- Without a title, Expo's view still draws an empty label beside the symbol. VoiceOver's tree has no stop there, and the
  sentence stands about 40 pt below the symbol, where a title stands about 27 pt below it: more, but not an empty line.
  Accepted.
- SwiftUI does not mark the title as a heading, and no modifier reaches the title inside the view. So the spec asks for a
  heading only where the platform's view allows it, which is Android.
- An `inline` button on Android is as wide as its label, however wide that is. So above one and a half times the text size,
  the button takes the notice's width (`inline` off), where it wraps. Labels have one to three words, as Material asks.
- On iOS a label of three words takes four lines at the largest text, and the button's round ends come close to it. It
  stays readable. The later changes keep their labels to two words where the language allows it.
