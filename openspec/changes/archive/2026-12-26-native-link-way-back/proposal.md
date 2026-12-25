# Proposal

## Why

A page above the tabs that a link opens in a closed app is the only page there. iOS then shows no back button, and
nothing leaves the page. Android's back closes the app. The settings page and an event of the feed have the same
fault inside their tab.

## What Changes

- A page above the tabs that a link opens in a closed app has the tabs under it, on Explore. Back leads there.
- A page inside a tab that a link opens in a closed app has that tab's first page under it.
- A link to the app's root does nothing in the running app, as it has no page to open.
- A normal start still ends on Explore, with one set of tabs.

The router's own setting does it: `unstable_settings.anchor`, which Explore's stack already uses for a place. Measured
with the router's own functions over our route files, as the pages in the stack after a cold start (`*`: the one shown):

| Link                | Before               | With an anchor on the root only | With this change                 |
| ------------------- | -------------------- | ------------------------------- | -------------------------------- |
| `/media/1`          | `*media/[id]`        | `(tabs) on feed, *media/[id]`   | `(tabs) on explore, *media/[id]` |
| `/`                 | `*index`             | `(tabs) on feed, *index`        | `(tabs) on explore, *index`      |
| `/profile/settings` | `profile: *settings` | `profile: *settings`            | `profile: index, *settings`      |

So an anchor on the root alone is not enough. Back would lead to Feed, and the empty first page (`index`) would replace
itself with a second set of tabs over the first. The tabs name Explore as their anchor, and `index` goes back to the
tabs under it instead of replacing itself.

## Motion

- Start: the empty first page leaves the tabs without a transition, as before.
- Back from a page opened by a link: the system's own transition of that page.

## Non-goals

- Links from outside themselves: which paths open and where they land (#1309).
- A place that loses its sheet after a link (#1560). Places keep their own anchor.
- A later step of a form or a page inside a map sheet opened by a link: the sheet itself now has a way out.
- A link that comes while the app starts, or for a tab not opened yet: there the router does not use anchors (#1583).
- The fallbacks for a page with nothing behind it (`useLeaveGuard`, `media/[id]`, `+not-found`) stay as a safety net.

## Impact

- `apps/native` only: the root layout, both tab layouts, the layouts of Feed and Profile, `index`, `+native-intent`,
  `AppStack` and `SignedOutStack`.
- No entity module or table changes, no copy, no new dependency. No address changes, so nothing is client-breaking.
