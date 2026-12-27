# guidebook/native-grade-votes Specification

## Purpose

How the native app shows the grades climbers gave a route, next to the grade it started with.

## Requirements

### Requirement: The app shows how climbers graded a route

The app SHALL show the votes of a route as one bar per grade of the reader's scale, from the lowest to the highest grade that got a vote,
with the number of votes and the grade at each bar. Grades that read the same in that scale SHALL share a bar. A grade between them without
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

- **WHEN** there are more bars than grades that fit below them
- **THEN** evenly spaced grades SHALL stand there, always with the one that has the most votes

### Requirement: A bar can be selected

A tap on a bar SHALL select it, dim the others and show its grade and votes in the heading. A second tap SHALL clear it. A screen reader
SHALL hear the grade, the votes and whether the bar is selected, and SHALL skip empty places.

#### Scenario: Tap on a bar

- **WHEN** the reader taps the bar of 6A+ with four votes
- **THEN** the heading SHALL show 6A+ and four votes, and the other bars SHALL be dimmed

#### Scenario: Tap again

- **WHEN** the reader taps the selected bar
- **THEN** all bars SHALL be at full strength and the heading SHALL show the number of all votes
