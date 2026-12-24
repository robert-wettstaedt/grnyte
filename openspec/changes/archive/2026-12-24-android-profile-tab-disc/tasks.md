# Tasks

## 1. Draw the disc

- [x] 1.1 In `ProfileIcon.tsx`, remove the ring (border colour and width) and draw a filled disc in `color` at 22%
      opacity under the letter; set the letter to 13 px. Keep `initials`, `allowFontScaling={false}` and the person
      icon without a name.
  - Apply note: a role is always a hex string; handle no other colour type. Draw one character
    (`initials(name).charAt(0)`): the spec says the first character, and only `usernameSchema` keeps white space
    out of a stored name.
- [x] 1.2 In `ProfileIcon.stories.tsx`, drop `Initials` (its name is no username), keep `OneWord` as `Letter`, and add
      `Selected`: the icon in `onSelected` on a ground in `selected`, so the low contrast of the disc shows.
  - Apply note: `Themed` hard-codes `muted`; give it the state instead of a colour.

## 2. Check it

- [x] 2.1 Look at the stories in light and dark.
  - Apply note: the three stories were seen in light on the phone. Dark was seen in the running bar (2.2), which
    draws the same `TabItem`.
- [x] 2.2 On the Android phone, once, after the review: the pill and the rail, selected and not selected, light and
      dark, the largest system text, and TalkBack still reads the tab by its label.
  - Apply note: the rail needs a window of 840 x 480 dp, so resize the display for it (`adb shell wm size` and `wm density`, then `reset` for both). German, landscape and the foldable change nothing in a 24 dp icon without copy:
    leave them out.
  - Apply note: `add-native-app` still plans "The Profile tab shows the person" with initials for both platforms.
    It agrees for a username; whoever archives that change folds the two requirements into one.
  - Apply note: select and leave the Profile tab in the running app and see that the disc stays round when its
    colour changes; the stories mount one state each.
  - Apply note: TalkBack was not switched on. The screen's accessibility tree, which TalkBack reads, names the tab
    "Profile" in the pill and the rail, with its selected state, and has no node for the letter.
- [x] 2.3 Run prettier, eslint, vitest in `apps/native`, the typecheck, `lint:unused`, `lint:duplication` and
      `lint:health` over the touched paths.
  - Apply note: `lint:unused` reports one unresolved import in a fresh worktree, the web app's generated paraglide
    runtime in `apps/web/.storybook/LocaleDecorator.svelte`. It is not of this change.
