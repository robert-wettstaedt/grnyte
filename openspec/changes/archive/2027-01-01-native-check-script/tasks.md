# Tasks

## 1. Sheet

- [x] 1.1 Create `scripts/nativeCheckSheet.test.ts`: the 16 variants in their order, and a sheet from made-up pictures with every tile in its place, cropped, labelled and at most 2000 pixels wide. See it fail.
- [x] 1.2 Create `apps/native/scripts/check-sheet.mjs` with the variants and the sheet, until 1.1 passes. Name both scripts as entries in `.fallowrc.jsonc`, beside `splash.mjs`.
- [x] 1.3 Add the iPhone to it: start, open, set, wait, picture, restore. Verify on a simulator: 8 pictures, each in its variant and language, a wrong `--words` stops with an error, and the simulator is back to light and portrait.
  - Apply note: For a story id, ready needs the word and the story's `title/name` from Storybook's bar: Storybook reopens the last story when a link is lost. Verify with another story open before the start, here and in 1.4.
  - Apply note: The word of the other language is an error only after the 90 seconds.
- [x] 1.4 Add the Android phone to it. Ask for the phone, then `phone.sh take`. Verify on the phone the same way, and that it
      stops when another app is in front and before the take.
  - Apply note: Restart the app after a change of language, as on iOS: Storybook does not mount the layout that follows the system.

## 2. Single steps

- [x] 2.1 Add to the test: a recorded, made-up screen tree becomes one line per element, and a text with no or two matches gives no tap. See it fail.
- [x] 2.2 Create `apps/native/scripts/phone-tap.mjs`. Verify on the phone: "Favorite" switches and the printed state says so.

## 3. Comparison

- [x] 3.1 Weigh the numbers of the earlier check of #1325 in `design.md` with the prices there.
- [x] 3.2 Write the four faults and the answer key outside the repo, apply the faults to the working tree, and see each on a device.
- [x] 3.3 Run the check by hand, then with the scripts, then take the faults out again and see `git diff` clean over `apps/native/src`. Then
      `phone.sh return`, and say that the phone and the simulator are free.
  - Apply note: Note the app's language before the run by hand and check it before the return.
  - Apply note: Read both reports, and check reported faults that were not seeded on the device, before `phone.sh return`.
- [x] 3.4 Count both runs and the build cost, compare the reports with the answer key, and write the comparison with a recommendation for #1955.
  - Apply note: The 60 % leave the tap step out. `phone-tap` is kept only when neither its requests nor its images rise and one of them falls.

## 4. Checks

- [x] 4.1 Decided: keep the sheet script, drop `phone-tap`. Delete it with its tests, move the phone helpers into the sheet script, and name the script in `/grnyte-verify-native`.
- [x] 4.2 Run the sheet once more on a simulator and the phone.
- [x] 4.3 Run prettier, eslint and the test over the touched paths, `npm run lint:unused`, `lint:duplication`, `lint:health`, and the gate. No screen of the app changes, so there is no drive at 375x667 and 1280x800. No tsconfig covers the script or the root test, so there is no typecheck.
