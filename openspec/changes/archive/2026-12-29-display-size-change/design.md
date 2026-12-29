# Design

## Outcome

The library patches were built, reviewed and checked, and then left out: each update of a library would mean judging them again, for a change that hardly anyone makes
while the app is open. A foldable whose two screens differ in density is the one everyday case, and none was at hand. Shipped are the marker pictures per density, the
picture name of a still map and the keys of the dashed borders. The keys on the tab bar, the still maps and the map's credit stay. Texts, header bars, drawings
outside the still maps and pages below the open one stay wrong until a restart (#1808). The rest of this file describes the whole fix, should it be needed.

## Causes

1. **Texts.** `ParagraphShadowNode::updateStateIfNeeded` (React Native 0.88.2) sends a new layout to the view only when the attributed string
   differs. A density alone changes it only for words that sit directly in the paragraph.
2. **Header bar.** `ScreenStackHeaderConfig` (react-native-screens 4.31.0) makes one `Toolbar` for its life. Android's `Toolbar` reads its
   minimum height, insets, button and title sizes in pixels when it is made. `ScreenDummyLayoutHelper` measures the first layout of every new page
   with a toolbar of its own, made once per activity, and caches the height.
3. **Pages below.** Android passes a new configuration only to attached views. A screen below another is detached, so its Compose views never hear of it.
4. **Drawings.** Every view of react-native-svg 15.16.0 reads the density once, when it is made, and the path parser keeps the one of the last path made.
   A `viewBox` cancels it out only while all views of the drawing are equally old.
5. **Dashed border.** `BorderDrawable` strokes a round border with dashes only while the border's width in pixels, set once, equals the
   width converted now. Otherwise it fills it, solid.

## Options that were checked

| Cause         | Option                                                                           | Verdict                                                                 |
| ------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| all           | Drop `density` from `configChanges`                                              | loses pages and forms                                                   |
| all           | Key every screen by the density                                                  | loses forms and scroll positions                                        |
| texts         | React Native's `fixTextLayoutOnPixelDensityChange` (facebook/react-native#59049) | only from 0.89                                                          |
| texts         | An own `Text` for the app                                                        | 76 modules change, and texts drawn by libraries stay wrong              |
| texts         | Patch `Text.js`, one listener at the root                                        | **chosen**: one place, JavaScript only, goes with 0.89                  |
| header bar    | Key the header in JavaScript                                                     | the library never takes the old bar out, so two would stand on the page |
| header bar    | Set height and insets anew                                                       | misses button, icon and title sizes                                     |
| header bar    | Make the bar anew natively                                                       | **chosen**: the code that made it the first time                        |
| pages below   | Key their Compose hosts                                                          | loses what Compose holds, such as a menu or a text field, in every host |
| pages below   | `Screen` passes the change on when it is attached again                          | **chosen**: one place for all pages and tabs                            |
| drawings      | Key each `Svg` of the app                                                        | five modules draw one, and the next is forgotten                        |
| drawings      | Patch `Svg.tsx`                                                                  | **chosen**: one place, JavaScript only                                  |
| dashed border | Patch React Native                                                               | its Android code ships built                                            |
| dashed border | Key the three views                                                              | **chosen**                                                              |

Upstream `main` of react-native-screens and react-native-svg has none of these fixes.

## Texts and drawings

`renderApplication` puts a provider around the app, which holds the density in a context. `Text.js` reads it and gives it to its native view as `key`. `Svg.tsx` reads `useWindowDimensions`
itself, in a small component around its native view that passes the ref on. State above that view stays. What is inside a text or a drawing is mounted anew, and only a marked topo line
(`MarkedLine`) holds state there: how far it is drawn and whether it has left. A nested text has no view of its own and gets no key. iOS renders the same tree as before.

The limit: a page with many texts and drawings mounts at most 5 % slower than on `develop`, with development mode off. Measured on a phone, as the median of 20 mounts each of
160 rows (a text with a bold name in it, and a drawing in every fourth row), 242 ms without a patch:

| Patch                      | Slower |
| -------------------------- | ------ |
| A listener in each text    | 4.4 %  |
| The context, one listener  | 1.7 %  |
| A listener in each drawing | 0.6 %  |

A listener in each text and in each drawing together was 6 % slower, over the limit, hence the context.

The markers of the still maps are pictures drawn at one density. `blockImage` and `parkingImage` take it as an argument, because React Compiler keeps their result as
long as the arguments stay the same. The big map's own store of its pictures starts empty at a new density.

## Header bar

`onUpdate` compares the density with the one the bar was made at. If it differs, it takes the bar out and the app's own buttons out of it, makes one with the
same function as the first time and reads the two start insets again. It reports no height before the new bar has a layout, or pages that ask for it would jump under it. The rest of `onUpdate` puts title, back button, colors and the app's own buttons into it.
With an old bar, `onConfigurationChanged` calls it for every attached page. One that stays visible under a sheet is not on top, where `onUpdate` stops today: with an old bar it goes on. That
makes its bar the activity's action bar, which it was before the sheet opened, and a page with a bar above it is told later and takes it back. A detached page gets there
through `onContainerUpdate` when it comes back up.
`ScreenDummyLayoutHelper` makes its views anew at the next measurement after a change.

The app uses no search field in an Android header: `NameSearch` and `SearchRow` have Android versions without one.

## Pages below

`Screen` remembers the density it last heard of. When it is attached again at another one, it calls `dispatchConfigurationChanged` on itself, as Android would
have. Each screen compares for itself, so one of a nested stack notices at its own attach. The header's buttons sit in the bar, outside `Screen`, so the header passes it on to them.

## Dashed borders

`GradeChip` and `DrawRow` hold no state in the keyed view. `PushSetup` holds whether its button is busy: a change at that moment frees the button early, and
a second press asks for the same registration again, which is harmless.

## Motion

| State change                                                                                       | How it moves                                                                                                                                                           |
| -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Everything on screen takes a new size at once                                                      | Not at all: Android redraws every app at that moment, and a restart, which it replaces, cuts too                                                                       |
| A marked topo line is mounted anew                                                                 | It draws itself once more (420 ms, at once with reduced motion), and a line marked before it fades out once more (150 ms). Accepted: once, at the moment of the change |
| "Show more" in the feed (`MoreRow`) has an exit fade, which its text plays when it is mounted anew | Its 150 ms fade, once, at the moment of the change. Accepted                                                                                                           |

## Tests

Nothing here runs in Node: the causes are in native code and in libraries, and the package has no component runner. The check is the
table in the proposal, seen wrong on the phone before the fix and compared to a fresh start after it. On CI, `patch-package` fails the install once a
patch no longer applies, so an update of a library cannot drop a fix unseen. A local install only prints the error.

## Risks

- The patches of `Text.js` and `Svg.tsx` touch every text and drawing on Android. A wrong key would mount them anew at each render: the density is a number, so
  equal values keep the view.
- TalkBack's focus is lost on a text, drawing or header that is made anew. A restart loses it too.
