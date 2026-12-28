# guidebook/native-route-page-ascents Specification

## Purpose

What the route page in the app shows of a route's ascents and grade opinions, and when it shows none of them.

## Requirements

### Requirement: Preview of the ascents

A route's page in the app SHALL show the reader's latest ascent and the three newest of the others, and a way to all of them.

#### Scenario: Own and others' ascents

- **WHEN** the reader logged the route twice and five others climbed it
- **THEN** the page shows the reader's latest ascent, three of the others and "See all 7 ascents"

#### Scenario: Nobody climbed it

- **WHEN** every ascent of the region is on the device and the route has none
- **THEN** the page says that there are no ascents yet

### Requirement: Grade opinions

A route's page in the app SHALL show how many climbers gave each grade, one vote per ascent with a grade, and the grade the route was
created with.

#### Scenario: An ascent without a grade

- **WHEN** an ascent gives no grade
- **THEN** it does not count as a vote

### Requirement: No claim from a part of the ascents

The page SHALL NOT show ascents or votes as complete while the device does not have everybody's.

#### Scenario: Offline before the first download

- **WHEN** the device is offline and has not downloaded the region's ascents
- **THEN** both sections say so, and show no count, chart or "no ascents yet"
