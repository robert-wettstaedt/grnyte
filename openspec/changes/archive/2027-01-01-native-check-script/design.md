# Design

## What exists

- `/grnyte-verify-native` names the commands per platform. Nothing in the repo runs them together. In two of the earlier
  checks that were read for this plan, one reviewer wrote a sweep and a tile script of its own for one check and threw
  them away, and the other went step by step.
- `phone.sh take` and `return` save and restore the phone's display, font, rotation, night mode, screen reader settings and
  ports, but not the app's language. `take` leaves a state file on the phone that names the checkout holding it.
- The on-device Storybook opens a story by link (`rocks.grnyte.dev://?STORYBOOK_STORY_ID=<id>`). It names the open story in
  its bar.
- `sharp` is a dependency of the web app. `apps/native/scripts/splash.mjs` already borrows it.

## Options checked

| Option                 | Result                                                                                                                                                                       |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Simulator tool alone   | One request per step. That is the cost under trial. It has no Android.                                                                                                       |
| `simctl`, `idb`, `adb` | Used. `simctl` launches, opens links, sets the appearance and takes pictures. `idb ui rotate` turns the simulator, which `simctl` cannot. `adb` does all of it on the phone. |
| Maestro                | Not used. It puts its own driver app on the phone and the simulators and needs one flow file per check. It makes no sheet.                                                   |
| ImageMagick            | Not used. It is on one Mac and is in no package file; `sharp` is.                                                                                                            |
| Storybook in a browser | Not used. The components draw SwiftUI and Compose controls, which a browser does not have.                                                                                   |

## check-sheet

```sh
node apps/native/scripts/check-sheet.mjs <story id or path> --words <en>,<de> --metro <port> [--ios <udid>] [--android <serial>]  [--crop <0..1>] --out <folder>
```

- The order per platform is language, then orientation, then appearance, because a language costs a new start on iOS.
- `--words` names one text of the screen in each language, for the action row `Directions,Anfahrt`.
- **Ready** means that the accessibility tree holds the word of the language that was just set. This also proves that the
  language arrived: it is read again after every change of language, and the word of the other language is an error. The link is sent before the first look, because the start screen may hold the word too, and again every few seconds until then, because Storybook loses one that comes too early. No such word after 90 seconds is an error.
- **Arrived** means that a variant's picture differs from the variant before it and that two pictures in a row are the
  same. The status bar is left out of both, because its clock moves. After 20 seconds without that the picture is taken anyway and its label says
  `UNCHANGED` or `MOVING`. A landscape picture that is taller than wide is an error. Before a turn the new
  appearance settles first: Android takes a turn back that comes while the appearance changes.
- iPhone and Android run at the same time.
- Each picture is saved in full size. The sheet holds one row per platform and language, one column per orientation and
  appearance, is at most 2000 pixels wide, and `--crop` keeps only the upper part of a portrait picture.
- It prints the sheet's path and one line per variant, no more. At the end, after an error and when it is stopped, the simulator is back to light, portrait and the system's
  language. The phone gets back the app language that was read at the start, and `phone.sh return` does the rest.
- On Android it stops when the app is not in front, and does not start unless the phone's state file names this checkout.

## phone-tap

Tried and dropped: it tapped a control of the Android phone by its text and printed the new screen. In the comparison it
needed more requests and pictures than the steps by hand. The sheet script holds the few phone helpers it still needs.

## The comparison

- **Component:** `ActionRow`, story `Block`. It has words that differ in length between the languages, colors per
  appearance, a layout of its own per platform, and a width that depends on the window.
- **Earlier check:** the driving review of the same component (#1325), step by step on one simulator, up to the
  reviewer's report: 31 requests, 32 images, 188 thousand tokens written to the cache, 4.7 million read from it and
  32 thousand of output. It shows what such a check cost in practice. It had no Android and also hunted a bug in the
  layout engine, so it is not the main yardstick.
- **Control runs:** the same check today, once by hand and then once with the scripts. One fresh `drive-reviewer` each,
  the same brief, the same devices, the same model. The only difference is the paragraph that says how to take the
  variants and how to tap. Both briefs also ask for one tap on the phone: press "Favorite" and report the state before and
  after. The requests, images and tokens of that step are counted apart, so `phone-tap` gets an answer of its own. A second pair would cost about two more checks of that size, more than the trial is worth now.
- **Faults:** four visible faults are written into the working tree before the first run, each seen only in some variants. The briefs
  say nothing about them, forbid reading source and git, and ask for every fault seen. The answer key is written down
  before the first run. Reported faults that were not seeded are checked on the device and counted apart.
- **Counting:** from the session transcripts, per run: requests (once per message id, because a transcript repeats a request over several
  lines), images in tool results, tokens written to and read from the cache, output tokens, and minutes. The build cost of the scripts is
  counted apart, from this session.
- **Decided before the runs:** keep when the run with the scripts finds at least as many seeded faults as the run by hand and needs at
  most 60 % of its usage. Change when it is that cheap but misses a fault that a different sheet would show. Drop
  otherwise. `phone-tap` is kept when its step needs fewer requests or images than by hand and reports the right
  state, and dropped otherwise. Usage is weighted by the price of each token kind, relative to
  a plain input token: cache write 1.25, cache read 0.1, output 5.

## The shared phone

The skill says to use the phone once, after the code review. This trial departs from that on purpose: the phone is what it
measures, and emulators are not used here. The phone is asked for once, taken with `phone.sh take`, used for 1.4, 2.2 and
group 3 in one stretch, and returned with `phone.sh return`. The simulator is asked for the same way.

## Limits known now

One component and one run per side cannot show a rate of missed faults. A story has no data that arrives late, no
keyboard and no scrolling. The seeded faults are chosen by the author of the script.
