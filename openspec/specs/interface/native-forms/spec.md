# interface/native-forms Specification

## Purpose

TBD - created by archiving change native-form-title. Update Purpose after archive.

## Requirements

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

### Requirement: A refused edit of a place opens in its form

In the native app the notice of a refused edit of an area, a block or a route SHALL offer "Open" while the place is on the device, unless it was refused because the person may not edit it. Open, and "Edit" on the place while the edit is kept, SHALL show the place's form with the refused values and every other field as the device holds it, and SHALL say why the edit was refused.

#### Scenario: Route

- **WHEN** a refused offline edit of a route changed its grade, rating, year, tags and first ascensionists, and the maintainer presses "Open"
- **THEN** the route's form shows all of them as they were entered

#### Scenario: Block

- **WHEN** a refused offline edit of a block changed its location and the maintainer presses "Open"
- **THEN** the block's form shows that location, also while the block's present one has not reached the device

#### Scenario: Location set again since

- **WHEN** a refused edit moved a block, and another location has been set for it since
- **THEN** the form offers both locations with the refused one selected, and its save is checked against the location the device shows now

#### Scenario: Another field changed since

- **WHEN** a refused edit changed an area's name and description, only the name was refused, and another member has saved a new description since
- **THEN** the form offers both versions of the description too

#### Scenario: Someone else changed one field first

- **WHEN** an edit of a route's grade and tags was refused because another member changed the grade, and the maintainer opens it
- **THEN** the grade offers both versions with the maintainer's own selected, and the tags show the maintainer's changes

#### Scenario: Several refused edits

- **WHEN** two offline edits of one area were refused, one of its name and one of its description, and the maintainer opens them
- **THEN** the form shows both changes

#### Scenario: "Edit" on the place

- **WHEN** a maintainer presses "Edit" on a block whose refused edit is kept
- **THEN** the form shows the refused values, and right after "Discard my edit" it shows the block as the device holds it

#### Scenario: Name taken

- **WHEN** an area's new name was refused because another area has it, and the maintainer opens the edit
- **THEN** the name shows the reason, and no dialog opens

### Requirement: A reopened list keeps what others changed

A form opened with a refused edit SHALL show a route's tags and first ascensionists as the device holds them with only the person's own additions and removals applied, and its save SHALL change nothing else in them.

#### Scenario: Someone else added a tag

- **WHEN** a maintainer's edit that added a tag was refused, another member then adds a second tag, and the maintainer opens the edit and saves it
- **THEN** the route has both tags

#### Scenario: Someone else added a first ascensionist

- **WHEN** a maintainer's edit that added a first ascensionist was refused, another member then adds a second one, and the maintainer opens the edit and saves it
- **THEN** the route has both first ascensionists

#### Scenario: Own removal

- **WHEN** a refused edit took a tag off, and the maintainer opens it and saves it
- **THEN** that tag is gone from the route, and every other tag stays

#### Scenario: Tag the region has removed

- **WHEN** a refused edit added a tag that the region has removed since, and the maintainer opens it
- **THEN** the form shows the route's tags without it

#### Scenario: Saved again before the server's copy came

- **WHEN** a maintainer opens and saves the refused edit offline while the device still shows its values
- **THEN** the additions and removals are sent again

### Requirement: Saving a reopened edit settles its notice

Once a reopened edit of a place is saved and not refused, its notice SHALL be gone when the form has closed. A form left without saving, or one that shows a new refusal, SHALL leave the notice. It SHALL ask before it is left only when something was changed since it opened.

#### Scenario: Corrected and saved

- **WHEN** a maintainer opens a refused edit of an area, corrects the name and saves
- **THEN** the area has the new name and no notice shows

#### Scenario: Looked at only

- **WHEN** a maintainer opens a refused edit and closes the form without a change
- **THEN** no question is asked, and the notice is back

### Requirement: A refused edit without a form keeps its words

A notice SHALL NOT offer "Open" when the place is gone from the device, or when the edit was refused because the person may not edit the place. It SHALL then offer "Copy" where the edit changed a name or a description, and "Discard my edit".

#### Scenario: Place deleted

- **WHEN** the block of a refused edit was deleted meanwhile
- **THEN** the notice says so and offers Copy and "Discard my edit", and no Open

#### Scenario: Right lost

- **WHEN** an offline edit of a route's description was refused because the maintainer may no longer edit its region
- **THEN** the notice offers Copy and "Discard my edit", and no Open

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

### Requirement: An error has its room in the row

A field that is refused SHALL have room for what is wrong with it, whether it was in view or not when it was refused, at every text size. A row SHALL have the same height in both cases.

#### Scenario: A number that was scrolled away

- **WHEN** a person scrolls to the end of a form on an iPhone and a save then refuses a number further up
- **THEN** the form scrolls to the number, and its row is as high as when it is refused in view

#### Scenario: Refused again

- **WHEN** the same number is corrected, scrolled away and refused once more
- **THEN** its row has room for the error again

### Requirement: A form without its row holds no values

An edit form whose row has not been read SHALL hold no values and SHALL NOT save. Once the row is there it SHALL hold
the row's values.

#### Scenario: A form without its row

- **WHEN** an edit form is opened before its row is read
- **THEN** it holds no values and nothing can be saved, and once the row is there it holds the row's values

### Requirement: A field without its value yet invites nothing

A field of an edit form whose row has not been read SHALL show its label and no value, prompt or invitation to add one,
and SHALL NOT take a change. Once the row is there it SHALL show the row's value. A form SHALL NOT save before its row is there.

#### Scenario: A grade that is not read yet

- **WHEN** a route's edit form draws its grade before the route is read
- **THEN** the grade's row shows its label without "Add", and a tap opens no sheet

#### Scenario: The value arrives

- **WHEN** the route is read after its name field was drawn
- **THEN** the field shows the route's name and can be typed in

#### Scenario: A form without its row

- **WHEN** an edit form is opened before its row is read
- **THEN** it holds no values and nothing can be saved, and once the row is there it holds the row's values
