# Spec Delta

## ADDED Requirements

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
