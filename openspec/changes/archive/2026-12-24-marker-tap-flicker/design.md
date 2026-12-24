# Design

## Context

See proposal.md for the motivation. `markerLayers` in `pointLayers.tsx` draws every marker and dot from the `points`
source and filters the open place out through `othersIn` and `openAmong` from `bands.ts`. `SelectedMarker` draws the
open place from its own source, above every marker layer, about a third larger and on a ring. Measured on an iOS
simulator at 60 frames a second, before the change: on a tap the plain marker is gone within one frame and the
selected one fades in over about 0.3 s, as MapLibre fades every new symbol; on a close one frame shows no marker,
until the general layer has laid its tiles out again. A ring image that loads late (`useSettled` lays the layer out
again after 300 ms) would lengthen the first gap.

## Goals / Non-Goals

**Goals:**

- No frame without the marker, on a tap and on a close, on iOS and Android.
- Less code, and no new filter on the marker layers when a place opens.

**Non-Goals:**

- A faster ring. The ring may still fade in over its 0.3 s; the marker under it bridges them.
- The open place's name and outline, which keep leaving their general layers.

## Decisions

- **The marker and the dot stay in the general layers, always.** The steady filter of `markerLayers` becomes the band
  alone, plus the turn while a new set of places fades in. The selected marker has the same centre, is larger and
  opaque, and sits above, so it covers the plain one. Alternatives: keeping the marker only until the ring has
  settled needs a second timer and still changes the filter twice; switching MapLibre's fade off is a setting of the
  whole map, and leaves the blink on closing and a ring image that loads late; a ring-only layer over the unchanged marker needs a
  new image and cannot make the marker larger.
- **The fading layers draw the open place too.** While a new set of places is laid out or fades (`isWaiting`), the
  steady layers leave its fresh places to the fading layers. A marker tapped in that time, or an open place whose
  count a filter changes, has a ring image that is not loaded yet, so a fading layer without the open place would
  leave the same gap. With it, `markerLayers` needs no `open` at all.
- **The open place draws as the map draws it now.** Opening an area under a filter brings back all its blocks, which
  moves its marker and changes its count. Until that set shows, the plain marker is the old one, so `MarkerLayers`
  takes the ring, name and outline from the drawn set (`asDrawn` in `features.ts`, which `openIn` used already) and
  they change together with the plain marker.
- **The steady filter moves to `bands.ts` as a pure function**, beside `othersIn`, so that the node tests reach it:
  `pointLayers.tsx` cannot be loaded there. `othersIn` stays for the names and outlines.

## Risks / Trade-offs

- [While an area's or sector's marker fades with the zoom, the selected one is translucent too, so the smaller plain
  marker shows inside the ring for that quarter of a zoom level, also at rest] → Seen on the simulator and left to
  the owner to judge; hiding the plain one there needs the timer the first decision avoids.
- [A selected area or sector shows further out than its plain marker] → Unchanged: the plain one is out of range
  there and the selected one draws alone.
- [The name of the open place may blink the same way] → Checked in the recording; a finding goes to the issue, not
  into this change.
