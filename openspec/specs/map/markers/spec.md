# map/markers Specification

## Purpose

Defines how every map in the app draws areas, sectors, blocks and parking spots: one marker family, the
shapes of areas and sectors, how they change across zoom, labels and their collision priority, selection,
tap targets and dark mode. The web and native apps follow the same rules. A tier is one level of the
map's hierarchy as it shows across zoom: areas (in a crowded region, one with too many areas to show at once
zoomed out, its top level and its usual areas are two tiers), sectors, blocks.

## Requirements

### Requirement: One marker family, the same on every map

Every marker SHALL be a solid shape with a contrasting outline: a circle, or for parking a rounded square. Each kind SHALL look the same on every map that shows
it: the explore map, the reorder map, the location pickers and the map thumbnails in feed cards.

#### Scenario: A block on the explore map and in a feed card

- **WHEN** a reader sees a block on the explore map and the same block's move in a feed card thumbnail
- **THEN** both SHALL show the same solid circle with the same outline

### Requirement: Each kind has its own marker

- An area or sector marker SHALL show its route count inside a ring of its routes' grade distribution, in the
  app's grade colours.
- A block marker SHALL be smaller than an area or sector marker, a solid circle carrying no grade colour, with its
  route count inside: dark with a white count in both themes.
- A parking marker SHALL be a blue rounded square with a white "P", like the road sign, about as large as a
  block marker.

#### Scenario: Area and block markers side by side

- **WHEN** a sector marker and a block marker are on screen together
- **THEN** the sector marker SHALL be larger and carry the grade ring, and the block marker SHALL carry no
  grade colour

#### Scenario: A block on the reorder map

- **WHEN** a contributor reorders an area's blocks
- **THEN** each block SHALL show as the block marker, carrying its position in the order in place of its route
  count, and the parking spot as the parking marker

### Requirement: A block marker shows what is known about the block

A block whose location is estimated SHALL show "?" in place of its route count. A block without routes and
with a known location SHALL show "0", in a marker as large as any other block's.

#### Scenario: An estimated block

- **WHEN** a block's location is marked as estimated
- **THEN** its marker SHALL show "?" and no route count

#### Scenario: A block without routes

- **WHEN** a block with a known location has no routes
- **THEN** its marker SHALL show "0" at the same size as its neighbours' markers

### Requirement: A state is a style of its kind's marker

A marker that stands for a state, such as a block's place before a move or a removed block in a feed card,
SHALL be that kind's marker in a state style, never a different shape.

#### Scenario: A moved block in a feed card

- **WHEN** a feed card shows a block's place before and after a move
- **THEN** both places SHALL be block markers, the earlier one in its "before" style

### Requirement: Areas and sectors draw as the hull of their blocks

An area or sector SHALL draw as the padded convex hull of its located blocks: the smallest convex shape
around them, widened by a margin, never the rectangle around them. One located block SHALL draw as a circle
around it and two as a capsule. Every hull SHALL use one neutral tint, the same for every area and sector, so
colour on the map stands for grade only. A hull SHALL be the same shape on the web and the native app for
the same blocks.

The margin SHALL be a fixed distance on the ground, so an outline scales exactly with the map and never shrinks or grows
against it during a zoom. It SHALL be wider for an area than for a sector, and wider still for an area that holds other
areas, so no outline touches the outlines inside it. From the zoom where block names show it SHALL clear the
block markers inside it. Zoomed further out, markers keep their size and MAY touch or cover it.

#### Scenario: An L-shaped crag

- **WHEN** an area's blocks lie along an L
- **THEN** its shape SHALL hug the L's outer edge and SHALL NOT fill the empty corner a rectangle would cover

#### Scenario: An area with one block

- **WHEN** an area has a single located block
- **THEN** it SHALL draw as a circle around that block

#### Scenario: Zooming across a tier

- **WHEN** a reader zooms in or out, also across a zoom where a tier swaps
- **THEN** every outline SHALL keep its place on the ground

#### Scenario: Blocks at the edge of their sector

