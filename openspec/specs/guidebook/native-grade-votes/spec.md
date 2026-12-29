# guidebook/native-grade-votes Specification

## Purpose

How the native app shows the grades climbers gave a route, next to the grade it started with.

## Requirements

### Requirement: The app shows how climbers graded a route

The app SHALL show the votes of a route as one bar per grade of the reader's scale, from the lowest to the highest grade that got a vote,
with the number of votes above and the grade below each bar as far as they have room. Grades that read the same in that scale SHALL share a bar. A grade between them without
votes SHALL keep an empty place. There SHALL be at least five places, as far as the scale has them, with the voted grades in the middle.

#### Scenario: A gap between two grades

- **WHEN** climbers voted 6A, 6A+, 6B and 6C
- **THEN** 6B+ SHALL keep an empty place between 6B and 6C

#### Scenario: Two grades with one name

- **WHEN** a reader with the V scale opens a route with votes for 6A and 6A+
- **THEN** both SHALL count toward one V3

#### Scenario: One vote

- **WHEN** the only vote is for 6B
- **THEN** its bar SHALL stand between the empty places of 6A, 6A+, 6B+ and 6C

#### Scenario: No room for every grade

- **WHEN** there are more bars than grades that fit below them, and none is selected
- **THEN** the grade with the most votes SHALL stand there, with the lowest and the highest one where they have room and evenly spaced ones between

#### Scenario: No room for every number

- **WHEN** the widest number has no room between two bars
- **THEN** only the bars with a grade below them SHALL have a number

### Requirement: A bar can be selected

A tap on a bar SHALL select it, dim the others and show its grade and votes in the heading. A second tap SHALL clear it. An empty
place SHALL stand for its nearest bar. A finger that slides sideways over the bars SHALL select the one it is lifted from. A screen reader
SHALL hear the grade, the votes and whether the bar is selected, and SHALL skip empty places.

#### Scenario: Tap on a bar

- **WHEN** the reader taps the bar of 6A+ with four votes
- **THEN** the heading SHALL show 6A+ and four votes, and the other bars SHALL be dimmed

#### Scenario: Tap again

- **WHEN** the reader taps the selected bar
- **THEN** all bars SHALL be at full strength and the heading SHALL show the number of all votes

#### Scenario: A grade without room

- **WHEN** the selected bar has no grade below it
- **THEN** its grade SHALL appear there, and grades too close to it SHALL give way

#### Scenario: Slide over the bars

- **WHEN** the reader slides from 6A to 6B and lifts the finger
- **THEN** 6B SHALL be selected and the heading SHALL show its votes
