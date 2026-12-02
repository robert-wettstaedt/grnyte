# Spec Delta

## Purpose

Operator scripts move an area into another region, split a region into one region per root area, and purge a region's
content. They carry every region-scoped row, refuse what they cannot carry, and leave the regions as the app would.

## ADDED Requirements

### Requirement: Every region-scoped table is handled or the run refuses

Before writing, each moving script SHALL compare the tables that carry a region with the tables it handles, and SHALL
refuse to start, naming them, when a table is unhandled or a handled one no longer carries a region. Reports, moderation
decisions and change markers SHALL be handled.

#### Scenario: Current schema

- **WHEN** an operator dry-runs a move or a split on a region of the current schema
- **THEN** the preflight passes the table check

#### Scenario: A new region-scoped table

- **WHEN** a table with a region is added and neither script handles it
- **THEN** both scripts refuse before writing and name the table

### Requirement: Open reports follow the content they name

An open report on content that moves SHALL move to the region the content moves to, so that region's admins see and
judge it. A move SHALL refuse, naming the report, while a moving report's reporter has no active membership in the
target region, and no operator setting overrides this: the target's admins would see a reporter who never reported
to them, and the reporter would lose sight of their own report.

#### Scenario: A reported route moves

- **WHEN** an area holding a route with an open report moves to another region
- **THEN** the report belongs to the target region, the target's admins see it in their queue and the source's no longer do

#### Scenario: The reporter is not a member of the target

- **WHEN** the reporter of a moving report is not an active member of the target region
- **THEN** the move refuses and names the report, even when the operator allows non-members for other rows

### Requirement: Moderation decisions follow the content they name

A moderation decision on content that moves SHALL move with it, so a reversal restores the content in the region it
now lives in. A decision whose content no longer exists SHALL keep its region.

#### Scenario: A removed comment's card moves

- **WHEN** an area moves whose event card carries a comment an admin removed
- **THEN** the decision belongs to the target region, and its admins can reverse it there

#### Scenario: A removed topo

- **WHEN** an area moves whose block had a topo removed by a decision
- **THEN** the decision keeps the source region

### Requirement: A split refuses to orphan open reports

A split SHALL refuse, naming them, while an open report names something no new region can hold: a root area it
dissolves, a comment it drops or copies into several regions, or content that no longer exists. An admin closes such
a report in the app first, so the reporter is told. Decisions left on the dissolved region SHALL lose their region
and stay readable to app admins.

#### Scenario: A report on a root area

- **WHEN** an operator splits a region and a member has an open report on one of its root areas
- **THEN** the preflight refuses and names the report, and nothing is written

#### Scenario: A report on content already deleted

- **WHEN** an operator splits a region holding an open report on a topo that was since deleted
- **THEN** the preflight refuses and names the report, and nothing is written

#### Scenario: A report on a comment under a profile change

- **WHEN** an operator splits a region and a member has an open report on a comment under another member's username change
- **THEN** the preflight refuses and names the report, since the split copies that comment into every new region

#### Scenario: A decision on a dissolved root area

- **WHEN** a split dissolves a root area that a decision removed content of
- **THEN** the decision survives with no region, and an attempt to reverse it answers that it is gone

### Requirement: Open apps learn about a split

A split SHALL move the change marker of every region it creates, so an app open during the split reloads its feed,
and the account marker of everyone whose notifications it moved or deleted, so their inbox and unread count reload.
The dissolved region SHALL leave no marker behind. A move SHALL move the markers of both regions.

#### Scenario: An app open during a split

- **WHEN** a member has the feed open while their region is split
- **THEN** the app reloads its feed and shows the events under the new regions without a manual reload

#### Scenario: An inbox open during a split

- **WHEN** a member with notifications in the region has their inbox open while it is split
- **THEN** the inbox and unread count reload without a manual reload

### Requirement: Region-level writers wait for a run

While a run reads or copies a region's settings, members or ownership, the app's writers of those SHALL wait for the
run to end instead of changing them under it. Content writes are not held, so a run still requires that nobody edits
the content it moves.

#### Scenario: A settings edit during a split

- **WHEN** an admin saves the region's tags while a split of that region is running
- **THEN** the save waits for the split to end, and the split's copies carry the settings as they were when it read them

### Requirement: Feed data is re-checked after a committed run

After a run commits, the script SHALL queue a re-check of the feed data of every region it changed: the source and
target of a move, every region a split creates. A dry run SHALL NOT queue one. If queueing fails, the run SHALL stay
committed and the script SHALL print the command to run by hand and exit with an error.

#### Scenario: A committed split

- **WHEN** a split commits
- **THEN** every new region's feed data is queued for a re-check

#### Scenario: The re-check cannot be queued

- **WHEN** queueing the re-check fails after a move commits
- **THEN** the move stays committed, the command to run is printed, and the script exits with an error

### Requirement: Purging a region keeps moderation decisions

Purging a region's content SHALL keep its moderation decisions. They SHALL keep their region while it exists, and lose
it when the purge also deletes the region.

#### Scenario: Purge keeping the region

- **WHEN** an operator purges a region's content and keeps the region
- **THEN** its decisions remain and its admins still see them

#### Scenario: Purge dropping the region

- **WHEN** an operator purges a region and deletes it
- **THEN** its decisions remain with no region
