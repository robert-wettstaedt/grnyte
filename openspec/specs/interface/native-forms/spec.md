# interface/native-forms Specification

## Purpose

TBD - created by archiving change native-form-title. Update Purpose after archive.

## Requirements

### Requirement: The top bar names the form

A form that the native app opens as a modal SHALL show its title in its top bar, and the title SHALL stay there while the fields scroll. A form SHALL show its title once. Where the text size or a narrow window leaves the bar on Android no room for the title, the title SHALL stand above the fields instead, where it can wrap. A line that says more about the form, such as the route an ascent is logged on, SHALL stand above the fields.

#### Scenario: Scrolled to the last field

- **WHEN** a person scrolls a form down to its last field
- **THEN** the top bar still shows the form's title

#### Scenario: Large text on an Android phone

- **WHEN** the text is so large or the window so narrow that the title does not fit between the close button and the action
- **THEN** the whole title stands above the fields and the bar does not show a cut one

#### Scenario: Route not found

- **WHEN** the ascent form is opened for a route that is not there
- **THEN** the bar names the form and "Route not found" stands below it
