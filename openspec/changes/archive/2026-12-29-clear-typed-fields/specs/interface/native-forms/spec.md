# interface/native-forms Delta

## ADDED Requirements

### Requirement: An optional line of text has a cross

While an optional field with one line of text is typed in and holds text, it SHALL show a cross at its end. A press SHALL empty the field, and the field SHALL keep the focus and the keyboard. The cross SHALL NOT change the width of the text as it comes and goes. A required field and a password SHALL NOT have it.

#### Scenario: Name cleared

- **WHEN** a person types in a route's name and presses the cross
- **THEN** the field is empty, the cross is gone, and the keyboard is still open

#### Scenario: Not typed in

- **WHEN** a field with text does not have the focus
- **THEN** it shows no cross

#### Scenario: Refused year

- **WHEN** a year that was refused has the focus on Android
- **THEN** the cross stands in the place of the error icon, and the color and the text of the error stay

### Requirement: A page of a form is emptied from its bar

The page of a form on which a description, notes, tags or first ascensionists are edited SHALL offer "Clear" in its top bar, right before the checkmark, while it holds something. A press SHALL empty the whole page without a question. The form SHALL get the empty value on the checkmark only. "Clear" SHALL be a word on both systems.

#### Scenario: Cleared and confirmed

- **WHEN** a person presses "Clear" on the page of a description and then the checkmark
- **THEN** the form shows no description, and saving stores none

#### Scenario: Cleared and left

- **WHEN** a person presses "Clear", leaves the page another way and confirms that the change is dropped
- **THEN** the form still has the old description

#### Scenario: Typed again

- **WHEN** a person types after "Clear"
- **THEN** the page holds only the new text, and "Clear" is there again

#### Scenario: During a search

- **WHEN** a person presses "Clear" while they search for a first ascensionist
- **THEN** nobody is chosen anymore, and the search stays as it is

#### Scenario: Someone else added a tag

- **WHEN** a person clears a route's tags and saves, and someone else added a tag meanwhile
- **THEN** the tags the person saw are gone, and the other person's tag stays

### Requirement: An empty version of a text is named

While an optional description, name or year has a conflict and the chosen version is empty, a description's row SHALL read "None", and so SHALL a field with one line of text where the system shows a placeholder. An empty value SHALL count as a version of its own: clearing SHALL be an edit of the person's own unless the other version is empty too, and the version that is not shown SHALL stay to choose.

#### Scenario: Someone else removed the description

- **WHEN** the person chooses the version of someone who removed the description
- **THEN** the row reads "None", and choosing the own version brings the own text back

#### Scenario: Cleared on the other version

- **WHEN** the person is on the other version, which has a text, and clears the field
- **THEN** the empty text is the person's own version, and the other one can still be chosen

#### Scenario: Both versions empty

- **WHEN** someone else removed the text and the person clears their own
- **THEN** the other version is the chosen one, and choosing the own version brings the person's last text back

#### Scenario: Reduced motion

- **WHEN** the person chooses an empty version while the system reduces motion
- **THEN** the row reads "None", on Android without a fade

#### Scenario: Without a conflict

- **WHEN** a field without a conflict is empty
- **THEN** it does not read "None"

### Requirement: A screen reader follows the clearing

The cross and "Clear" SHALL be read out with the name of what they empty. After a press a screen reader SHALL read out that name and "None".

#### Scenario: Tags cleared

- **WHEN** a person who uses a screen reader presses "Clear, Tags"
- **THEN** they hear "Tags, None"

## MODIFIED Requirements

### Requirement: The top bar names the form

A form that the native app opens as a modal SHALL show its title in its top bar, and the title SHALL stay there while the fields scroll. A form SHALL show its title once. Where the text size or a narrow window leaves the bar on Android no room for the title, the title SHALL stand above the fields instead, where it can wrap. This SHALL hold for a page with "Clear" as well, and on Android the title of such a page SHALL NOT change its place as "Clear" comes and goes. A line that says more about the form, such as the route an ascent is logged on, SHALL stand above the fields.

#### Scenario: Scrolled to the last field

- **WHEN** a person scrolls a form down to its last field
- **THEN** the top bar still shows the form's title

#### Scenario: Large text on an Android phone

- **WHEN** the text is so large or the window so narrow that the title does not fit between the close button and the action
- **THEN** the whole title stands above the fields and the bar does not show a cut one

#### Scenario: Large text beside "Clear"

- **WHEN** a person opens the page of a description in German on an Android phone at twice the text size
- **THEN** the whole title stands above the text, with and without "Leeren" in the bar

#### Scenario: Route not found

- **WHEN** the ascent form is opened for a route that is not there
- **THEN** the bar names the form and "Route not found" stands below it
