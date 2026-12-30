# interface/native-headers Specification Delta

## ADDED Requirements

### Requirement: A sheet's close button works while its list rolls

One press on the close button of a sheet SHALL close it, also while the sheet's list still rolls, and also where the page
under the sheet is a list.

#### Scenario: Closing right after a fast scroll

- **WHEN** a person flings the list in the feed's sheet with the changes and presses the close button before it stands still
- **THEN** the sheet closes
