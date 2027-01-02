# Spec Delta

## MODIFIED Requirements

### Requirement: The profile says why no ascents show

While the ascents may still come, the profile SHALL show placeholders for them. When the person has logged nothing it SHALL say so
and lead to Explore, and what the profile lists apart from the logbook SHALL follow below it. When the ascents are not on the
device and there is no connection it SHALL say that, and after a failed read it SHALL offer to try again. The name and the numbers
SHALL stay above each of these.

#### Scenario: A new person

- **WHEN** a person who has logged nothing opens their profile on a synced device
- **THEN** it invites them to log their first ascent, and the button leads to Explore

#### Scenario: A new person with first ascents

- **WHEN** a person who has logged nothing and is linked to a first ascensionist with routes opens their profile
- **THEN** the invitation shows with the section "First ascents" below it

#### Scenario: Offline before the first full sync

- **WHEN** the connection is lost before the ascents have arrived
- **THEN** the profile says that they are not downloaded, and does not say that there are none
