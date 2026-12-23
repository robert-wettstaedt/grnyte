## MODIFIED Requirements

### Requirement: Returning to an earlier history entry restores its camera

Returning to a history entry the reader had moved the camera on SHALL restore the camera that entry
had when they left it, and SHALL transfer ownership to the reader, because a remembered camera is a
framing they established themselves rather than one belonging to an entity or to their location.

This applies to an entry that has no framing of its own. Where the entry being returned to is an
entity's own screen, that entity's framing SHALL win over the remembered camera: a reader going back
to a thing expects to see the thing, and the entity is the more specific answer to where to point.

In the native app, going back from one place to another inside the place's sheet or panel SHALL restore the camera the
earlier place had, and SHALL transfer ownership to the reader.

Going back from an entity's detail to the map it lies over only closes the detail. It SHALL leave the camera where it
is, like the detail's close control, and SHALL NOT restore the camera from before the detail opened.

#### Scenario: Going back restores the camera

- **WHEN** the reader moves the camera on a screen with no entity of its own, navigates forward to
  a screen other than a detail over the map, and then goes back to it
- **THEN** the camera SHALL be restored to where they left it on that entry

#### Scenario: Going back to an entity frames the entity

- **WHEN** the reader moves the camera in the web app while an entity's detail is open, navigates forward, and then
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

#### Scenario: Going back to a place in the app's sheet

- **WHEN** the reader moves the map in the native app while an area is open, opens a block from its list, and goes back
- **THEN** the area SHALL show and the camera SHALL be where the reader had left it