- **WHEN** a sector's block names show
- **THEN** its outline SHALL NOT touch their markers, and its area's outline SHALL NOT touch the sector's

#### Scenario: Adding a block among the others

- **WHEN** a block is added inside the convex hull of an area's existing blocks
- **THEN** the area's shape SHALL NOT change

### Requirement: Zooming in keeps the parent's boundary

Each tier SHALL be in full view from the zoom where it shows today, and its tint and markers SHALL NOT show more than
a quarter of a zoom level before it. Zooming in, an area or sector whose children take over SHALL keep its outline at every closer zoom,
while its tint, marker and grade ring fade out over the quarter of a zoom level before that; the children's tint and
markers SHALL fade in over the same span. No change between tiers SHALL be a hard swap.

An outline says which blocks belong together. An area or sector whose blocks all sit on one spot SHALL therefore lose its
outline together with its tint, unless it is selected.

#### Scenario: Two neighbouring areas at block zoom

- **WHEN** a reader zooms in until two neighbouring areas' blocks show
- **THEN** both areas' outlines SHALL stay drawn, untinted, with each area's name inside its outline where it
  does not collide with a higher-priority label, so the reader can tell which blocks belong to which area

#### Scenario: A sector with a single block

- **WHEN** a reader zooms in until the only block of a sector shows
- **THEN** no outline SHALL draw around it, until the reader opens that sector

#### Scenario: Crossing into sector zoom

- **WHEN** a reader zooms from area zoom into sector zoom
- **THEN** the area's tint and donut SHALL fade out while its outline stays, and the sectors' tint and donuts
  SHALL fade in where their faint outlines already were

#### Scenario: Just below sector zoom

- **WHEN** a reader looks at an area one zoom level before its sectors take over
- **THEN** the area's donut SHALL show in full and no sector donut SHALL show

#### Scenario: Resting on the zoom where blocks show

- **WHEN** the map rests exactly on the zoom where blocks show
- **THEN** the blocks SHALL show in full and their sectors' donuts SHALL be gone

### Requirement: The next tier down shows one tier early

The next tier down SHALL show one tier before it comes into full view, faint, in its own shape, without a
label and without taking taps: sectors as thin outlines while their area is in full view, blocks as small dots
from sector zoom while their sector is in full view. A sector with no area above it SHALL stay in full view at
every zoom until its blocks show. A crowded region follows the same rule from its own tiers, so its blocks
preview only once its sectors are in full view.

#### Scenario: Faint blocks at sector zoom

- **WHEN** a reader looks at a sector at sector zoom and taps one of its faint block dots
- **THEN** the dots SHALL show no count and no label, no full block marker SHALL show, and the tap SHALL open the
  sector

### Requirement: Only what is in full view takes a tap

An area or sector SHALL take a tap anywhere inside its shape, or on its marker, only while it is in full
view. A block or parking marker SHALL take taps once in full view. A faint preview or an outline whose tint has
faded SHALL take no taps, so a tap there acts on what lies under it in full view, or on nothing. While a parent
hands over to its children, taps SHALL pass from it to them halfway through, never to both or to neither. Names
are the exception below.

#### Scenario: Tapping empty map at block zoom

- **WHEN** a reader at block zoom taps inside an area's outline, away from any marker
- **THEN** nothing SHALL open

#### Scenario: Tapping inside a sector at sector zoom

- **WHEN** a reader at sector zoom taps inside a sector's shape, away from its marker
- **THEN** the sector SHALL open, not the area around it

### Requirement: Tapping a name opens what it names

Tapping a name SHALL open its area, sector, block or parking spot at every zoom the name shows, an area's or sector's
also once its marker has handed over. A marker drawn under the finger SHALL win over a name, and a name over a marker that only its
larger tap area reaches.

#### Scenario: Tapping a sector's name at block zoom

- **WHEN** a reader at block zoom, with part of a sector outside the view, taps the sector's name
- **THEN** the sector SHALL open and the map SHALL zoom out until its whole outline shows

