# guidebook/native-merge Specification

## Purpose

Lets a region's maintainer fold a duplicate area, block or route into the one that stays from the native app, online and
offline, under the rules of `guidebook/merges`.

## Requirements

### Requirement: Merge is offered in the More menu

The More menu of an area, a sector, a block and a route SHALL offer "Merge into…" to a person who may delete that entity,
and to nobody else. It SHALL open the picker for the one that stays.

#### Scenario: A maintainer's own duplicate

- **WHEN** a maintainer opens the More menu of a route they created and presses "Merge into…"
- **THEN** a form opens that names the route and lists the routes in the same sector

#### Scenario: Without the right

- **WHEN** a member who may not delete a block opens its More menu
- **THEN** the menu has no "Merge into…"

### Requirement: The picker says why a place cannot be picked

Every listed place that cannot take the source SHALL be weak, SHALL NOT react to a press, and SHALL say why in words.

#### Scenario: An area inside the source

- **WHEN** a maintainer merges an area and searches for a sector inside it
- **THEN** the sector says that it is inside the one being merged and cannot be picked

#### Scenario: Blocks and sub-areas

- **WHEN** the source holds blocks and a listed area holds sub-areas
- **THEN** that area says that areas and blocks cannot share a parent and cannot be picked

### Requirement: Merging takes up to three pages

The form SHALL go from the picker to a page with the values that differ, and from there to a page that says what moves
over and merges. When no value differs it SHALL leave out the second page. Going back SHALL lead to the page before and
keep the choices, and picking again SHALL start the choices anew.

#### Scenario: Nothing differs

- **WHEN** a maintainer picks a block and no field holds two different values
- **THEN** the last page opens next, and back leads to the picker

#### Scenario: Back to the values

- **WHEN** a person who chose the source's grade goes back from the last page
- **THEN** the source's grade is still the chosen one

### Requirement: Every page shows its state

While places, values or counts are on their way, the form SHALL show placeholders in their shape and no text that says
"Loading". A list without a place to pick SHALL say so, and a read that failed SHALL say so and offer to try again.

#### Scenario: Places not synced yet

- **WHEN** the picker opens before the region's places have arrived
- **THEN** it shows placeholder rows until they have

#### Scenario: The counts cannot be read

- **WHEN** reading the counts fails
- **THEN** the page says so, offers to try again, and nothing can be merged from it

#### Scenario: Nothing nearby

- **WHEN** a maintainer merges a block that is alone in its sector
- **THEN** the picker says that nothing is next to it and to search the region by name

### Requirement: Differing values are shown in full

For each field where both sides hold different values, the form SHALL show both values one above the other, in full, each
with the side it comes from, the survivor's preselected. A grade SHALL show as its badge, and two locations on one map.

#### Scenario: Two long descriptions

- **WHEN** both routes have a description of several paragraphs
- **THEN** both can be read whole on the page without a further press

#### Scenario: Two locations

- **WHEN** both blocks have a location
- **THEN** a map shows both, each named by its block, and the chosen one stands out

#### Scenario: Read out

- **WHEN** a screen reader reaches a value
- **THEN** it says the field, the value, its side and whether it is chosen

### Requirement: What moves over shows before the merge

The form SHALL show the number of ascents, photos and videos, and for areas and blocks topos and entries inside, that
move to the survivor, and how many topo lines are removed, counted on the device.

#### Scenario: Offline

- **WHEN** a maintainer opens a block merge in airplane mode
- **THEN** the counts show as they would online

#### Scenario: Still counting

- **WHEN** the counts are not there yet
- **THEN** their rows already have their place, and the merge cannot be started

### Requirement: The last page confirms the merge as final

The last page SHALL name both entities, say that the merge cannot be undone, and merge with one press of a destructive
button labelled "Merge". No further question SHALL follow that press. Leaving the page SHALL change nothing.

#### Scenario: One press

- **WHEN** the person presses Merge on the last page
- **THEN** the merge is made without a dialog in between

#### Scenario: Left without merging

- **WHEN** the person goes back from the last page
- **THEN** nothing is merged and the chosen values are still chosen

### Requirement: The person lands on the survivor

After a merge the app SHALL show the survivor's page, and going back SHALL NOT lead to the source's page.

#### Scenario: Two routes offline

- **WHEN** a maintainer merges route "Kante" into "Linke Kante" in airplane mode
- **THEN** the form closes, "Linke Kante" shows with Kante's ascents, a message says it is saved on this device, and going
  back skips "Kante"

### Requirement: A refused merge leads back to the source

While online, the form SHALL stay open for up to ten seconds until the server answers. A refusal in that time SHALL show
there and keep the choices. Offline it SHALL close at once. Leaving the form while it waits SHALL NOT undo the merge and
SHALL open nothing over what the person went on to. A merge refused after the form closed SHALL show as a notice
whose Open leads to the source's page.

#### Scenario: Refused while the form waits

- **WHEN** the server refuses a merge within ten seconds
- **THEN** the last page says why, and the source and both values are as before

#### Scenario: Left while the form waits

- **WHEN** the person closes the form while it waits and opens another route
- **THEN** that route stays in front when the answer comes

#### Scenario: Picked again after a refusal

- **WHEN** the survivor was renamed meanwhile, the merge was refused, and the person goes back and picks it again
- **THEN** the form asks about the survivor's new name

#### Scenario: The survivor was renamed meanwhile

- **WHEN** a merge made offline that takes the source's name is refused because the survivor was renamed
- **THEN** both routes are back, and the notice's Open shows the source's page
