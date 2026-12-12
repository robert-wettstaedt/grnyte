## MODIFIED Requirements

### Requirement: Personal records are deleted

Deleting an account SHALL delete the person's favorites, settings, push subscriptions, native app push registrations, app roles, region memberships, the notifications addressed to them, the feed events and notifications in which they are the subject, and the invitations they sent.

#### Scenario: A feed event about them

- **WHEN** a feed event says the person joined a region
- **THEN** that event and its comments are gone from every feed

#### Scenario: An ascent's card

- **WHEN** the person logged an ascent that others commented on
- **THEN** the ascent, its card and those comments are gone

#### Scenario: A pending invitation they sent

- **WHEN** the person invited someone who has not accepted yet
- **THEN** the invitation no longer works

#### Scenario: Their phone

- **WHEN** a person deletes their account while the app is installed on their phone
- **THEN** the phone receives no further pushes for them
