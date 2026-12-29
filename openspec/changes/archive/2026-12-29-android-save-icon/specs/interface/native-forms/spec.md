# interface/native-forms Delta

## ADDED Requirements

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
