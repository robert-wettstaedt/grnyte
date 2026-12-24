## MODIFIED Requirements

### Requirement: Leaving unsaved work asks first

Where leaving a screen would discard work the reader has entered, the app SHALL ask before
discarding it, and SHALL ask on every way out, including the platform's back gesture and button, not
only the app's own controls. In the native app this covers every form, and swiping a form's sheet
down counts as a way out. The signed-out pages are exempt: an address and a password are typed again
in a moment, and a password is not kept on a page that was left.

#### Scenario: Abandoning a partly filled multi-step form

- **WHEN** a reader has entered data into a multi-step form and triggers any back affordance that
  would leave the form
- **THEN** they are asked to confirm before the work is discarded

#### Scenario: Swiping a native form away

- **WHEN** a reader has typed into a form in the native app on an iPhone and swipes its sheet down
- **THEN** the form stays and they are asked whether to discard their input

#### Scenario: An untouched native form

- **WHEN** a reader opens a form in the native app and leaves without entering anything
- **THEN** it closes without asking

## ADDED Requirements

### Requirement: Closing the native map sheet retires every place opened in it

In the native app, closing the map sheet or panel with its close button SHALL retire all the places
opened in it at once, so going back afterwards does not reopen any of them. How back moves between
those places while the sheet is open is owned by `navigation/map-sheet`.

#### Scenario: Back after closing

- **WHEN** a reader opens two places in the map sheet, closes it, and goes back
- **THEN** no place reopens
