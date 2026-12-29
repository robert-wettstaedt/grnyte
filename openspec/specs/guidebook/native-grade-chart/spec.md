# guidebook/native-grade-chart Specification

## Purpose

How the native app draws counts per grade as bars, and how a bar is chosen.

## Requirements

### Requirement: Counts per grade are drawn as bars

The chart SHALL show one bar per grade of the reader's scale, from the lowest to the highest grade with a count, in the color of the grade.
A grade between them without a count SHALL keep an empty place. There SHALL be at least five places, as far as the scale has them, with the counted grades in the middle. The largest count SHALL fill the height, unless the chart's user names a
larger number for that.

#### Scenario: Hundreds of routes

- **WHEN** the largest count is 312
- **THEN** its bar SHALL fill the height, and a bar for 156 SHALL be half as high

#### Scenario: One grade

- **WHEN** only 6B has a count
- **THEN** its bar SHALL stand between the empty places of 6A, 6A+, 6B+ and 6C

#### Scenario: Two grades with one name

- **WHEN** a reader with the V scale chooses V3
- **THEN** the chart SHALL answer with both 6A and 6A+

### Requirement: Numbers and grades never overlap

The chart SHALL show the grade below every bar as long as the widest one has room at each. Otherwise it SHALL show the grade of the tallest bar, of several
equally tall ones each, then of the lowest and the highest grade with a count as far as they have room, and evenly spaced
ones between them, as far apart as the widest grade needs. It SHALL show the count above every bar as long as the widest one has room. Otherwise it SHALL show counts only at the bars that have their grade below,
and leave out one that would run into a taller bar beside it. A selected bar SHALL always show both, and only bars whose grade or count its own would touch SHALL give theirs up meanwhile.
The count of the selected bar SHALL lie in front of the bars beside it. A selected grade that has no count any more SHALL look as if nothing were selected.

#### Scenario: The whole scale on a phone

- **WHEN** the whole Font scale with counts of three digits is shown on a phone
- **AND** none is selected
- **THEN** the tallest bar, the lowest and the highest grade SHALL have their grade below them
- **AND** the grades between them SHALL be evenly spaced

#### Scenario: The tallest bar while another is selected

- **WHEN** the reader selects a bar whose grade has room beside that of the tallest bar
- **THEN** the tallest bar SHALL keep its grade and its count

#### Scenario: A bar between two grades

- **WHEN** the reader selects a bar without a grade below it
- **THEN** its count and its grade SHALL appear

#### Scenario: A wide count beside a taller bar

- **WHEN** a bar is lower than the one beside it and its count of three digits is wider than the space between them
- **THEN** the count SHALL be left out
- **AND** once the bar is selected, its count SHALL stand there in full, in front of the bar beside it

### Requirement: A thin bar can be chosen

A tap SHALL choose the bar at that place, or the nearest one with a count. A finger that slides sideways SHALL show the bar under it as selected
and SHALL choose it when it is lifted. A drag up or down SHALL scroll the page and choose nothing. A tap on the selected bar SHALL
clear the selection, and so SHALL a tap on an empty place whose nearest bar is the selected one. On the chart a slide SHALL win over a swipe that leaves the page.

#### Scenario: Slide to the right bar

- **WHEN** the reader touches the chart, slides to 6B+ and lifts the finger
- **THEN** 6B+ SHALL be chosen, once

#### Scenario: Tap on an empty place

- **WHEN** the reader taps the empty place of a grade next to a bar
- **THEN** that bar SHALL be chosen

#### Scenario: Tap beside the selected bar

- **WHEN** the nearest bar of an empty place is selected and the reader taps that place
- **THEN** nothing SHALL be selected

#### Scenario: Slide on a page that can go back

- **WHEN** the reader slides to the right on the chart of a page that a swipe would leave
- **THEN** a bar SHALL be chosen and the page SHALL stay

#### Scenario: Interrupted slide

- **WHEN** the system takes the touch away during a slide
- **THEN** the bar selected before SHALL be selected again

### Requirement: Bars are read out

A screen reader SHALL hear the grade, the count with its unit and whether the bar is selected, and SHALL skip empty places.

#### Scenario: A bar of routes

- **WHEN** the focus reaches the bar of 6A with 12 routes
- **THEN** the screen reader SHALL say "6A: 12 routes" and that it is a button

### Requirement: Changes are visible

When counts change, bars SHALL move to their new height, and grades that come or go SHALL fade while the others make room. With
reduced motion everything SHALL be in its new place at once.

#### Scenario: A route is added

- **WHEN** the count of a grade rises while the chart is shown
- **THEN** its bar SHALL grow from the height it had
