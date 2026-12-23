# Sibling bar on Android

## Why

The sibling bar has its iOS look only. Android gets Material's own controls for it.

## What changes

- `Bar`, `Steps`, `Step` and `PrimaryAction` in `apps/native/src/siblings/` get an Android version each, from Expo UI:
  a `HorizontalFloatingToolbar` at 48 dp with two icon buttons and the position, and a filled button beside it.
  `SiblingPill` and its stories stay one file for both platforms.
- The bar fades where iOS slides. With reduced motion it appears and disappears at once.
- `routes_log`, the short label for logging an ascent, "Log" in both languages. The place screens use `common_add`.

The plan is `add-native-app`, design decision 26, reviewed there. This change adds no requirement of its own, so it
carries no spec.

## Where it departs from the plan

- The parts have Android versions, not `SiblingPill` itself: what shows when is the same on both platforms.
- The toolbar sits at the start and the button at the end, so nothing moves when the siblings arrive.
- Both parts have Material's shadow at level 3. Expo UI's toolbar has none, and over a plain light list it hardly
  stood out.
- After the fade the bar gets `display: 'none'`. Before that, a hardware keyboard reached its invisible buttons.
- A screen reader hears "Next, Block 4" as one label. Expo UI passes no separate value on.
- A long action label would be cut off where the row ends, since Compose text does not shrink to fit here. So the
  labels are short, and the web app keeps its longer ones.

## Out of scope

- Lifting the bar by the map sheet's hidden part and hiding it while the sheet is dragged (#1272), and the screens
  that show it, with the Maestro flow over them.
