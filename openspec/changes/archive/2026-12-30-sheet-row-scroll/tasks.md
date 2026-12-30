# Tasks

Paths are under `apps/native/src/`.

## 1. Sheets

- [x] 1.1 Modify `forms/fields/tapped/sheet/useSheet.test.ts`, first and seen red: `show` closes the keyboard. The mock of `react-native` gets a
      `Keyboard`. Then modify `forms/fields/tapped/sheet/useSheet.ts`. Verify: green.
- [x] 1.2 Modify `ui/sheet/Sheet.tsx`: its opening effect closes the keyboard before `snapToIndex`. It has no component test, so it is
      verified by 3.1 and 3.2 with "How to rate".

## 2. Questions

- [x] 2.1 Create `ui/confirm/confirm.test.ts`, first and seen red: `confirm` closes the keyboard before it asks. Then modify
      `ui/confirm/confirm.ts`. Verify: green.
- [x] 2.2 Modify `forms/useLeaveGuard.ts`: take out its own `Keyboard.dismiss()` and the comment on it. Verify: leaving a changed form with the
      keyboard open, on both systems: the keyboard does not come back when the question closes.
- [x] 2.3 On the Android phone, "Use current location" in the form of a block, with the keyboard open and the name out of view (largest text): once
      with the access reset, once with the location switched off. Only if the form moves or the keyboard comes back, modify
      `blocks/form/location/section/useCurrentSpot.ts` as the design says. Verify: the row stays. The phone's settings go back to what they were.

## 3. Check it

- [x] 3.1 Android phone, name focused and out of view, keyboard open and closed before the tap. In the form of a route: grade, rating, "How to
      rate" and the description. In the story `Refused`: number, menu and required date. In the form of a block, with the location access denied
      and the largest text: the question for its settings. The grade with the largest text and with the phone on
      its side. A recording, with reduced motion too.
- [x] 3.2 iPhone, the same rows in the same places, and the question for the settings of the location in the form of a block. A recording, with
      reduced motion too. If the required date moves or raises the keyboard, it goes under `## Discovered` with what was seen.
- [x] 3.3 TalkBack, and the accessibility tree on the iPhone: after the grade is opened from the row with the keyboard open, the reader is in the
      sheet, and after closing it is not on the name.
- [x] 3.4 Modify `apps/native/AGENTS.md` and the entries "Sheet" and "Confirm step" of `ui/README.md`: they close the keyboard first, and a sheet
      that is a route does not. Texts: no new key.
- [x] 3.5 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`, and `expo export` for
      both systems.

## Discovered

- [x] [blocks-PR] The iPhone's form also moves after "Tags" with the name just out of view, and after "First ascensionists" with the year just
      under the keyboard, found in the review. Create `forms/fields/page/useOpenStep.test.ts`, first and seen red, then modify
      `forms/fields/page/useOpenStep.ts`. Verify: both cases on the iPhone.
- [ ] [later] #1942 The iPhone's calendar of a required date brings the keyboard back, seen in the story `Refused`; no form of the app has the case
