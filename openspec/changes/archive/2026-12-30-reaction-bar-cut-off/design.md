# Design

## Measured

Android phone, story `ui/Bubble/Places`, the bar opened from all four buttons, before the fix. In every setting the emoji and the
room around them are whole and even, and only the shadow is cut, flush with the bar's edge: default, largest text, largest text
with a large display size, and the last two on the phone's side.

So the text size plays no part, and neither does `clippingEnabled: false`: the cut is `verticalScroll()`.

## Decision

`padding(0, 8, 0, 8)` after `verticalScroll()`, the same as in `actions/tile/MoreMenu.android.tsx`. After, not before: the room has to
be inside the scrolling column.

Checked and not chosen: dropping `verticalScroll()`. It is there for a screen lower than the content.

**Deviation from the guidelines and Expo UI:** none. Effort: small.

## Similar cases

| Menu                                      | Result                                                                     |
| ----------------------------------------- | -------------------------------------------------------------------------- |
| "More" of the action tiles, phone on side | Whole. It is taller than the screen and scrolls to its last entry's shadow |
| Form field, filter row (`DropdownMenu`)   | Whole: Material draws the surface outside the scrolling part               |
| Grade menu in its sheet (`DropdownMenu`)  | Whole, the same                                                            |

## No unit test

The change is a modifier in a native view, and the native app has no component runner. The proof is the story before and after.
