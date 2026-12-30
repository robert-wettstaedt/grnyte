# Design

## Guidelines

| Page                                                                                         | What it says                                                                                                                            | Here                                                                                                                 |
| -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| [HIG, Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)        | A custom button always has a press state. Which one is left open.                                                                       | Every button has one                                                                                                 |
| [WWDC25, session 323](https://developer.apple.com/videos/play/wwdc2025/323/)                 | Interactive glass answers by "scaling, bouncing, and shimmering"                                                                        | Buttons on glass keep that, nothing is added                                                                         |
| Apple Maps on iOS 27.3, measured in the simulator                                            | The glass cross grows by a third. A round button shrinks by 2.5 % and a card by 1.5 %, in 0.2 s, without dimming. A row only turns grey | Buttons without glass shrink by 3 % and dim, because a quick tap in Maps shows almost nothing. Rows stay as they are |
| [Material, state layers](https://m3.material.io/foundations/interaction/states/state-layers) | Pressed is a layer of 10 % in the color of the content, in the element's shape or a circle of 40 in a target of 48                      | The same                                                                                                             |

Differences: white at 25 % on photos, because 10 % does not show there. No others.

## What was checked first

- **The shared effect of #1886**: `usePressEffect` has the ripple, the delay and `light`. A button takes its color from `light` and needs one more value for its size.
- **Expo UI's buttons**: used where they can hold the content. The ones here hold photos, emoji, avatars or React Native text, or lie in rows of React Native views.
- **Apple's glass** (`isInteractive`): grows and lights up under the finger by itself. It breaks under an opacity, so nothing on this path dims the glass, only what lies on it. The app needs iOS 26, so there is always glass.
- **Android's side of the siblings' bar and the round button**: Material's own buttons in Compose, which have the ripple. The issue's table says otherwise for the bar.

## The parts, in `ui/press/`

- `PressableButton`: a `Pressable` with the effect. `round` draws Material's circle of 40 around a lone icon, otherwise the ripple fills the button's own corners. `ripple` sets another color, for a photo or a tinted ground. `dim` is how much stays of it on iPhone. `atOnce` is for a button nothing scrolls under: it leaves out the wait that tells a scroll from a press.
- `useButtonPress`: `usePressEffect` with the look of a button on iPhone, pale and 3 % smaller. `Chip`, `EditEntry` and `CreditCorner` use it without the button.
- `onNextFrame`: the later `onPress` of `PressableRow`, now for both.

## Where it differs

- Android's `AscentTypeField` changes the color of its `Pressable` with an animation. Reanimated sends a view all its props for each step, and Android then builds the ripple anew. So the color moves to the view around it, as `Chip` has it.
- `SourcePreview`: on iPhone its glass becomes interactive, as the cross beside it, and its text no longer dims. On Android, without glass, it gets the ripple of a photo.
- `EditEntry`: the area of the arrow goes away with the tap and would take the ripple and the end of the press with it. It stays instead and takes no touch while the entry is closed, as the line's own area already does. So the arrow needs no press state of its own.
- `CreditCorner`: the touch area is 48 high and the words are small at its bottom. Android's ripple is drawn in the words only, with `useRipple` as in the tabs. A smaller button with `hitSlop` would let the tap through to the map.
- `EmojiCells`: 80 of them are on the screen, and as `PressableButton` the emoji came half a second later (1.2 s after the tap instead of 0.6 s, debug build, Android phone). They stay a plain `Pressable` with the same ripple, and on iPhone they only dim, without shrinking or fading back. The sheet closes with the tap anyway.

## Every change one can see

| Change                                          | iPhone                                           | Android                                    | Reduced motion                           |
| ----------------------------------------------- | ------------------------------------------------ | ------------------------------------------ | ---------------------------------------- |
| Finger down on a button in a scrolling page     | dims and shrinks after 100 ms, or on a short tap | the ripple starts under the finger         | iPhone only dims, a fade moves nothing   |
| Finger down on a button that floats or is fixed | dims and shrinks at once                         | the ripple starts at once                  | the same                                 |
| Finger gone                                     | grows back in 0.25 s, the color in 0.35 s        | the ripple runs to its end                 | iPhone the same. Android ends it at once |
| Finger down on glass                            | the glass grows and lights up                    | Material's own ripple                      | it only lights up                        |
| Finger moves on to scroll                       | nothing within 100 ms                            | the same                                   | the same                                 |
| The button goes with the tap (toast, sheet)     | goes in its own motion, dimmed                   | goes in its own motion, the ripple with it | as today                                 |
