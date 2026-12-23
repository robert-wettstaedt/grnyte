## Why

`Modal.mobile.svelte.test.ts` > `still closes on a click outside` fails at random in CI. The cause is in the app, not in the
test: a mobile sheet can open in a state in which it ignores clicks outside and Escape until it is closed another way.

`svelte-bottom-sheet` keeps a list of open sheets, and only the last one in it reacts to those two. A sheet that is closed,
which every sheet is while it mounts, takes itself off that list on a zero timer. `Modal.mobile.svelte` opens the sheet one
animation frame after it mounts. Usually the frame comes later. When it comes first, the timer takes the open sheet off.

Earlier fixes covered other failures around this sheet: timers and imports that outlive a test file. They do not touch this order.

## What Changes

- `Modal.mobile.svelte` opens the sheet only once a timer started from the library's `onclose` has fired. The library calls
  `onclose` right after it starts its own timer, so this one always fires later. A timer started in the frame would not do:
  a browser delays the library's timer, but not that one, when the sheet mounts from a chain of timers.
- A test puts the frame first on purpose.

## Impact

- A single sheet with a backdrop closes on a tap on it either way; for it only Escape was affected.
- In a stack, the sheet below counted as the top one: Escape, or a tap inside the upper sheet, closed the one below.
- The explore sheet does not close on outside clicks and is not touched.
- `skip_specs`: no specified behaviour changes; the sheet does what it was meant to do.
