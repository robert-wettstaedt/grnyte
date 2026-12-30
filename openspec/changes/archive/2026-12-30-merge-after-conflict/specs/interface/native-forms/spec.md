# Spec Delta

## ADDED Requirements

### Requirement: An open edit form takes over what others changed after a conflict

After a save of an open edit form of an area, a block, a route or an ascent was refused because somebody else changed a field first, the native form SHALL take over the server's copy of the row as soon as the device has it. A field the person did not change SHALL show the row's value. A route's tags and first ascensionists SHALL show the row's list with only the person's own additions and removals applied. While no save was refused for a conflict, the form SHALL NOT change a value by itself.

#### Scenario: Description and tag beside a conflict in the grade

- **WHEN** a maintainer has changed a route's grade and added a tag, another member has changed the grade and the description and added another tag, and the maintainer saves
- **THEN** the grade offers both versions, the description shows the other member's text, and the tags show both new tags

#### Scenario: First ascensionist

- **WHEN** the save is refused for the grade, and another member has added one first ascensionist and the maintainer another
- **THEN** the form shows both

#### Scenario: A form without lists

- **WHEN** the save of an area is refused for its name, and another member has changed its description too
- **THEN** the description shows the other member's text

#### Scenario: Nothing refused

- **WHEN** another member changes the description while the maintainer still types a name and has not saved
- **THEN** the form shows no change

### Requirement: Taking over keeps the person's own changes and everybody else's

When an open form takes over the server's copy, a field the person changed SHALL stay as it is, and a field with a choice between two versions SHALL keep its choice. The next save SHALL change nothing that somebody else changed and the person did not.

#### Scenario: Saved after that

- **WHEN** the maintainer then saves with their own grade
- **THEN** the route has the maintainer's grade, both tags and the other member's description

#### Scenario: Something was removed

- **WHEN** the other member has taken one tag off and the maintainer another, and the save is refused for the grade
- **THEN** the form shows neither tag, and the route has neither after the next save

#### Scenario: Changed by both but not named by the refusal

- **WHEN** the save was refused for the grade, and another member changes the description, which the maintainer has changed too, before the server's copy arrives
- **THEN** the form keeps the maintainer's description, and the next save is refused for it and offers both versions

### Requirement: A field that is being entered is not taken over

The form SHALL NOT take over a field while its page is open, its text has the focus, its sheet or Android's calendar is open, or the phone's position is on its way to it, and SHALL do so once that has ended. The other fields SHALL NOT wait for it.

#### Scenario: Tags page open

- **WHEN** the maintainer opens the tags right after a refused save, the server's copy with another member's tag arrives, and the maintainer chooses a tag and confirms
- **THEN** the form shows both tags, and the next save keeps both

#### Scenario: Description page open

- **WHEN** the maintainer is typing a description on its page while the server's copy with another member's description arrives, confirms and saves
- **THEN** the other member's description is not overwritten without a choice between both

#### Scenario: Position on its way

- **WHEN** the maintainer has asked for the phone's position and another member's location of the block arrives before it
- **THEN** the other member's location is not overwritten without a choice between both

#### Scenario: Date open in Android's calendar

- **WHEN** a climber has the calendar of an ascent's date open on Android, the server's copy with another date arrives, and the climber confirms a different day
- **THEN** the other date is not overwritten without a choice between both

#### Scenario: Typed back to the old value

- **WHEN** both have changed the name, the save was refused for another field only, and the maintainer deletes letters of their own name until it reads as it did at first
- **THEN** the text does not change while the field has the focus

#### Scenario: Name tapped again

- **WHEN** the save is refused for the grade, the maintainer taps the name before the server's copy arrives, and another member has changed the description
- **THEN** the description shows the other member's text without the maintainer leaving the name

#### Scenario: Left without a change of one's own

- **WHEN** a maintainer opens a refused edit, the form takes over what another member changed, and the maintainer leaves without a change
- **THEN** no question is asked

### Requirement: A value that is taken over changes visibly

A value that the form takes over SHALL change as the same field does when another version of it is chosen, and a field whose value stays SHALL NOT move or fade. An empty field without a choice SHALL read as every empty field does, not "None".

#### Scenario: New description

- **WHEN** the form takes over a new description
- **THEN** the old text fades out and the new one in, and the fields that did not change stay still

#### Scenario: Description removed

- **WHEN** the other member removed the description
- **THEN** its row shows no text, and not "None"
