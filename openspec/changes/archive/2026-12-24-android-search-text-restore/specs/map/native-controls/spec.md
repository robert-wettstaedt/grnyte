## ADDED Requirements

### Requirement: A search field created during a search shows the searched text

Whenever the search field is created while a search text is active, the field SHALL show that text, so that the field,
its clear button and what the map and the list show agree.

#### Scenario: The app's language changes during a search

- **WHEN** the reader has typed "Egg", changes the app's language in the system settings and returns to the app
- **THEN** the field SHALL show "Egg", and the list SHALL show the results for "Egg"
