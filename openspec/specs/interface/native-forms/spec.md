# interface/native-forms Specification

## Purpose

TBD - created by archiving change native-form-title. Update Purpose after archive.

## Requirements

### Requirement: The top bar names the form

A form that the native app opens as a modal SHALL show its title in its top bar, and the title SHALL stay there while the fields scroll. A form SHALL show its title once. Where the text size or a narrow window leaves the bar on Android no room for the title, the title SHALL stand above the fields instead, where it can wrap. A line that says more about the form, such as the route an ascent is logged on, SHALL stand above the fields.

#### Scenario: Scrolled to the last field

- **WHEN** a person scrolls a form down to its last field
- **THEN** the top bar still shows the form's title

#### Scenario: Large text on an Android phone

- **WHEN** the text is so large or the window so narrow that the title does not fit between the close button and the action
- **THEN** the whole title stands above the fields and the bar does not show a cut one

#### Scenario: Route not found

- **WHEN** the ascent form is opened for a route that is not there
- **THEN** the bar names the form and "Route not found" stands below it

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

### Requirement: The action that saves is a checkmark

In the top bar of a form, and of a page that edits one of its values, the action that keeps what was entered SHALL be a checkmark on Android as on iOS, never a word. A screen reader SHALL read out the action's word. While the form saves, the button SHALL keep its size and show that it works. In German and in English, the title of every form SHALL be readable in full on a phone 360 dp wide.

#### Scenario: German on a narrow phone

- **WHEN** a person opens a form in German on an Android phone 360 dp wide, at the default text size
- **THEN** the whole title can be read, and a filled button with a checkmark stands at the end of the bar

#### Scenario: TalkBack

- **WHEN** TalkBack reaches the checkmark of the form that edits a route
- **THEN** it reads out "Save" and that it is a button

#### Scenario: Saving

- **WHEN** a person presses the checkmark and the save takes a moment
- **THEN** a spinner takes the checkmark's place, the button keeps its size, and another press does nothing
