# Spec Delta

## MODIFIED Requirements

### Requirement: A thread offline

Offline in a PowerSync build, a thread the device holds SHALL show its rows as of their last sync. A thread the device
does not hold SHALL show "no comments yet" when the event's synced comment count is 0, and the "Not downloaded"
notice when it is above 0. A thread whose event the device does not hold SHALL show the offline state. The member's
own comments waiting to upload SHALL show in every one of these but the last, and replace "no comments yet".

#### Scenario: A held thread

- **WHEN** a member opens, in airplane mode, a thread they opened online within the hour
- **THEN** it shows its comments

#### Scenario: Never opened, no comments

- **WHEN** a member opens, in airplane mode, the comment sheet of a feed card whose count is 0
- **THEN** it shows "no comments yet"

#### Scenario: Never opened, no comments, one posted offline

- **WHEN** a member posts a comment, in airplane mode, on a feed card whose count is 0
- **THEN** the sheet shows that comment with its "Not uploaded yet" mark, not "no comments yet"

#### Scenario: Never opened, with comments

- **WHEN** a member opens, in airplane mode, the comment sheet of a feed card with three comments they never opened
- **THEN** it shows the "Not downloaded" notice, and the button still shows the count

#### Scenario: An event not on the device

- **WHEN** a member opens, in airplane mode, the page of an old event the device does not hold
- **THEN** the thread shows the offline state, not an empty thread, and offers no composer

## ADDED Requirements

### Requirement: Posting offline in a thread not on the device

Offline in a PowerSync build, a member SHALL be able to comment in a thread the device does not hold, while the device holds its event. The thread SHALL keep its "Not downloaded" notice and show the member's own queued comments below it, with their mark. The card's comment count SHALL change only once the server's copy arrives. Once online, the thread SHALL sync and the member's comments SHALL take their place among the others.

#### Scenario: Commenting on a card never opened

- **WHEN** a member opens, in airplane mode, the comment sheet of a card with three comments they never opened, and posts a comment
- **THEN** the sheet shows the "Not downloaded" notice with the new comment below it, marked "Not uploaded yet", and the button still shows three

#### Scenario: Back online

- **WHEN** that member comes back online with the sheet open
- **THEN** the notice goes, the four comments show in order, the new one without its mark, and the button shows four
