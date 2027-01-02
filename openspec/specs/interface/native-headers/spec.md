# interface/native-headers Specification

## Purpose

How the close and back buttons in the native app's headers look on Android, and where that deviates from Material on purpose. And that a sheet's close button works while its list rolls.

## Requirements

### Requirement: Android's close and back buttons stand on a round ground

On Android, the close button and the back button in the header of a page or a sheet SHALL, except in the full-screen viewers, stand on the same round ground in a surface color, as the app's other round buttons do. This SHALL also hold where the system would show its own arrow, which has no ground. The arrow inside the map's search field belongs to the field, not to a header.

#### Scenario: A page with a way back

- **WHEN** a person on Android opens a page that can go back, such as the settings or a page before the sign-in
- **THEN** its back arrow stands on the round ground

#### Scenario: A sheet

- **WHEN** a person on Android opens a sheet with a close button in its header, such as a place on the map or the map's filter
- **THEN** the close button stands on the same round ground

### Requirement: The ground stays beside a filled main action

On Android, the close and back buttons SHALL keep their ground in a bar whose main action is a filled button. This deviates from Material on purpose: its app bar page allows only one filled or tonal icon button in a bar, for the main action.

#### Scenario: A form

- **WHEN** a person on Android opens a form whose bar has a filled button that saves
- **THEN** its close button stands on the round ground, and so does the back arrow of the form's further pages

### Requirement: The full-screen viewers have no ground

On Android, the close and back buttons of the full-screen viewers for photos, videos and topos SHALL be white on black, without a ground.

#### Scenario: A photo or a topo

- **WHEN** a person on Android opens a photo or a topo over the whole screen
- **THEN** its close button or back arrow is white, without a ground

### Requirement: A sheet's close button works while its list rolls

One press on the close button of a sheet SHALL close it, also while the sheet's list still rolls, and also where the page
under the sheet is a list.

#### Scenario: Closing right after a fast scroll

- **WHEN** a person flings the list in the feed's sheet with the changes and presses the close button before it stands still
- **THEN** the sheet closes

### Requirement: The iOS bar follows the list of its page

On iOS the bar of a page with a list SHALL follow that list: a large title SHALL fold into the bar while the list
scrolls down, and a second tap on the page's tab SHALL scroll the list to its top.

#### Scenario: The feed is scrolled

- **WHEN** the reader scrolls the feed down on an iPhone
- **THEN** the large title "Feed" folds into the bar and no longer stands over the entries

#### Scenario: A tab is tapped a second time

- **WHEN** the reader has scrolled the feed or the profile down and taps its tab again
- **THEN** the list scrolls to its top
