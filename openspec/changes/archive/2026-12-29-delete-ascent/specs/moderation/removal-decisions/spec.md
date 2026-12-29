# Spec Delta

## MODIFIED Requirements

### Requirement: Removing someone else's content is either tidying up or a rule-breaking removal

When a region admin deletes an area, block, route, topo, ascent, media file or comment created by another member, they SHALL choose tidying up or breaks the rules. A comment SHALL always be a rule-breaking removal. Deleting one's own content SHALL offer no choice. Until the native app has the removal form, deleting another member's ascent there SHALL offer no choice either and SHALL be tidying up.

#### Scenario: Tidying up

- **WHEN** an admin deletes another member's duplicate route as tidying up
- **THEN** the route is deleted, no moderation decision is recorded and nobody is notified

#### Scenario: Own leaf content

- **WHEN** an admin deletes their own ascent, media file or comment
- **THEN** no choice is offered and nobody is notified

#### Scenario: Own container

- **WHEN** an admin deletes an area, block, route or topo they created themselves
- **THEN** the choice is offered, because it may hold other members' content

#### Scenario: Choosing breaks the rules

- **WHEN** an admin chooses breaks the rules for another member's route
- **THEN** a removal form opens showing the route's content, the grounds, a reason field and who will be told, and nothing is deleted until it is submitted

#### Scenario: Nothing of anyone else's

- **WHEN** an admin chooses breaks the rules for content holding nothing created by another member
- **THEN** the removal is refused and nothing is deleted

#### Scenario: Tidying up someone's ascent

- **WHEN** an admin deletes another member's ascent as tidying up
- **THEN** the climber gets the existing notice that their ascent was deleted, and no moderation decision is recorded

#### Scenario: A member's ascent in the native app

- **WHEN** a region admin deletes a member's ascent in the native app and confirms
- **THEN** no choice was offered, the climber gets the existing notice that their ascent was deleted, and no moderation decision is recorded
