# Spec Delta

## MODIFIED Requirements

### Requirement: A dialog tells only what no field can show

On the iPhone and the iPad no dialog SHALL name a field that is refused or missing. Where such a field takes no focus, a screen reader SHALL read out the field and what is wrong with it. A refusal that belongs to no field of the page SHALL show in a dialog, except the one that a form is opened with, which SHALL show in the line above its fields. A conflict with another person's change is no refusal in this sense and SHALL keep its own message.

#### Scenario: A field without a keyboard

- **WHEN** a grade, a rating, a date or a location is refused while it is out of view on an iPhone
- **THEN** the form scrolls to it, and VoiceOver reads out its name and what is wrong with it

#### Scenario: No field to blame

- **WHEN** a save is refused for a reason that belongs to no field of the page
- **THEN** a dialog says so

#### Scenario: Opened with a refused write

- **WHEN** a person opens a form from the notice of a refused write
- **THEN** the form says why it was refused, no dialog opens by itself on either system, and a screen reader reads out a refused field that takes no focus
