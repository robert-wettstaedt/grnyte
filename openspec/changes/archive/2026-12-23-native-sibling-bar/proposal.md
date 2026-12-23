# Sibling bar on iOS

## Why

A place or route in the app needs the PWA's previous and next, with the position and the screen's primary action.
The place and route screens (#1329, #1330, #1333) and the map sheet (#1272) wait for it.

## What changes

- `apps/native/src/siblings/SiblingPill.tsx`: one Liquid Glass bar with previous, "3 of 12", next and the primary
  action. A step replaces the screen. The bar slides away when its caller says so (`hidden`).
- `apps/native/src/ui/motion/useSpring.ts`: a soft spring without bounce, for the bar and later for the messages and
  the status pill (#1270). With reduced motion everything jumps to its place.
- `chevron-up` in the shared icon list, and so in the web app's.
- `common_nextEntry` and `common_previousEntry` in the shared catalogue. The media viewer's labels are neuter in German
  and would not fit a route or an area.
- `expo-glass-effect` becomes the app's own dependency. It was installed already, through `expo-router`.

The plan is `add-native-app`, design decision 26, reviewed there. This change adds no requirement of its own, so it
carries no spec.

## Where it departs from the plan

- The glass is tinted with 96% of the theme's colour. Without it the glass follows the content behind it and the text
  does not: at 70% white, the primary action has about 3:1 over a dark photo.
- The chevrons are 44 by 44 pt, not 40 by 44, which is the smallest touch target Apple asks for.
- The icons come from the shared `<Icon>`, which sets no weight, so the chevrons are 18 pt and regular, not 16 pt and
  semibold.
- With only the action or only the steps, the bar is as wide as that part and sits on its side. The full width left
  an empty bar at a place without siblings.
- The primary action's label shrinks to fit, down to 60%, before it is cut off.

## Compared with the PWA's `SiblingNav`

- On purpose, by decision 26: up and down in place of left and right, "3 of 12" in place of "3/12", a step that
  replaces the screen, and the primary action inside the bar.
- Kept: both ends wrap, nothing shows with fewer than two siblings, and a screen reader hears the sibling's name,
  here as the value of "Previous" and "Next".
- Left out: the sibling's name for people who see the screen, which the web shows as a tooltip. A phone has no hover.
- Left out: the J and L keys. The plan has no keyboard shortcuts in the app.

## Out of scope

- The Android bar. It needs `@expo/ui`, which npm's release-age rule holds back until the evening of 2026-12-23, and
  a native build. It follows in its own change for #1324. Until then Android has no bar of its own.
- The map sheet that hides the bar at its smallest height (#1272), the screens that show it, and the Maestro flow
  over them. The route page's placement is #1338.
