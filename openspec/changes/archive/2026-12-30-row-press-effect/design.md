# Design

## What was checked first

- **React Native's `Pressable`** (used today). It holds a press for at least 130 ms and gives the touch to the deepest view, so a link in a row never lights up the row. `unstable_pressDelay` waits before it lights up. A tap shorter than that still lights up, on release. React Native switches off the delay that iOS scroll views have (`delaysContentTouches = NO`), and its touches on Android have none either, so without the delay every scroll lights up a row.
- **`Touchable` of `react-native-gesture-handler` 3.5**, which draws both effects natively. Not used: on iPhone it takes every touch from React Native's own views inside it (`hitTest` in `RNGestureHandlerButton.mm`), and rows hold links, photos and reactions made of them.
- **`TouchableHighlight`** has the ground but no fade.
- **Expo UI's rows** have the effect, but the content of these rows cannot be drawn with it. They are the measure for the look.

## The parts, in `ui/press/`

- `usePressEffect()`: the props for a `Pressable` (ripple, delay, press in and out) and `light`, a shared value from 0 to 1. It draws nothing, so #1887 can use it for a button. The delay is 0 while the row is lit: a second touch within 130 ms cancels React Native's `onPressOut` of the tap before, and one that becomes a scroll in its delay sends none, so the light would stay on. That takes one React state, which draws only the row's shell anew.
- `PressGround`: the ground on iPhone, from `light`. Nothing on Android.
- `PressableRow`: a `Pressable` with both. Its own `overflow: 'hidden'` clips the ripple. A clear view over its content takes every touch: React Native starts a ripple at the finger's place in the touched text, not in the row. So nothing inside it can be pressed by itself. `pointerEvents="box-only"` would do the same, but on Android it also drops the hover events by which TalkBack finds a row under a finger. Its `onPress` runs a frame later, or the page it opens holds back the ripple until the row is gone.
- `LINK_ROOM`: the room around a link's words, as padding with the same negative margin and corners of 8, so nothing moves. A `minHeight` grows by it, and `hitSlop` shrinks by it. `DistanceLine` and "Show more" have room already and only get round ends.

Rows use `PressableRow`. Two are built another way, with the hook and the ground:

- `ToggleRow` holds links and photos, and moves with a layout animation. Its ground has one too, its `Pressable` has none: Reanimated sends a view all its props again for each step of such an animation, and Android then builds the ripple anew each time, so none shows. The button for screen readers behind its content takes the finger beside the content, so it gets the same props. A ripple that starts on a text still starts at the wrong place there.
- `EditEntry` has its `Pressable` over the content. That one went away with the tap and took the ripple with it, so it now stays while the entry is open and takes no touch. A reaction can end the edit under the finger: then the light goes out at once. The arrow that closes it is a button and stays as it is.

The ground's color is `selected`, Apple's fill for it.

The ripple is drawn over the content (`foreground`), as Material's state layer: below it, the ground of `LinkRow` would hide it, and only so do the row's own round corners clip it. Its color is the text's at 10 %, Material's pressed state.

The ground lies where the press counts. A place in the feed with reactions below lit up as a whole on iPhone, and now without the reactions, as on Android.

## Every change one can see

| Change                                          | iPhone                                 | Android                                                    | Reduced motion                                                    |
| ----------------------------------------------- | -------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------- |
| Finger down for 100 ms, or a shorter tap let go | the ground is there at once            | the ripple starts under the finger, in `ToggleRow` near it | the same                                                          |
| Finger gone                                     | the ground fades out in 0.35 s         | the ripple runs to its end                                 | iPhone: the same, a fade moves nothing. Android: up to the system |
| Finger moves on to scroll                       | nothing within 100 ms, later it fades  | the same, the ripple ends                                  | the same                                                          |
| Row opens during the fade                       | the ground grows with the row's spring | the row clips the ripple                                   | the row is open at once                                           |

## Measured

- iPhone, before: a tap of 30 ms lit up a link row for 0.09 s and an ascent row for 0.05 to 0.19 s, then the ground was gone in one frame. After: at once, and gone 0.42 s after it came, also while a row opens and closes.
- iPhone after the change, with Reduce Motion on in the system's settings: the ground still comes at once and fades within about 0.4 s, on `DrawRow` and on an ascent row.
- iPhone, a tap of 40 ms and 60 ms later a scroll from the same row: with a constant delay of 100 ms the row stays lit, with no delay while lit it does not.
- Android, before: a short tap on a link row showed its ripple for 0.14 s, one on an ascent row none. After: about 0.7 s on a link row, and an ascent row shows it while it opens and while it closes.
- Android, `LinkRow` on a route page: the page it opens kept the screen still from the tap on, so no ripple was drawn. With `onPress` a frame later it fills the row before the page changes.
- Android, TalkBack: with `box-only` a finger resting on a link row did not focus it, twice. With the clear view it does, and a double tap opens it.
- iPhone: every row and link of the issue lit up on a short tap. "Show more" moves below the text it opens in the same moment, so a short tap shows its light only there.
- Android: seen on `LinkRow`, `SeeAllRow`, `DrawRow`, `ToggleRow`, `EditEntry` and a climber's name. The other rows use the same `PressableRow` and were not recorded there.
