# sync/offline-edits Specification

## Purpose

How edits to the guidebook (areas, blocks, routes, a block's location and topo lines) and to ascents made on a device without a
connection reach the server: in order, each checked against what its author saw, refused rather than overwriting
someone else's change, and applied once however late they arrive.

## Requirements

### Requirement: Guidebook edits work offline

A person who may edit an area, a block or a route SHALL be able to save its edit form, set a
block's location and save a topo's lines while offline. The result SHALL show at once, and the write SHALL be sent
once the device is online, as `sync/offline-writes` describes.

#### Scenario: A grade fixed at the crag

- **WHEN** a maintainer changes a route's grade in airplane mode
- **THEN** the form finishes at once, the route's edit form shows the new grade and its page the "Not uploaded yet" mark, and once online the server has it and the route's shown grade follows

#### Scenario: A block pinned at the crag

- **WHEN** a maintainer sets a block's location from the phone in airplane mode
- **THEN** the map shows the block at the new position at once, and once online the server has it

#### Scenario: Topo lines drawn at the block

- **WHEN** a maintainer draws a route's line on a topo in airplane mode and saves
- **THEN** the topo shows the line at once, and once online the server has it

### Requirement: Ascent edits work offline

A person who may edit an ascent SHALL be able to save its edit form while offline, under the same rules as a guidebook edit: it writes only what it changed, it is refused when a field it changed changed first,
and a refused edit opens as a conflict form and is kept until it is resolved. Its review line SHALL show on the
ascent's row wherever the row is shown, and the notice SHALL keep showing until the edit is resolved. While offline, the form SHALL NOT offer to add photos or videos.

#### Scenario: Notes fixed after the session

- **WHEN** a climber edits the notes of an uploaded ascent in airplane mode
- **THEN** the route's list shows the new notes at once with the "Not uploaded yet" mark, and once online the server has them

#### Scenario: An admin corrected the grade meanwhile

- **WHEN** a climber changes an ascent's grade offline after a region admin changed it online
- **THEN** the edit is refused, the ascent on the route page shows "Your offline edit was not saved" with the admin's name, and Review opens the edit form with Mine | Theirs on the grade

#### Scenario: Photos offline

- **WHEN** a climber opens an ascent's edit form offline
- **THEN** adding photos and videos is off, with "Photos and videos need a connection."

### Requirement: Topo lines need the topo's photo on the device

Offline, a topo's lines SHALL be editable only when the topo's photo is on the device. Otherwise the editor SHALL say
the photo is not available offline and offer no line editing or save.

#### Scenario: A topo seen before

- **WHEN** a maintainer opens, in airplane mode, the topo editor for a topo whose photo they viewed online on that device
- **THEN** the photo shows and lines can be drawn and saved

#### Scenario: A topo never seen on the device

- **WHEN** a maintainer opens, in airplane mode, the topo editor for a topo whose photo was never loaded on that device
- **THEN** the editor says "Photo not available offline", and no line can be drawn or saved

### Requirement: Edits of one entity upload in the order they were made

Several queued edits of the same area, block, route or topo SHALL be sent in the order they were made. Each SHALL be
checked against the state the device showed when it was made, which includes the edits queued before it, so a later
edit keeps what an earlier one changed.

#### Scenario: Grade, then name

- **WHEN** a maintainer offline changes a route's grade, saves, then changes its name and saves
- **THEN** once online both edits are applied in that order, and the route has the new grade and the new name

#### Scenario: Two routes

- **WHEN** a maintainer offline edits route A, then route B, then route A again
- **THEN** once online all three are applied, and each route has its own changes

### Requirement: An edit writes only what it changed

An edit SHALL write only the fields it changed, to a tag or first ascensionist list only the entries it added or
removed, to a region's map layers only the one layer it added, changed or removed, and to a topo's lines only the
lines it drew, redrew or erased. A field, entry, layer or line another member changed meanwhile and this edit did not
touch SHALL keep the other member's value. This holds for edits saved online too, and for a region's name.

#### Scenario: Different fields

- **WHEN** a maintainer changes a route's grade offline while another member fixes a typo in its name online, and the maintainer's phone comes back online
- **THEN** the route has the new grade and the fixed name

#### Scenario: Different tags

- **WHEN** a maintainer adds the tag "crimpy" to a route offline while another member adds "slab" online
- **THEN** once the maintainer's edit is sent, the route has both tags

#### Scenario: Different lines on one photo

- **WHEN** a maintainer redraws route X's line on a topo offline while another member draws route Y's line on the same topo online, and the maintainer's phone comes back online
- **THEN** the topo has the maintainer's line for route X and the other member's line for route Y

#### Scenario: Different map layers

- **WHEN** an admin changes the opacity of one map layer while another admin adds a second layer to the same region
- **THEN** the region has the changed opacity and the added layer

### Requirement: An edit is refused when a field it changed changed first

A queued edit SHALL be refused whole when a field, pin or topo line it changed holds on the server neither
the value it replaced nor the edit's value, or the entity is gone. Later queued edits of that entity SHALL be refused
with it, unsent, under one notice that opens the newest of them. Edits of other entities SHALL still be sent.

#### Scenario: Someone else changed the same field

- **WHEN** a maintainer changes a route's grade offline while another member changes the same route's grade online, and the maintainer's phone comes back online
- **THEN** the offline edit is refused, the route keeps the other member's grade, and the notice names the route and offers Open and "Discard my edit"

#### Scenario: Someone else redrew a line

- **WHEN** a maintainer redraws route X's line on a topo offline while another member redraws the same line online
- **THEN** the offline save of the topo's lines is refused, and the topo keeps the other member's line

#### Scenario: A conflict while online

- **WHEN** a maintainer saves a route's grade online and another member changed that grade since the form opened
- **THEN** the form keeps the typed values, says "1 field changed while you were editing", shows beside the grade's label the other member's avatar and time and under it a switch Mine | <their name> on Mine, and saving with Mine replaces their grade

#### Scenario: Someone else moved the pin

- **WHEN** a maintainer sets a block's location offline while another member moves the same block's pin online
- **THEN** the offline location is refused, and the block keeps the other member's pin

#### Scenario: A second edit behind a refused one

- **WHEN** a maintainer makes two offline edits of a route and the first is refused because the route changed meanwhile
- **THEN** the second is not sent and shows under the same notice, and opening it fills the form with the second edit, which carries both changes

#### Scenario: An unrelated edit behind a refused one

- **WHEN** a maintainer edits route A and then block B offline, and the edit of route A is refused
- **THEN** the edit of block B is sent and applied

#### Scenario: The route was deleted meanwhile

- **WHEN** a maintainer edits a route offline that another member deletes before the edit is sent
- **THEN** the edit is refused, and the notice says the route is gone and offers to discard the edit, and to copy its text when the edit changed a name or description

#### Scenario: The permission ended meanwhile

- **WHEN** a maintainer's role in the region ends while an edit of theirs is queued
- **THEN** the edit is refused and nothing of it is written

### Requirement: A refused edit opens as a conflict form

Opening a refused edit SHALL show the entity's edit form with the refused values, a strip at the top saying how many
fields (in the topo editor: lines) were changed meanwhile, and each such field in a tinted frame with a Mine | Theirs
switch, Mine preselected, and beside its label the avatar of who changed it and when. The field SHALL show the chosen
version. Saving SHALL write Mine's value for each field on Mine and leave each field on Theirs as stored.

#### Scenario: Picking per field

- **WHEN** a maintainer's offline edit of a route's grade and name was refused because another member changed both, and the maintainer opens it, picks Theirs for the name and saves
- **THEN** only the grade is written, and the route keeps the other member's name

#### Scenario: Who changed it

- **WHEN** a maintainer opens a refused edit whose grade another member, Anna, changed two hours ago
- **THEN** the grade shows Anna's avatar and "2 h ago" beside its label, the switch reads Mine | Anna, and a screen reader hears "Anna changed this while you were offline"

#### Scenario: The editor's account is deleted

- **WHEN** the member who changed the conflicting field has since deleted their account
- **THEN** the grade shows the neutral avatar, the switch reads Mine | Theirs, and a screen reader hears "Someone else changed this while you were offline"

#### Scenario: Changed from the person's other device

- **WHEN** the conflicting value was saved by the same person from another device
- **THEN** the switch reads Mine | Theirs, and a screen reader hears "You changed this while you were offline"

#### Scenario: The account is deleted after the refusal arrived

- **WHEN** a refused edit is kept on the device and the member it names deletes their account
- **THEN** the note shows the neutral avatar and Theirs from then on, and the device keeps no copy of their name

#### Scenario: Before the server's copy arrives

- **WHEN** a refused edit opens while the server's copy of the route is not yet on the device
- **THEN** Mine is chosen and Theirs cannot be picked until the copy arrives

#### Scenario: Typing after picking

- **WHEN** a maintainer picks Theirs for a conflicting description and then types into it
- **THEN** the typed text becomes Mine's value, and switching back to Theirs shows the other member's text again

### Requirement: A pin or topo line in conflict shows both versions

A refused pin or topo line SHALL show both versions on the map or photo, the chosen one solid and the other dashed,
each labelled Mine or Theirs, with the same note and switch as a field.

#### Scenario: A moved pin

- **WHEN** a maintainer opens a refused offline location of a block whose pin another member moved
- **THEN** the map shows both pins, Mine solid and Theirs dashed, and saving with Theirs writes nothing

#### Scenario: A redrawn line

- **WHEN** a maintainer opens a refused topo save whose route X line another member redrew
- **THEN** the topo shows both lines of route X, and saving with Mine replaces only that line

#### Scenario: Someone else redrew another line

- **WHEN** a maintainer's offline topo save reaches the server after another member redrew a line the maintainer did not touch
- **THEN** the save is not refused, the maintainer's lines are written, and the other member's line stays

### Requirement: A refused edit is kept until it is resolved

A refused edit SHALL be kept on the device until it is saved or discarded, with no time limit. While it is kept, the
notice SHALL show, the entity's page SHALL show a review line with who changed it, and the entity's Edit SHALL open
the conflict form. The notice and the review line SHALL each offer Discard. Discarding SHALL hide the edit at once and show a toast with Undo; the edit SHALL be deleted only
when the toast closes, and Undo SHALL bring it back.

#### Scenario: Leaving the form

- **WHEN** a maintainer opens a refused route edit and leaves the form without saving
- **THEN** the notice stays, and the route's page shows "Your offline edit was not saved" with who changed it and a Review button

#### Scenario: Several members changed it

- **WHEN** a refused route edit conflicted with changes by Anna and two other members
- **THEN** the review line shows their avatars and "Anna and 2 others changed this while you were offline"

#### Scenario: A refused pin or topo save

- **WHEN** a maintainer's offline location or topo lines of a block are refused
- **THEN** the block's page shows the review line, and Review opens the block's edit form or the topo editor with the refused edit

#### Scenario: Edit from the entity page

- **WHEN** a maintainer taps Edit on a route with a refused edit kept
- **THEN** the conflict form opens

#### Scenario: Discard with Undo

- **WHEN** a maintainer discards a refused edit and taps Undo in the toast
- **THEN** the notice and the review line come back, and nothing was deleted

#### Scenario: The app closes before the toast

- **WHEN** a maintainer discards a refused edit and the app closes before the toast does
- **THEN** the notice shows again when the app opens

### Requirement: An uploaded edit waits for the server's copy before the entity is edited again

While online, once every queued edit of an entity has been sent and the server refused one of them, an edit form or
topo editor opened for it before the server's copy reaches the device SHALL say it is waiting for that copy and SHALL
NOT save. When the server accepted them all, the native app's edit forms and "Move on the map" SHALL open at once with
the values on the device; the web app's edit forms and topo editor SHALL wait as after a refusal. A form already open
keeps its values, and stays open with its unsaved changes when another member's save reaches the device. A refused
edit opened from the notice SHALL change only what the refused edits changed. Once the
server's copy has arrived, it SHALL be checked against the values the device shows then.

#### Scenario: Editing again right after a refusal

- **WHEN** a maintainer's route edit was refused and another write of theirs is still waiting to upload
- **THEN** the route's edit form says it is waiting for the server's copy and offers no save, and once the server's copy arrives the form opens with the server's values

#### Scenario: Editing again right after an accepted save

- **WHEN** a maintainer saves a route in the native app, the server accepts it, and they open its edit form before the server's copy has synced
- **THEN** the form opens at once with the values they saved, and saving another change is accepted

#### Scenario: A new ascent that was just accepted

- **WHEN** a climber logs an ascent in the native app, the server accepts it, and they open its edit form before it has synced
- **THEN** the form opens at once with what they logged

#### Scenario: A refused create that is saved again

- **WHEN** an ascent logged and edited in the native app was refused, and is accepted when it is saved again
- **THEN** its edit form opens at once

#### Scenario: An accepted save behind a refused one

- **WHEN** the native app's first edit of a route was refused, a second one made afterwards was accepted, and the server's copy has not synced
- **THEN** the route's edit form waits, because the device still shows the refused values

#### Scenario: A refusal the server's copy has settled

- **WHEN** the server's copy arrived after a refused edit, and a later edit of the same route in the native app is accepted
- **THEN** the route's edit form opens at once again

#### Scenario: The app restarts after a refusal

- **WHEN** the native app is closed after a refused edit and opened again before the server's copy has synced
- **THEN** the edit form still waits

#### Scenario: Another member saves while a form is open

- **WHEN** a maintainer has unsaved changes to a route's grade and tags and another member renames the route
- **THEN** the form stays open with the maintainer's changes, and saving writes them and keeps the new name

#### Scenario: Saving a restored edit

- **WHEN** a maintainer opens a refused route edit from the notice once the server's copy has arrived, and saves it
- **THEN** the edit is checked against the server's values the device now shows, not against the values the refused edit started from

#### Scenario: A restored edit keeps the other member's changes

- **WHEN** a maintainer's offline grade change was refused because another member changed the grade and also fixed the name, and the maintainer opens it from the notice and saves
- **THEN** the form shows the fixed name and the offline grade, and the save changes only the grade

### Requirement: An edit applies once however late it is sent

However often a queued edit is sent while the server remembers its write id, the server SHALL apply it at most once.
After that, an edit whose result the server already holds SHALL answer as applied and write nothing. A field changed
back to the value the edit replaced, by someone else, before such a late resend, is the one case where the edit
applies again.

#### Scenario: Sent again after five weeks

- **WHEN** a queued route edit was applied but its answer was lost, and the device sends it again five weeks later
- **THEN** it answers as applied, the route is unchanged, and the edit history shows the change once

#### Scenario: Topo lines sent twice

- **WHEN** a queued save of topo lines was applied and is sent again
- **THEN** it answers as applied, and the topo's lines are as saved, once

### Requirement: A region's name and map layers refuse a conflicting save

Saving a region's name or one of its map layers SHALL be refused when the name, or that layer, holds on the server
neither the value the form loaded nor the saved value. The form SHALL keep what was typed and show the conflict on
the name field or the layer form, with Mine | Theirs and no member named. Editing a layer that was removed, or given
a new address, SHALL show Theirs as "Removed or address changed"; Mine SHALL add it back as its own entry.

#### Scenario: Two admins rename the region

- **WHEN** an admin saves a new region name after another admin renamed the region since the form loaded
- **THEN** the form stays open with the typed name, the name field shows the conflict with Mine | Theirs, and saving with Mine replaces the other admin's name

#### Scenario: A layer removed meanwhile

- **WHEN** an admin saves a change to a map layer that another admin removed since the page loaded
- **THEN** the layer form shows the conflict with Theirs as removed, and saving with Mine stores the admin's layer again

#### Scenario: A layer's address changed meanwhile

- **WHEN** an admin saves a new opacity for a map layer whose address another admin changed since the page loaded
- **THEN** the layer form shows the conflict with Theirs as "Removed or address changed", and saving with Mine keeps the other admin's layer and adds the admin's layer beside it

#### Scenario: Saving the same value again

- **WHEN** an admin's layer save already applied and is sent again
- **THEN** it answers as applied and the region keeps one copy of the layer

### Requirement: A refused edit opened before the server's copy arrives is sent when saved

An edit form opened with a refused edit while the device's row still holds the refused value SHALL, when its Save is
pressed, send every field the refused edit changed, checked against the value that edit had replaced. A value or
location the device has shown another value for since SHALL be checked against that one. Of a list, only the edit's own
additions and removals SHALL be taken back.

#### Scenario: Saved again while offline

- **WHEN** a maintainer's grade change was refused, the connection drops before the server's copy arrives, and they open the edit from the notice and save it
- **THEN** the grade change is queued and sent once the device is online

#### Scenario: A newer edit of another field is queued

- **WHEN** a maintainer's refused grade change is opened while their newer edit of the route's description is queued, and they save it
- **THEN** the grade change is sent, and the description is not

#### Scenario: A refused list

- **WHEN** a refused edit that added a tag and removed a climber is opened and saved offline
- **THEN** the save sends the tags and first ascensionists checked against the lists without the changes of that edit

#### Scenario: Someone else added a tag too

- **WHEN** a refused edit added a tag, and the device shows that tag and one another member added since
- **THEN** the save adds only the tag of the refused edit

#### Scenario: A refused location

- **WHEN** a refused pin is opened and saved offline
- **THEN** the save sends the pin with the location the edit had replaced
