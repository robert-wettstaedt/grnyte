# Spec Delta

## ADDED Requirements

### Requirement: The roadmap's Status column follows the issue status

After the status of an open linked issue is settled, the sync SHALL set the roadmap project's Status column to the option of the same name, compared without regard to case, when the column shows another value or none. It SHALL leave the column alone when the issue is closed or its status could not be settled. When the column has no such option, the sync SHALL leave it alone and say so in its log.

#### Scenario: Column behind the issue

- **WHEN** an open linked issue's status is In progress and the column shows Todo
- **THEN** the sync sets the column to In Progress, and a dry run lists that write without making it

#### Scenario: Names differ only in case

- **WHEN** the issue's status is In progress and the column shows In Progress
- **THEN** the sync does not write the column

#### Scenario: Closed issue

- **WHEN** a linked issue is closed and the column shows Done
- **THEN** the sync does not write the column

#### Scenario: No option for the status

- **WHEN** the issue's status is In review and the column has no such option
- **THEN** the sync leaves the column alone and its log says the column was skipped

## MODIFIED Requirements

### Requirement: A status write never opens or closes an issue

The sync SHALL set only statuses that keep an issue open, and SHALL NOT set the status of a closed issue. When the repository offers no statuses, or none with the wanted name that keeps the issue open, the sync SHALL leave the status alone and say so in its log. A status that cannot be read or written SHALL NOT keep the comment, Worktree or Open tasks from being written.

#### Scenario: Archived before the merge

- **WHEN** a linked change is archived on its branch and the pull request is not merged
- **THEN** its issue shows In review and stays open

#### Scenario: Closed issue

- **WHEN** a linked issue is closed while a change that names it still has open tasks
- **THEN** the sync leaves its status alone, so the issue stays closed

#### Scenario: Statuses unavailable

- **WHEN** the repository offers no issue statuses
- **THEN** the sync still writes the comment, Worktree and Open tasks, and its log says the status was skipped

### Requirement: Project writes never undo the developer's edits

A follow-up issue named by a `[later]` item SHALL be added to the project only when it is missing and its body opens "follow-up to #". The project's own Status field SHALL be written only for an open issue that a change names, and a field SHALL be written only when its value differs.

#### Scenario: Follow-up already moved on

- **WHEN** a follow-up issue that no change names is already on the project with Status In Progress
- **THEN** the sync leaves its Status alone on every pass
