# Spec Delta

## ADDED Requirements

### Requirement: A form brings a refused field into view

When a form is refused for another reason than a conflict, or its action is pressed while a required field is empty, the form SHALL bring the first field that failed into view, together with what is wrong with it. A field that is typed in SHALL take the focus, and the keyboard SHALL NOT cover its error. On the iPhone and the iPad this SHALL hold for every kind of field and from any place in the form. With reduced motion the form SHALL jump there without an animation.

#### Scenario: The first field, from the end of the form

- **WHEN** a person on an iPhone changes the name to one that is taken, scrolls to the last field and saves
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

- **WHEN** a person taps another field right after a refusal on an iPhone
- **THEN** that field keeps the focus and stays in view

#### Scenario: Android

- **WHEN** a field that is typed in is refused while it is out of view on an Android phone
- **THEN** the form scrolls back to it, as before

### Requirement: A dialog tells only what no field can show

On the iPhone and the iPad no dialog SHALL name a field that is refused or missing. Where such a field takes no focus, a screen reader SHALL read out the field and what is wrong with it. A refusal that belongs to no field of the page SHALL show in a dialog. A conflict with another person's change is no refusal in this sense and SHALL keep its own message.

#### Scenario: A field without a keyboard

- **WHEN** a grade, a rating, a date or a location is refused while it is out of view on an iPhone
- **THEN** the form scrolls to it, and VoiceOver reads out its name and what is wrong with it

#### Scenario: No field to blame

- **WHEN** a save is refused for a reason that belongs to no field of the page
- **THEN** a dialog says so
