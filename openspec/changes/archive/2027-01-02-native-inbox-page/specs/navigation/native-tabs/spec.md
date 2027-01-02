## ADDED Requirements

### Requirement: The Feed tab shows a dot for unread notifications

While the reader has unread notifications and another tab is open, the Feed tab SHALL show a dot, never a number. It SHALL
show none while Feed is open, where the bell has the count. No tab SHALL move or change its width for it, and a screen
reader on Android SHALL hear the count with the tab's name.

#### Scenario: Unread while on Explore

- **WHEN** a reader with unread notifications is on Explore
- **THEN** the Feed tab shows a dot

#### Scenario: Opening Feed

- **WHEN** that reader opens Feed
- **THEN** the dot is gone and the bell in the header shows the count
