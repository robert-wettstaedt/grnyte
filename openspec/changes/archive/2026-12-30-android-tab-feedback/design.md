# Design

Native paths are under `apps/native/src/`.

## Guidelines

| Page                                                                                        | What it says here                                                                                                     |
| ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| [Navigation bar, guidelines](https://m3.material.io/components/navigation-bar/guidelines)   | Filled icon for the open tab, outlined for the others; the indicator expands from the center of the icon, on one axis |
| [Navigation bar, specs](https://m3.material.io/components/navigation-bar/specs)             | A pressed tab has a layer of 10 %                                                                                     |
| [Navigation rail, guidelines](https://m3.material.io/components/navigation-rail/guidelines) | The same icon and indicator                                                                                           |
| [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)          | Filled symbols; the iPhone's bar is the system's                                                                      |

Effort small. Deviation none, apart from the drawing for Feed below.

Checked before building by hand: Expo UI's `NavigationBar` has all of this, but only as a bar over the full width with the label below the indicator, and it has no rail. The app's bar floats, holds the label in its indicator and is one tree with the rail, so that a fold keeps each tab's pages. The parts come from React Native: its ripple drawable and `useSpring`.

## Decisions

- **Ripple.** The touch area of a tab is larger than its indicator, and React Native's `Pressable` draws a ripple only over all of itself. Android could hand the press on to a child, but React Native stops that (`dispatchSetPressed` in `ReactViewGroup`), as a recording without any ripple showed. So `useRipple` sends the two commands `Pressable` itself uses to a view in the indicator. A smaller `Pressable` with a hit slop would leave TalkBack a target of 32 dp in the rail. Nothing in the indicator takes the touch, or the ripple would start at the wrong place.
- **Two looks.** A tab holds its open and its closed look on top of each other, and one value moves between them. The new look appears before the old one goes: with a plain crossfade both were pale halfway. The icon, its fill, the color and the weight of the label change together on the native thread, and the wider open look gives the width, so nothing moves.
- **Feed.** Material's filled `dynamic_feed` is the same drawing as its outline. Material would then make the icon bolder. The maintainer chose solid icons, so the front card is closed in a drawing of our own.
- **Profile.** The letter stands on a solid disc in the open tab, in the color of the indicator. Material and Instagram draw a ring around a photo; a letter has no photo to protect, and a ring would be the only outline among solid icons.
- **iPhone.** The system's bar does not fill a symbol by itself, as a simulator with iOS 27.3 showed, so the open tab names the `.fill` symbol. Its letter is an image in the build, one per character and the same in both states. A solid one would need 36 more.
- **Other places.** The filter button of the map has lines only, which have no filled form, and its round ground already takes the primary color. The other icons that mark something as on already use `filled`.

## Motion

| Change                                  | How it moves                                                                  |
| --------------------------------------- | ----------------------------------------------------------------------------- |
| Finger down                             | Ripple from the finger, inside the indicator                                  |
| Tab opens                               | The indicator fades in and grows from 40 % to its full width, from the middle |
| Tab closes                              | The same backwards, at the same time                                          |
| Icon, fill, colors, weight of the label | The new look appears in the first half, the old one goes in the second        |
| Quick changes                           | Each tab turns around from where it is                                        |
| Reduced motion                          | All of it at once; the system's ripple stays                                  |
| First look at the bar, fold or turn     | Nothing moves                                                                 |
