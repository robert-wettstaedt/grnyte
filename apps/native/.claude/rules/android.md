---
paths:
  - 'src/**/*.android.ts'
  - 'src/**/*.android.tsx'
---

# Expo UI on Android

- Expo UI 58.2 `background` and `graphicsLayer` do not animate, whatever their `animationSpec`: each value arrives
  wrapped (`Dynamic`), so `ModifierRegistry.kt` never sees the animation. `GradeChip.android.tsx` and
  `TileGround.android.tsx` let a React Native view blend the color. Such a view inside a Compose button needs the
  button's label and `box-none`, or TalkBack's resting finger does not find the button. A color change counts as
  animated only once a recording shows it between two colors.
- `semantics({ contentDescription })` adds to a control's texts, which TalkBack reads too: say there only what they leave
  out (`before` of `fields/tags/selectable`).
- A slot of a Compose field (`TrailingIcon`) that is added later never shows: keep it, and change what is inside.
- After a new display density, texts, header bars and pages below the open one stay wrong until a restart: only library
  patches would fix them, and the change is too rare for that (#1808).
