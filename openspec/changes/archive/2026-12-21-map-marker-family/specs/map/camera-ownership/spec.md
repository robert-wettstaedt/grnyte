# camera-ownership Delta

## MODIFIED Requirements

### Requirement: Returning to an earlier history entry restores its camera

Returning to a history entry the reader had moved the camera on SHALL restore the camera that entry
had when they left it, and SHALL transfer ownership to the reader, because a remembered camera is a
framing they established themselves rather than one belonging to an entity or to their location.

This applies to an entry that has no framing of its own. Where the entry being returned to is an
entity's own screen, that entity's framing SHALL win over the remembered camera: a reader going back
to a thing expects to see the thing, and the entity is the more specific answer to where to point.

Going back from an entity's detail to the map it lies over only closes the detail. It SHALL leave the camera where it
is, like the detail's close control, and SHALL NOT restore the camera from before the detail opened.

#### Scenario: Going back restores the camera

- **WHEN** the reader moves the camera on a screen with no entity of its own, navigates forward to
  a screen other than a detail over the map, and then goes back to it
- **THEN** the camera SHALL be restored to where they left it on that entry

#### Scenario: Going back to an entity frames the entity

- **WHEN** the reader moves the camera while an entity's detail is open, navigates forward, and then
  goes back to that entity
- **THEN** the camera SHALL frame the entity rather than restoring the moved camera

#### Scenario: A restored camera is not then taken over

- **WHEN** a camera is restored by going back and a location fix arrives afterwards
- **THEN** the camera SHALL NOT move

#### Scenario: Going back closes a detail without moving the map

- **WHEN** the reader taps a marker, the map slides to keep it visible, and the reader goes back with the browser or
  the phone
- **THEN** the detail SHALL close and the camera SHALL stay where it is

#### Scenario: The kept view is the one remembered

- **WHEN** the reader goes back from a detail, the camera stays, and they then open another screen and go back to the map
- **THEN** the camera SHALL be where it was when they left the map, not where it was before the detail opened

## REMOVED Requirements

### Requirement: Framing a point never reduces the scale

**Reason**: It also covered selecting a marker on the map, which no longer frames it.

**Migration**: "Framing a location never reduces the scale" below keeps the rule for everything else; `map/markers`
says how a tap moves the map.

## ADDED Requirements

### Requirement: Framing a location never reduces the scale

Framing a single location SHALL bring that location into view at a scale at which nearby blocks are
shown. It SHALL NOT leave the reader looking at a view so wide that nothing around the location is
identifiable.

It SHALL NOT reduce the scale. A reader already looking more closely than that SHALL keep the scale
they had, and SHALL keep it however much closer it is. This SHALL hold for every framing of a single
location, whoever asked for it: asking to be located, opening a block's or parking spot's detail from
outside the map, such as a list or a link, and asking for the open entity to be shown on the map.

Selecting something by tapping it on the map is not a framing. It SHALL transfer ownership, but the camera
SHALL move only as far as needed to keep the selection visible, as `map/markers` describes, and SHALL NOT
zoom in.

A framing that restores a scale the reader established themselves is not covered by this and SHALL
land on that exact scale, because the scale is part of what is being restored. This covers returning to an earlier history entry, except going back
from a detail to the map it lies over, and a surface whose view is driven by an explicit framing of its own such
as a location picker or a static preview.

Framing an area SHALL keep setting its scale from the extent of what it contains, because a scale
floor there would refuse to show the area.

#### Scenario: Locating from a wide view moves in

- **WHEN** the reader asks to be located while looking at a view wider than the scale at which blocks
  are shown
- **THEN** the camera SHALL move to their position and the scale SHALL increase to at least the scale
  at which blocks are shown

#### Scenario: Locating from a close view keeps the scale

- **WHEN** the reader asks to be located while already looking closely
- **THEN** the camera SHALL move to their position and the scale SHALL NOT change

#### Scenario: Opening a block from a list in a close view keeps the scale

- **WHEN** the reader is looking more closely than the scale a block is framed at and opens another
  block from a list
- **THEN** the camera SHALL move to that block and the scale SHALL NOT change

#### Scenario: Opening a block from a list in a wide view moves in

- **WHEN** the reader is looking at a view wider than the scale a block is framed at and opens a
  block from a list
- **THEN** the camera SHALL move to that block and the scale SHALL increase to the scale a block is
  framed at

#### Scenario: Showing the open entity keeps a closer scale

- **WHEN** the reader has moved the map by hand while looking closely, and asks for the open entity to
  be shown
- **THEN** the camera SHALL frame the entity and the scale SHALL NOT change

#### Scenario: A remembered scale is restored exactly

- **WHEN** the reader returns from another screen to a history entry whose remembered camera is wider than the view
  they are looking at now
- **THEN** the camera SHALL be restored to the remembered scale, including reducing the scale to reach
  it

#### Scenario: Framing an area still shows the whole area

- **WHEN** the reader opens an area from a list or a link whose blocks span more than the view they are looking at
- **THEN** the camera SHALL show all of those blocks, reducing the scale as far as that needs

#### Scenario: Tapping a visible marker leaves the camera still

- **WHEN** the reader taps a block's marker that the detail surface will not cover
- **THEN** ownership SHALL transfer to that block and the camera SHALL NOT move

#### Scenario: Closing a tapped selection leaves the camera

- **WHEN** a tap has moved the camera and the reader closes the detail with its close control
- **THEN** the camera SHALL stay where it is
