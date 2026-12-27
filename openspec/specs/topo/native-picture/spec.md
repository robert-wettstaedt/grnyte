# topo/native-picture Specification

## Purpose

How a page of the app shows a topo without zoom: one picture with the page's own line marked, which leads to the topo viewer.

## Requirements

### Requirement: A page shows a topo as one still picture

The app SHALL show a topo on a page as its photo with every route line of the shared path model over it, drawn as in the topo viewer. The
line the page is about SHALL keep its strength and the others SHALL be dimmed. The picture SHALL be one button that leads to the viewer,
and a screen reader SHALL hear it as one.

#### Scenario: The same topo in the viewer

- **WHEN** the picture and the viewer show the same topo
- **THEN** every line, hold and end marker SHALL lie at the same place on the photo

#### Scenario: Press

- **WHEN** the reader presses anywhere on the picture
- **THEN** the page SHALL be told to open the topo

### Requirement: The picture keeps its place

The picture SHALL have the photo's shape, SHALL be no wider than the page and no higher than 352. Its box SHALL be reserved before the photo
arrives when the photo's size is stored.

#### Scenario: An upright photo

- **WHEN** the photo would be higher than 352 at the page's width
- **THEN** the picture SHALL be 352 high, as wide as the photo's shape asks, and stand in the middle

#### Scenario: The photo arrives

- **WHEN** a photo with a stored size arrives
- **THEN** nothing on the page SHALL move

### Requirement: The lines do not need the photo

When the photo cannot be loaded and its size is stored, the lines SHALL still be drawn in the photo's shape. In every case the picture SHALL say whether the photo is missing
offline or is not available.

#### Scenario: Offline

- **WHEN** the reader is offline and the photo, whose size is stored, was never loaded
- **THEN** the lines SHALL be drawn on an empty ground with "Photo not available offline"

### Requirement: Reduced motion keeps the picture still

With the system's reduced motion setting the marked line and the photo SHALL appear without moving or fading.

#### Scenario: Reduced motion is on

- **WHEN** the picture appears
- **THEN** the marked line SHALL be whole at once
