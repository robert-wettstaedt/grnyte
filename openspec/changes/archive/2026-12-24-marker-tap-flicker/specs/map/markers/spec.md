# Spec Delta

## ADDED Requirements

### Requirement: A marker stays in view while its selection changes

A marker that is in view SHALL stay in view, at the same place, from the moment it is selected until its selected
form is drawn, and from the moment the selection ends until its plain form is drawn. No frame between the two SHALL
show the map without that marker.

The name under the marker of a block or a parking spot SHALL stay in view the same way. On the native map, the name
of such a place, once open, SHALL therefore start as far from the marker as its plain name does. The name of an area or
a sector MAY fade in at its new place, and no name SHALL show twice while it does.

#### Scenario: Tapping a block's marker

- **WHEN** a reader taps a block's marker on the map
- **THEN** every frame from the tap until the ring shows SHALL show the marker

#### Scenario: Closing an open place

- **WHEN** a reader closes an open block whose marker is in view
- **THEN** every frame from the close until the ring is gone SHALL show the marker

#### Scenario: Tapping a marker that is fading in

- **WHEN** a filter or a search brings new markers onto the map and a reader taps one while it fades in
- **THEN** the marker SHALL stay in view until the ring shows

#### Scenario: Tapping a crowded block's dot

- **WHEN** a reader taps the dot of a block that has no room for its marker
- **THEN** the dot SHALL stay in view until the selected full marker covers it

#### Scenario: Tapping a marker with its name under it

- **WHEN** a reader taps a block's marker whose name shows under it, closes it, or taps another marker
- **THEN** every frame SHALL show that name once, at the same place
