# guidebook/native-route-page Specification

## Purpose

What a route's page in the app shows, how it is reached, how its neighbours on the block follow, and how its parts move when a list on it
changes.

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

### Requirement: The page's bar has the tab bar's place

The previous and next route and the ascent form SHALL be in one bar with the tab bar in a narrow or low window on iOS, and in its place on
Android. In a larger window on iOS, and beside Android's tabs at the side, the bar SHALL float at the bottom of the page.

#### Scenario: iPhone

- **WHEN** the reader opens a route on an iPhone
- **THEN** the bar SHALL be attached to the tab bar

#### Scenario: Scrolling down on an iPhone

- **WHEN** the reader scrolls down a long route page
- **THEN** the tab bar SHALL shrink, and beside it both steps and the ascent form SHALL stay in reach

#### Scenario: Another page after it

- **WHEN** the reader leaves the route page and scrolls the feed
- **THEN** the tab bar SHALL stay full, without the bar

#### Scenario: iPad

- **WHEN** the window is at least 600 pt wide and not low, from the start or because it grew
- **THEN** the bar SHALL float at the bottom of the page

#### Scenario: Android phone

- **WHEN** the reader opens a route on an Android phone
- **THEN** the toolbar SHALL take the place of the tab bar, which SHALL come back with the way back

#### Scenario: Android with the tabs at the side

- **WHEN** the window is wide enough for the tabs at the side
- **THEN** they SHALL stay, and the toolbar SHALL be at the bottom of the page

#### Scenario: A form or another page over the tabs

- **WHEN** the reader opens the ascent form or the topo viewer and closes it again
- **THEN** the bar SHALL be where it was

### Requirement: The parts below an ascent move together

When an ascent opens, closes or is deleted on a route's page, every part below it that stays on the page SHALL slide to its new place
in the same motion, and none SHALL jump there.

#### Scenario: An ascent opens

- **WHEN** a reader opens or closes an ascent on a route's page
- **THEN** "Grade opinions", the photos, "Referenced by" and the line about the last change slide together

#### Scenario: An ascent is deleted

- **WHEN** a reader deletes an ascent on a route's page
- **THEN** the parts below it slide up together

#### Scenario: The page loads

- **WHEN** the ascents or the photos of a route are still on their way
- **THEN** "Referenced by" and the line about the last change wait for them, and appear in their final place without a slide

#### Scenario: Reduced motion

- **WHEN** the device asks for reduced motion
- **THEN** every part is in its new place at once

### Requirement: A first ascent grows as far as the names around it

The names and the year of a first ascent on a route's page SHALL stop growing with the system's text size at the same factor as the
name of the block the route belongs to.

#### Scenario: The largest text

- **WHEN** a person with the system's largest text size opens a route with a first ascent
- **THEN** the climber's name SHALL not be larger than the block's name
