# Proposal

## Why

#1255 left iOS a stand-in: stock `NativeTabs` with three triggers, so that the app runs. #1267 makes it the
iOS tab bar of the plan (`add-native-app`, design decision 12): the Profile tab shows the person's initial,
the bar never minimizes, and a pushed page keeps the bar on an iPhone and an iPad.

## What Changes

- The Profile tab's icon on iOS is the username's first character on a tinted disc, and `person.crop.circle`
  until the name has synced. A tab icon is an image and the build has no drawing library, so a script draws
  one image per ASCII letter and digit: a username is one word that starts with one of those.
- `minimizeBehavior="never"` on the tab bar.
- The hook that reads the person's username moves out of the Android layout, so both layouts use it.

Nothing here is client-breaking: no route, server call or synced table changes.

## Non-goals

- Tab colours in dark and light (#1265), the language runtime, stack headers (#1268).
- The unread dot on the Feed tab, which the PWA shows: it comes with the inbox.
- The bottom accessory and its `onScrollDown` (plan, decision 26).
