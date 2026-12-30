# Proposal

## Why

On Android the bar of quick reactions in the feed looks cut off at the bottom (#1885): its shadow ends in a straight line. The bar
opens in a menu that scrolls, and a scrolling column cuts off everything drawn past its top and bottom.

## What Changes

- The bar gets 8 dp of room above and below inside the scrolling menu, as the "More" menu of the action tiles already has. The shadow
  shows whole, and the bar stands 8 dp away from its button instead of touching it.

## In scope

- The whole bar shows for an entry at the top, in the middle and at the bottom of the screen.
- The menus like it are checked: the "More" menu, the menus of the form fields and of the filter, the bubble on iOS.

## Non-goals

- The bar's look and its emoji.
- The motion with which the bar opens and closes: Material's own, unchanged.

## Impact

- `apps/native/src/ui/bubble/Bubble.android.tsx`. No text, route, table or entity module changes, and nothing in `apps/web`.
- JavaScript only: no new native build is needed.
- No spec describes the bar, and this restores what was meant, so no spec changes.
- Client-breaking: nothing.
