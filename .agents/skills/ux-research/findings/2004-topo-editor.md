# Drawing lines on a photo (January 2027, #2004)

- **Buttons that stay on:** [Apple, Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles): outside
  of a list use a button that behaves like a toggle, and show its state not by color alone.
  [Material, Button groups](https://m3.material.io/components/button-groups/guidelines): connected toggle buttons, one line,
  a selected one changes its shape. Material's older segmented button is no longer recommended.
- **A mode that is easy to forget:** [NN/g, Modes](https://www.nngroup.com/articles/modes/): show it in at least two ways.
  Here the button is filled and the + signs on the photo go.
- **In Expo UI 58.2:** SwiftUI's `Toggle` with `toggleStyle('button')` and Compose's `ToggleButton`. On iOS `bordered` shows
  the state on only as a pale tint, and `borderedProminent` gives a button that is off no ground: change the style
  with the state. Material's connected group is missing.
- **Editing points over a photo:** no system control and no installed library has it. UIKit's loupe works on text only, and
  Android's `Magnifier` has no wrapper, so the magnifier is drawn from the loaded photo.
- **Owner's choice:** three buttons that switch on and off, as in the PWA. A fourth choice "Move" or "Edit" confused in the sketch.
