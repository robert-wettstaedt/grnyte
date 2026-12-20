## RENAMED Requirements

- FROM: `### Requirement: Older app versions never delete a template layer`
- TO: `### Requirement: A layer save never touches another layer`

## MODIFIED Requirements

### Requirement: A layer can stop at a maximum zoom

An admin MAY set a maximum zoom (a whole number 0 to 28) on any layer; closer in, the map SHALL
enlarge that zoom's tiles instead of requesting deeper ones. An uncapped layer SHALL be stored as
before; a stored cap out of range SHALL drop only its layer; merged duplicates SHALL
take the lowest cap any region sets.

#### Scenario: A capped layer stops requesting deeper tiles

- **WHEN** a layer has maximum zoom 15 and the map is at zoom 17
- **THEN** the map shows that layer's zoom 15 tiles enlarged and requests no zoom 16 or 17 tiles

#### Scenario: An uncapped layer is unchanged

- **WHEN** an admin saves a layer with the maximum zoom field empty
- **THEN** the stored layer carries no maximum zoom key

#### Scenario: The cap sits behind its symptom

- **WHEN** an admin opens a layer's page
- **THEN** the maximum zoom field sits in a section titled after the placeholder it fixes, closed
  unless the layer has a cap stored

### Requirement: A layer save never touches another layer

A template layer SHALL be stored in the region settings without changing the shape of existing WMS
layers. An app version that does not know template layers SHALL skip them when drawing. A save SHALL
write only its own layer; every other stored layer, template layers included, SHALL stay as stored.

#### Scenario: A saved template survives a read by the same version

- **WHEN** an admin saves a region holding a template layer and reopens its map layers
- **THEN** the template layer reads back identical and the region's layers can be saved again

#### Scenario: A stale save is still refused

- **WHEN** an admin saves a layer after another admin changed that same layer since the page loaded
- **THEN** the save is refused as a conflict on that layer, and a change another admin made to a different layer
  meanwhile is kept, whether or not the layers include template layers

### Requirement: A layer's coverage limits its tile requests

A layer MAY store its coverage as a rectangle `[west, south, east, north]` in degrees, and the map
SHALL request no tiles of that layer outside it. A layer without coverage SHALL be stored as before
and requested everywhere. An invalid stored coverage SHALL drop only its layer. Merged duplicates
SHALL cover the union of their rectangles, or everywhere when any has none.

#### Scenario: An invalid coverage drops only its layer

- **WHEN** a stored coverage has west not below east, south not below north, a longitude beyond 180,
  a latitude beyond 85.0511, or not exactly four numbers
- **THEN** that layer is skipped and the region's other layers still draw

#### Scenario: No tiles outside the coverage

- **WHEN** a layer covers `10.08, 46.62, 13.03, 47.78` and the map shows only ground north of 48
- **THEN** the map requests no tiles of that layer

#### Scenario: A layer without coverage is unchanged

- **WHEN** an admin saves a layer whose service gives no coverage and leaves the coverage field empty
- **THEN** the stored layer carries no coverage key

#### Scenario: Merging keeps every duplicate's ground

- **WHEN** two regions hold the same layer, one with coverage and one without
- **THEN** the merged layer has no coverage and is requested everywhere

### Requirement: Each layer has its own page

A layer's page SHALL be `/regions/[id]/map-layers/<segment>`, the segment a short hash of the
layer's address and parameters, holding one form for that layer. Saving SHALL send only this layer,
as the page loaded it and as it should be, and SHALL return to the list. The server SHALL refuse a
layer whose address and parameters equal another stored layer of the region.

#### Scenario: Saving one layer keeps the others

- **WHEN** an admin changes the opacity of one of six layers and saves
- **THEN** the region stores six layers, the other five unchanged, and the list page shows

#### Scenario: Another layer's invalid value is named

- **WHEN** another stored layer of the region holds a value the form refuses, such as a two-letter
  name, and an admin saves this layer
- **THEN** the page names that layer with a link to its page, this layer is stored, and the other
  layer stays as stored

#### Scenario: An address already in the region is refused

- **WHEN** an admin enters an address and parameters that another layer of the region already has
- **THEN** the address field shows an error and nothing is saved, also when the page sent the save
  before it saw the other layer

#### Scenario: An old segment finds nothing

- **WHEN** an admin opens a saved link to a layer that was since removed or got a new address
- **THEN** the page says the layer was not found and links back to the list

### Requirement: Removing a layer asks first and saves at once

"Remove layer" on a layer's page SHALL ask for confirmation. Confirming SHALL remove that layer
straight away, discarding unsaved edits on the page, and return to the list.

#### Scenario: Remove after confirming

- **WHEN** an admin presses "Remove layer" and confirms
- **THEN** the region no longer stores the layer, every other layer unchanged, and the list
  page shows

#### Scenario: Cancel keeps everything

- **WHEN** an admin presses "Remove layer" and cancels
- **THEN** nothing is saved and the page keeps its unsaved edits
