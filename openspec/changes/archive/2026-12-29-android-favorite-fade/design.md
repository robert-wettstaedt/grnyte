# Design

## Context

`TileButton.android.tsx` draws Favorite as Compose's `ToggleButton`. A tile without a word is too narrow for that button's fixed padding, so `ActionTile.android.tsx` lays
`TileFace` (icon, word, number) over it in a second host that takes no press and is hidden from TalkBack. Favorite has its word where it is the row's first
action: on an area, and on a route or block without a location. There the face is inside the button. `TileIcon.android.tsx` holds the outlined and the filled icon and shows one
of them. See `proposal.md` for the why and for the options that were ruled out.

Reads and writes stay as they are: favorites are a synced stream read from the device, saving is the existing `saveFavorite` write. No schema change.

## Goals / Non-Goals

**Goals:** ground and face start in the same frame and run on one curve; the edge never shows two shapes; TalkBack finds what it finds today.

**Non-Goals:** a shared component for fading buttons. Favorite is the only button of the action row that switches. The map's locate button (`RoundButton.android.tsx`) is a toggle
too, of another kind, and not part of this.

## Decisions

The new files stand in a folder of their own, `tile/switching/`, because `tile/` holds six modules and may hold seven.

### 1. The ground is a React Native view inside the toggle

`switching/TileGround.android.tsx` (create) puts an `Animated.View` with a Reanimated color transition into an `RNHostView`, as `GradeChip.android.tsx` does. Compose's `Surface`
clips its content to the button's shape while that moves, so the ground follows the corners by itself, and the ripple is drawn over it.

The toggle gets one child, a Compose `Box`. It holds the ground, and on a tile with its word the transparent face of decision 2, which gives the box its width. Without a word the box fills the slot that
the padding leaves. That slot is much smaller than the button. With `matchContents`, `RNHostView` takes the size of its child whatever the slot (`requiredSize`), centered
sideways and from the slot's top. The child is therefore larger than any tile, and `offset` moves it up by part of its height. `matchParentSize`, which works in a `Box` only, keeps the ground from
widening the box.

The toggle keeps its own colors as they are, which change at once underneath. At rest both are the same, so nothing shows at the antialiased edge or before the
view is there.

Under TalkBack's resting finger, Compose hands the touch to a hosted view and forgets the button around it. The ground therefore carries the button's label and lets the touch in
(`box-none`, not `none`); TalkBack then climbs from it to the button, and says the button's own name. Without the label the button stays silent, which a test on the phone showed.

Alternative: two toggles, one fading over the other. The one that takes no press would not follow the pressed shape, and one that enters starts with its final corners.

### 2. Two faces take turns over the toggle

`switching/SwitchingFace.android.tsx` (create) holds two `TileFace`s, off and on, each in the `Animated.View` of `switching/FadingFace.android.tsx` (create), whose opacity goes to 1 or 0 with the same transition. It
takes the place of the overlay in `ActionTile`, now for every tile that switches. With both in React Native, ground and faces run on one clock; Compose would start its part
later (seen on the grade, about 0.2 s).

A tile with its word keeps a `TileFace` with transparent ink inside the toggle: it gives the button its width and TalkBack its words. TalkBack does not see the
overlay, so it still finds one button. That face always has the outlined icon, which is as wide as the filled one: Compose loads a changed icon anew and shows nothing meanwhile. For the same reason both faces of
the overlay stay mounted, each with its own icon, and `TileIcon.android.tsx` no longer has to hold two.

### 3. The hidden face shows what a press would give

At rest the hidden face already has the number that the next press brings: one more while Favorite is off, one less while it is on. A press then only changes the opacities. Compose draws a changed number
some frames after React Native, so a face that got its number with the press would change it in the middle of the fade. Where the number is not known, `count` is absent, and neither face shows one.
Before, both callers passed 0 for that, which reads as "nobody yet".

The button grows from its leading edge. Its host is wider some frames before Compose draws the wider button, and centered in it the button would hop.

### 4. One curve, from Material

`switching/fade.ts` (create) gives the transition: 150 ms with Reanimated's `cubicBezier(0.31, 0.94, 0.34, 1)`, Material's curve for "expressive fast effects", or 0 ms when the app's own
`useReducedMotion()` (`src/loading/reducedMotion.ts`) says so. A Reanimated transition that is reversed halfway starts from the present value.

### 5. What goes, and what is tested

The overlay's code in `ActionTile`, the second icon in `TileIcon` and the choice of face in `TileButton` go before the new parts come. The one rule
a Node test can hold is the hidden face's number (`switching/counts.ts`). The other parts are views, and native components have no runner here: their proof is the recording.

## Risks / Trade-offs

- [The large view inside the toggle is cut off or takes the press] → Read from the sources, neither happens; the first task tries it on the phone. If it is cut off, the plan comes back to the owner.
- [Two hosts lie over a tile with its word, whose width Compose decides] → They fill the tile's view, which follows the button's host. A recording shows whether they lag.
- [At half time both icons are half visible] → 150 ms, and both share their outline.
