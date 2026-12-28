# guidebook/native-route-page Specification

## Purpose

What a route's page in the app shows from its block to its first ascent, how it is reached, and how its neighbours on the block follow.

## Requirements

### Requirement: A route has a page in the app

A link to a route and a route in the search results SHALL open its page on the tab that shows. The page SHALL name the route, its grade and
rating in the header, say what the route and its block are, and show its block, its best topo, what can be done with it, its tags, description and first ascent. A part the route
does not have SHALL be left out.

#### Scenario: A link while the feed shows

- **WHEN** the reader opens a link to a route while the Feed tab shows
- **THEN** the page SHALL open on the Feed tab, and back SHALL lead to the feed

#### Scenario: More than one region

- **WHEN** the reader is a member of two regions
- **THEN** the block's row SHALL name the region too
- **AND** a reader of one region SHALL see no region there

#### Scenario: A route that is gone

- **WHEN** the device has synced and does not hold the route
- **THEN** the page SHALL say that it is gone

### Requirement: The page leads on

The page SHALL lead to the previous and next route of the block, to the ascent form, to the block and to the topo viewer with this route
marked.

#### Scenario: Next, then back

- **WHEN** the reader goes to the next route twice and then back
- **THEN** they SHALL be where they came from, not on the first route

### Requirement: A step shows which way it went

A step to the previous or next route SHALL move the content the way the step goes, while the bars stay in place. The page SHALL then stand
at its top.

#### Scenario: Next

- **WHEN** the reader goes to the next route
- **THEN** the old content SHALL fade out upwards and the new one SHALL come in from below

#### Scenario: Previous

- **WHEN** the reader goes to the previous route
- **THEN** both SHALL move downwards

#### Scenario: From a scrolled page

- **WHEN** the reader has scrolled down and goes to the next route
- **THEN** the old content SHALL leave from where it was seen, without a jump

#### Scenario: Reduced motion

- **WHEN** the device asks for reduced motion
- **THEN** the two contents SHALL only fade
