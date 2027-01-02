# guidebook/native-area-page Specification

## Purpose

TBD - created by archiving change native-area-screen. Update Purpose after archive.

## Requirements

### Requirement: An area's page in the native app shows its description

The open area or sector SHALL show its description below the row of its parent, cut after a few lines with a control
that opens it in place. A place without a description SHALL show no such section.

#### Scenario: A long description

- **WHEN** a person opens a sector whose description is longer than a few lines
- **THEN** the text is cut, "Show more" stands below it, and a press shows all of it and "Show less"

#### Scenario: A link to a place in a description

- **WHEN** the description names a sector as a link and the person presses it
- **THEN** that sector opens in the sheet

#### Scenario: A link to a route in a description

- **WHEN** the description names a route as a link and the person presses it
- **THEN** the route's page opens as it does from a row of the sheet, and the way back leads to the place

#### Scenario: No description

- **WHEN** a person opens an area without a description
- **THEN** no heading and no text stand between its parent and its grades

### Requirement: An area's page in the native app shows its routes per grade

The open area or sector SHALL show one bar per grade of every route in it and in the areas below it, with the number
of graded routes and, where there are any, of ungraded ones. Choosing a bar SHALL show that grade and its number of
routes. A typed place without routes SHALL say so in the chart's place, and an area without a type SHALL have no such
section. The section SHALL be read from the device.

#### Scenario: Routes in areas below

- **WHEN** a person opens an area whose two sectors hold 10 and 14 graded routes and 3 ungraded ones
- **THEN** the bars count 24 routes, and the heading reads "24 routes graded" and "+3 ungraded"

#### Scenario: A bar is chosen

- **WHEN** the person taps the bar of a grade with 5 routes
- **THEN** the heading shows that grade's badge and "5 routes", and still "+3 ungraded"

#### Scenario: Only routes without a grade

- **WHEN** a person opens a sector whose 5 routes all lack a grade
- **THEN** the heading reads "0 routes graded" and "+5 ungraded", and no bars and no "No routes yet." show

#### Scenario: A drag up or down on the bars

- **WHEN** a finger moves up or down from the bars while the place is in the sheet
- **THEN** the list scrolls or the sheet moves, and no bar is chosen

#### Scenario: A slide in the sheet

- **WHEN** a finger slides sideways over the bars while the place is in the sheet
- **THEN** the bar under the finger is chosen and the sheet does not move

#### Scenario: Offline

- **WHEN** the device has no connection and the place is on the device
- **THEN** the section shows as it does with a connection

### Requirement: The list of an area's page says how many it holds

The heading above the areas or the blocks of the open place SHALL show their number. The heading above a block's
routes SHALL stay as it is.

#### Scenario: A sector's blocks

- **WHEN** a person opens a sector with 12 blocks
- **THEN** the heading above them reads "Blocks" and "12 blocks"

### Requirement: An area's page in the native app shows what mentions it and its last change

Below its list, the open area or sector SHALL list the areas, blocks and routes whose description mentions it, and
end with who last changed or created it and when. A mention SHALL open the place in the sheet, or the route's page.
Neither SHALL show before the device holds what makes it true.

#### Scenario: A mention

- **WHEN** a block's description mentions the open sector
- **THEN** the block stands under "Referenced by", and a press opens it in the sheet

#### Scenario: A place nobody changed

- **WHEN** an area has no event on the device
- **THEN** the last line names who created it and when

### Requirement: A link to a place in any description opens that place

Wherever the native app draws somebody's Markdown, a link to an area or a block SHALL show that place: in the sheet
when the link stands in the sheet, and on the map otherwise.

#### Scenario: On a route's page

- **WHEN** a route's description names a sector as a link and the person presses it
- **THEN** the map shows with that sector open
