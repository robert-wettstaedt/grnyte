# interface/native-forms Delta

## ADDED Requirements

### Requirement: An optional field is emptied in its sheet

The row of a grade, a rating, a number with minus and plus, and an optional date SHALL show only its value beside its name, or "Add" while it has none. Its last line SHALL stay: "Optional" with the field's hint, or what is wrong with it. A tap SHALL open a sheet with the field's control. While an optional field has a value its sheet SHALL offer "Clear", which empties the field and closes the sheet without a question.

#### Scenario: Cleared

- **WHEN** a person opens the sheet of a temperature of 12 °C and presses "Clear"
- **THEN** the sheet closes and the row reads "Add"

#### Scenario: Cleared while typing

- **WHEN** a person types a number in its sheet and presses "Clear" with the keyboard open
- **THEN** the field stays empty after the sheet has closed

#### Scenario: Nothing to clear

- **WHEN** a person opens the sheet of an empty grade
- **THEN** it offers no "Clear"

### Requirement: A field's sheet changes the field at once

Every change in the sheet SHALL count at once, and the sheet SHALL stay open until it is dismissed. Opening the sheet SHALL NOT change the field, except that an empty date without a conflict SHALL start on today, or on the last day that can be picked. A screen reader SHALL read the row as one control with the field's name and its value, or the word that stands for none.

#### Scenario: Opened and dismissed

- **WHEN** a person opens the sheet of an empty number and dismisses it
- **THEN** the field is still empty and the form counts as unchanged

#### Scenario: Empty date

- **WHEN** a person opens the sheet of an empty date
- **THEN** today is chosen, and "Clear" empties it again

### Requirement: Grades and numbers stand between minus and plus

In its sheet a grade or a number SHALL stand between minus and plus, which SHALL stay close to the value, SHALL NOT move when it changes and SHALL NOT be pressable at the end of the range. An empty number SHALL show a dash with its unit. A grade SHALL also be reachable from a list, and a number SHALL also be typed. The first press on an empty grade SHALL choose the grade that the form of an ascent shows for its route, and the middle one where there is no such grade.

#### Scenario: At the end of the range

- **WHEN** a number is at its highest value
- **THEN** plus cannot be pressed, on both systems

#### Scenario: A number of three digits

- **WHEN** the humidity is 100 %, at any text size
- **THEN** the sheet shows the whole number, and minus and plus stand where they stood at 5 %

#### Scenario: An empty opinion

- **WHEN** the form of an ascent shows 8A for its route and a person presses minus or plus on the empty grade
- **THEN** the grade is 8A

#### Scenario: A grade far away

- **WHEN** a person opens the list from the grade 5 and chooses 8A
- **THEN** the sheet and the row show 8A, and plus goes on from there

### Requirement: An empty version of a conflict is named

While a field with a sheet has a conflict, its row SHALL show the value of the chosen version, and "None" where that version is empty. The choice between both versions SHALL stay below the row and work without the sheet. "Clear" SHALL count as an edit of the person's own.

#### Scenario: Someone else removed the value

- **WHEN** the person chooses the version of someone who removed the grade
- **THEN** the row reads "None", and choosing the own version brings the own grade back

#### Scenario: Opened on an empty version

- **WHEN** the person is on the other version, whose date is empty, and opens and dismisses its sheet
- **THEN** both versions are unchanged

#### Scenario: Cleared on the other version

- **WHEN** the person is on the other version, which has a value, and clears the field
- **THEN** the empty value is the person's own version, and the other one can still be chosen

## MODIFIED Requirements

### Requirement: A form brings a refused field into view

When a form is refused for another reason than a conflict, or its action is pressed while a required field is empty, the form SHALL bring the first field that failed into view, together with what is wrong with it. A field that is typed in on the form's own page SHALL take the focus, and the keyboard SHALL NOT cover its error. On the iPhone and the iPad this SHALL hold for every kind of field and from any place in the form. With reduced motion the form SHALL jump there without an animation.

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

- **WHEN** a field that is typed in on the form's own page is refused while it is out of view on an Android phone
- **THEN** the form scrolls back to it, as before

#### Scenario: A number with minus and plus

- **WHEN** a save refuses a number that is set in its sheet
- **THEN** it takes no focus: the iPhone scrolls to it, and Android names it in the dialog
