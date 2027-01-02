# Moving something to another place (January 2027, #1995)

## Confirming where something moves to

- Apple: on a [sheet](https://developer.apple.com/design/human-interface-guidelines/sheets) Cancel stands at the start of
  the top bar and Done at its end, off until it can be used. A
  [button](https://developer.apple.com/design/human-interface-guidelines/buttons) takes text where a short label is
  clearer than an icon.
- Material: the confirming word of a full-screen [dialog](https://m3.material.io/components/dialogs/guidelines) says what
  happens, not "Done", and is not turned off.
- Read in their help: Google Drive and [Files by Google](https://support.google.com/files/answer/9808833?hl=en) end with
  "Move here", [Apple Files](https://support.apple.com/en-us/102238) with Done in the top bar.
- A confirmation is for [what cannot be undone](https://www.nngroup.com/articles/confirmation-dialog/), so only the
  lost topo lines are asked about. Material leaves a
  [snackbar with an action](https://m3.material.io/components/snackbar/guidelines) until it is used; ours goes after 10
  seconds, as in the PWA.
- Decided: a button at the bottom that names the destination (`apps/native/.claude/rules/forms.md`).

## A button over a long list, or a footer that ends it

- Apple: controls [float above the content](https://developer.apple.com/design/human-interface-guidelines/materials),
  which scrolls on beneath them. Under them goes a
  [scroll edge effect](https://developer.apple.com/design/human-interface-guidelines/layout), not a solid ground.
- Material: an [extended FAB](https://m3.material.io/components/extended-fab/guidelines) stays over long scrolling
  content, with one or two words. Of the [toolbars](https://m3.material.io/components/toolbars/guidelines), the floating
  one is for actions of the page and the docked one for those of the whole app.
- NN/g on [sticky headers](https://www.nngroup.com/articles/sticky-headers/) (web): small, and not see-through, which is
  hard to read. Nothing found there on buttons at the bottom.
- Seen in App Store pictures: Apple Reminders has a floating add button over its list, Instagram a floating tab bar.
  Neither shows a wide button with words.
- Decided: a solid button that floats, over a fade to the page's color. Under a text the fade is opaque.
