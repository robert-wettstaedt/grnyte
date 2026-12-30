# Proposal

## Why

Buttons, chips and photos drawn by the native app answer a press each in their own way (#1887). On iPhone they are pale only while the finger is down, so a quick tap hardly shows. On Android several have no ripple.

## What Changes

- Every button, chip, photo and avatar drawn in React Native gets the shared press effect of #1886: on Android a ripple in its own shape, on iPhone it dims at once and comes back after the finger has gone.
- Buttons on Apple's glass keep the effect of the glass.
- The buttons of Expo UI are checked, and changed only where a quick tap shows nothing.

## Capabilities

### Modified Capabilities

- `interface/native-press`: buttons, and not only rows and links.

## Non-goals

- Rows (#1886) and Android's tabs (#1888).
- New buttons, colors or sizes.
- The bars of the grade chart, which answer by being selected, and the handle of a sheet, which moves the sheet.
- Links in the middle of a text, which React Native marks itself.

## Impact

`ui/press/` gets one component and one hook. About 20 components use them. No table, mutator, route or remote function changes, so nothing breaks for an open tab or an older build.
