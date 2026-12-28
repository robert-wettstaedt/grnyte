# Tasks

## 1. Return focus from the shared dialog

- [x] 1.1 In `Dialog.svelte.test.ts`, add a test with a list whose confirmed row disappears before the action resolves. Verify it fails on today's code for both reasons: a `derived_inert` warning is logged, and focus is on `body`.
- [x] 1.2 In the same file, add tests that Cancel returns focus to the trigger, also when the trigger never had focus (Safari does not focus a clicked button), and that a dialog opened without a trigger returns to what had focus before. Verify each fails once the matching line of 1.3 is taken out.
- [x] 1.3 In `Dialog.svelte`, set `restoreFocus={false}` and return focus in an effect that runs while the dialog is open. On opening, note the trigger (recorded from its own click), else the focused element, and what surrounds it. Out of a menu, go on from the button that opens the menu (`aria-controls`, which `Modal.svelte` sets for the shapes whose button it renders), with `main` as the last resort. Verify with `MoreMenu.svelte.test.ts` for the desktop panel, the desktop popover and the phone sheet. On closing, wait for the DOM to settle, then focus the first of these still on the page, without scrolling. A container needs `tabindex="-1"` for that and shows no focus ring (`app.css`). Leave focus alone if it has already moved to something outside the dialog, such as after a navigation. Focus that a panel below takes for itself when the dialog closes does not count as moved. Verify the tests of 1.1 and 1.2 pass.

## 2. Verification

- [x] 2.1 Drive the running app at 375x667 and 1280x800, in Chrome and Firefox: delete an ascent from a route's ascents list, once as the only own ascent and once with another one left. Verify the console shows no `derived_inert`, focus is not on `body`, and Tab continues in the list. Revert the test data.
- [x] 2.2 Drive one confirm step of each other shape: opened from a menu (Cancel), opened without a trigger (tag removal: Cancel, and confirm on a tag added for it), and inside the media viewer (Cancel). Verify focus ends on the page or in the viewer. The server-backed steps (report queue, decision list) use the same dialog and have no open entry in the dev data, so only the tests of 1.1 and 1.2 cover them. Record a fault in a component listed under Non-goals with `npm run issues:followup`.
- [x] 2.3 Run prettier, eslint, the `browser` vitest project, typecheck, `lint:duplication`, `lint:unused` and `lint:health` over the touched paths. Verify all pass.

## Discovered

- [later] #1684 On phones, a confirm step opened inside a bottom sheet is hidden behind it. It was so before this change.
- [later] #1685 On desktops, closing the Filter panel on Explore drops focus to the page body. It was so before this change.
