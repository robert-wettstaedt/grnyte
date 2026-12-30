# Spec Delta

## MODIFIED Requirements

### Requirement: A form brings a refused field into view

When a form is refused for another reason than a conflict, or its action is pressed while a required field is empty, the form SHALL bring the first field that failed into view, together with what is wrong with it. This SHALL hold for every kind of field and from any place in the form, on Android as on iOS. A field that is typed in on the form's own page SHALL take the focus, and the keyboard SHALL NOT cover its error. With reduced motion the form SHALL jump there without an animation.

#### Scenario: The first field, from the end of the form

- **WHEN** a person changes the name to one that is taken, scrolls to the last field and saves
- **THEN** the form scrolls back to the name, its error stands below it, the name has the focus, and no dialog comes

#### Scenario: The last field, from the top

- **WHEN** the last field of a form is refused while the person is at the top
- **THEN** the form scrolls down to it, and its error stays above the keyboard

#### Scenario: Refused twice

- **WHEN** a person scrolls away from the refused field and saves again without changing it
- **THEN** the form scrolls back to it again

#### Scenario: Already in view

- **WHEN** the refused field and its error are in view already
- **THEN** the form does not scroll for it

#### Scenario: Another field tapped right away

- **WHEN** a person taps another field right after a refusal
- **THEN** that field keeps the focus and stays in view

#### Scenario: Android

- **WHEN** a field of any kind is refused while it is out of view on an Android phone
- **THEN** the form scrolls back to it, and no dialog comes

#### Scenario: Higher than the page

- **WHEN** a refused field is higher than what the page shows at once, such as an ascent's type in the largest text on an Android phone on its side
- **THEN** the form scrolls to the end of the field, where its error stands

#### Scenario: A number with minus and plus

- **WHEN** a save refuses a number that is set in its sheet
- **THEN** the form scrolls to it, and it takes no focus

### Requirement: A dialog tells only what no field can show

No dialog SHALL name a field that is refused or missing. Where such a field takes no focus, a screen reader SHALL read out the field and what is wrong with it. A refusal that belongs to no field of the page SHALL show in a dialog, except the one that a form is opened with, which SHALL show in the line above its fields. A conflict with another person's change is no refusal in this sense and SHALL keep its own message.

#### Scenario: A field without a keyboard

- **WHEN** a grade, a rating, a date or a location is refused while it is out of view
- **THEN** the form scrolls to it, and the screen reader reads out its name and what is wrong with it

#### Scenario: An empty ascent on Android

- **WHEN** a person opens the form to log an ascent on an Android phone and presses save at once
- **THEN** the ascent's type is red and says that it is required, no dialog comes, and TalkBack says the field and its error once

#### Scenario: No field to blame

- **WHEN** a save is refused for a reason that belongs to no field of the page
- **THEN** a dialog says so

#### Scenario: Opened with a refused write

- **WHEN** a person opens a form from the notice of a refused write
- **THEN** the form says why it was refused, no dialog opens by itself on either system, and a screen reader reads out a refused field that takes no focus