### Requirement: A tap moves the map only to keep the selection visible

When a tap on the map selects something, whatever its kind and whichever part was tapped, the map SHALL move only as
far as needed to show it in the part of the map that neither the detail sheet nor other controls cover, together with
the sheet's opening. A block or parking spot needs its selected marker and name visible, an area or sector its whole
outline. The map SHALL zoom out only where an outline does not fit, and a tap SHALL never zoom in. Closing the sheet, also by going back, SHALL leave the map where it is. Opening something from outside the map, such as a list or a link, is not covered here.

#### Scenario: The sheet would cover the tapped marker

- **WHEN** a reader taps a block low on the screen, where the detail sheet will open
- **THEN** the map SHALL slide until the marker is clear of the sheet, at the same zoom

#### Scenario: The tapped marker stays visible

- **WHEN** a reader taps a full marker or a dot that the sheet will not cover
- **THEN** it SHALL be selected and the map SHALL stay still

#### Scenario: An area whose outline fits beside the sheet

- **WHEN** a reader taps an area's marker and its whole outline shows above the sheet
- **THEN** the map SHALL stay still

### Requirement: A parent's marker draws above its children

Where markers overlap, a selected marker SHALL draw on top, then area, sector, parking and block markers, in
that order. A faint preview SHALL draw below every marker.

#### Scenario: Blocks under their sector's marker

- **WHEN** a sector's marker lies over its blocks, as faint dots or while they take over
- **THEN** the sector's marker SHALL cover them until it has faded out

### Requirement: Labels sit below their marker and give way by priority

Every label SHALL be text with a contrasting halo, centred below its marker, in one style for every kind, and
never uppercase. Where the outline of its own area or sector would run through a label, the label SHALL start past it. An area's name MAY be larger than a block's. When labels collide, the lower-priority label
SHALL hide, in this order from highest: the selected marker, parking, blocks, sectors, areas. A label SHALL
NOT draw over another marker or a crowded block's dot, except the selected marker's label, which SHALL draw on top of
them, and the names below that always show; a faint preview is not a marker for this rule. Markers SHALL
NOT hide to make room for labels. A block's name SHALL show from zoom 15 on, one level after its marker, and a selected block's as soon as blocks are in full view. A parking
spot's label SHALL be the word the app uses for parking.

Every area and sector SHALL have a zoom where its name can be read: through the last zoom level before its children take over, its name SHALL show
whatever it covers, above the markers. There it SHALL sit below, above, right or left of its marker, on the side where it covers
the least, names counting more than markers, and not where it would start far from its marker; a selected one keeps its
place, then the area or sector with more routes chooses first.

#### Scenario: Two block labels collide

- **WHEN** two blocks sit close enough that their labels overlap
- **THEN** one label SHALL hide and both block markers SHALL stay drawn

#### Scenario: A label next to another marker

- **WHEN** the label of a block that is not selected would cover a neighbouring block's marker
- **THEN** the label SHALL hide and both markers SHALL stay drawn

#### Scenario: Close sectors just before their blocks show

- **WHEN** several sectors sit so close that their markers overlap, and the reader is one zoom level before block zoom
- **THEN** every sector's name SHALL show, each on the side of its marker with the most room

#### Scenario: Zooming in to close sectors

- **WHEN** the reader zooms in by any means and the map comes to rest one zoom level before block zoom, then at block zoom
- **THEN** every sector's name SHALL show at the first rest, and at the second none SHALL cover a block's marker

#### Scenario: Close sectors further out

- **WHEN** the same sectors show two zoom levels before block zoom
- **THEN** a name that would cover a marker or a higher-priority name SHALL hide

#### Scenario: An area name under a block label

- **WHEN** an area's name label overlaps a block's label at block zoom
- **THEN** the area's name SHALL hide and the block's label SHALL show

### Requirement: Crowded blocks draw as dots until they have room

