# Spec Delta

## ADDED Requirements

### Requirement: A form stands still behind what opens over it

When a sheet of a field, another sheet, a question dialog of the app or a page of the form opens over a form, the form SHALL NOT scroll to the field that is typed in, neither while it opens nor after it closes, on Android and on iOS. The keyboard SHALL close before it opens and SHALL stay closed afterwards, and what was typed SHALL be kept. At the end of a form, where the closing keyboard leaves less to scroll, the form MAY move to its end.

#### Scenario: Grade, with the keyboard open

- **WHEN** a person types in the name, scrolls until the name is out of view, taps the grade and closes its sheet
- **THEN** the grade stands where it was when they tapped it, the keyboard is closed, and the name holds what they typed

#### Scenario: Grade, with the keyboard closed

- **WHEN** a person closes the keyboard, scrolls to the grade, taps it and closes its sheet
- **THEN** the grade stands where it was when they tapped it, and no keyboard comes

#### Scenario: "How to rate"

- **WHEN** a person opens "How to rate" while the name is out of view and has the keyboard, and closes it
- **THEN** the row stands where it was when they tapped it

#### Scenario: A question

- **WHEN** a question dialog opens over a form with the keyboard open, and the person cancels it
- **THEN** the form stands where it was, and the keyboard stays closed

#### Scenario: A page of the form

- **WHEN** a person opens the tags from a form with the keyboard open and the name just out of view, and goes back
- **THEN** the row of the tags stands where it was when they tapped it, and the keyboard stays closed
