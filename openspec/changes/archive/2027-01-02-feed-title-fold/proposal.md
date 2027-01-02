# The large title of the feed folds again

## Why

On the iPhone the large title "Feed" stays over the list while it scrolls, and a second tap on the Feed or the
Profile tab does not scroll to the top.

Measured on a small iPhone simulator, by reading the view tree of the running app: the view around the list sets
only a background, so React Native collapses it. It stays as an empty view and the list moves beside it, as the
second child. iOS and `react-native-screens` find the list of a page by following the first child of each view, so
they end at the empty view. The feed has this since its entries became cards; the list of ascents and the list of
routes are built the same way.

## What Changes

- The view around the list of the feed, of ascents and of routes is not collapsed (`collapsable={false}`).
- The rule goes into the native guidebook rules.

Checked first: a safe area view around the list, as the feed had before, also works, but ends the bar's blur at the
side edges. The background on the list itself would drop a view, but the route list already uses the list's style to
hide it.

## In scope

The three lists and the rule.

## Not in scope

- Android, which has no large title and does not look for the list.
- Showing the large title again after the way to the top (issue 1619).
- A shared component for the page around a list.

## Look

Nothing new: the title folds as it did when the feed was built. Effort small, deviation none.