On a map that shows a region's blocks by zoom, a block in full view SHALL draw as a small solid dot, without count or name, while its marker would overlap the
marker of a block with priority over it in the same region: one with more routes, or as many and winning the tie. From the zoom where it is clear of all of them it SHALL draw
as a full marker, swapping over like a tier. That zoom SHALL depend on the blocks alone, so panning never changes a
marker, and from zoom 20 every block SHALL draw as a full marker. Full markers SHALL draw above dots. A block's count
SHALL be part of its marker, so whatever covers the marker covers the count. The map SHALL NOT cluster blocks.

A dot SHALL take taps. Where a tap's 44-point area holds a dot, and no full marker or name lies under the finger, the
marker or dot whose centre is closest to the finger SHALL take the tap. Tapping a dot SHALL open its block. A selected block SHALL draw as a full marker at every zoom where
blocks are in full view.
A map that shows chosen blocks at every zoom, such as the reorder map or a feed thumbnail, SHALL draw no dots.

#### Scenario: A dense sector at block zoom

- **WHEN** two blocks sit so close that their markers would overlap, one with nine routes and one with two
- **THEN** the block with nine routes SHALL draw as a full marker and the other as a dot

#### Scenario: Close blocks with the same number of routes

- **WHEN** two such blocks have equally many routes
- **THEN** the one with an exact location SHALL be the full marker, and where that is equal too, the one created first

#### Scenario: Zooming in on a dense sector

- **WHEN** the reader zooms in until both markers fit side by side
- **THEN** the dot SHALL have become a full marker with its count

#### Scenario: Tapping a dot among close blocks

- **WHEN** a reader taps two dots that lie within one tap area, closer to one of them
- **THEN** that block SHALL open, drawn as a selected full marker

### Requirement: Selection is a state of the same marker

The selected block's or parking spot's marker SHALL stay its kind's shape, drawn about a third larger with a
ring of that shape in the app's primary colour, above every other marker, and its label SHALL always show. A selected area or
sector SHALL also draw its outline in the primary colour, and SHALL show in full at every zoom before its children take
over, because the tap itself may zoom out to fit it. The selected marker SHALL NOT change shape.

#### Scenario: Opening a block among neighbours

- **WHEN** a reader opens a block whose marker overlaps its neighbours'
- **THEN** its marker SHALL draw larger, ringed in the primary colour, above the neighbours, with its label
  shown and readable even where it collides with their markers

#### Scenario: Opening an area

- **WHEN** a reader opens an area
- **THEN** its outline SHALL draw in the primary colour

### Requirement: Every marker is easy to tap

Every marker that takes taps SHALL take them across an area of at least 44 by 44 points (web: CSS pixels)
around its centre, whatever its drawn size. Where tap areas overlap, the marker drawn on top SHALL take the
tap, unless a dot is among them.

#### Scenario: Tapping a small block marker

- **WHEN** a reader taps 15 points from the centre of a block marker drawn 24 points wide
- **THEN** that block SHALL open

### Requirement: Markers stay readable in dark mode

In dark mode, no marker SHALL have a white outline: it reads as a heavy ring there. A block SHALL be slate with a
hairline in a lighter slate, and a parking marker blue with a hairline in a lighter blue. The grade ring of an area or
sector SHALL be its edge. A selected marker SHALL sit directly on its selection ring. Hull outlines SHALL be one light
line. Every marker and hull outline SHALL carry a soft dark shadow, so that it also shows on a light relief. Label
halos SHALL switch to dark with light text. A region's own layers (relief, aerial photos) SHALL keep their full
brightness. Light mode SHALL keep the white outline without a shadow.

#### Scenario: Dark mode

- **WHEN** a reader in dark mode looks at a sector at block zoom
- **THEN** the block markers SHALL be slate with white counts and a thin lighter edge, the sector's outline SHALL be
  light, and the labels SHALL be light text on a dark halo

#### Scenario: A relief layer in dark mode

- **WHEN** a reader in dark mode turns on a light relief layer
- **THEN** the relief SHALL draw as bright as in light mode, and every marker and outline SHALL stand out from it by its fill or its shadow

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
