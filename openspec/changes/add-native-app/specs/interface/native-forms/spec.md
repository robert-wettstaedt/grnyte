## Purpose

Decides how the native app presents a form: as a modal over the current screen, where its Cancel and Save sit on each platform, and how multi-step forms and first-run screens are shown.

## ADDED Requirements

### Requirement: A form is a modal over the screen that opened it

Every add, edit, log, report and remove form, and every settings form that changes one value (username, password, email, feedback, account deletion), in the native app SHALL open as a modal over the screen that opened it, covering the tab bar. On iOS it SHALL be a sheet. On Android it SHALL be a full-screen page. Cancelling SHALL return to the screen that opened it. Finishing SHALL go where `navigation/back-navigation` sends a finished task, which for an add form is the new thing.

#### Scenario: Editing a route on iOS

- **WHEN** a person edits a route on an iPhone
- **THEN** the form slides up as a sheet over the route page

#### Scenario: Adding a route

- **WHEN** a person adds a route from a block and saves
- **THEN** the form closes onto the new route, and back from there reaches the block

### Requirement: Cancel and Save sit where each platform puts them

On iOS a form SHALL show Cancel as a close cross on the leading side and Save as a checkmark, in the prominent style, on the trailing side of its top bar, so that long words leave the title its room. An action that keeps no input (Delete, Next) SHALL stay a word. On Android it SHALL show a close cross on the leading side and Save as a filled button with its word on the trailing side, in the error color where it destroys. Save SHALL name the action (Save, Log, Delete), never Done or OK. Where an icon stands for an action, a screen reader SHALL read that name.

#### Scenario: Logging an ascent on Android

- **WHEN** a person logs an ascent on Android
- **THEN** the form shows a close cross on the left and Log on the right of its top bar

### Requirement: A multi-step form is one modal

A form with steps SHALL push its steps inside one modal. Back SHALL go to the previous step, and Cancel or close SHALL leave the whole form.

#### Scenario: Placing parking

- **WHEN** a person is on the second step of placing parking and goes back
- **THEN** the first step shows and the form stays open

### Requirement: Sign-in and first-run screens are full pages

Sign-in, sign-up and the first-run steps (the profile step and creating a first region) SHALL be full-screen pages, not modals, because there is nothing behind them to return to.

#### Scenario: Completing the profile

- **WHEN** a new person completes the profile step
- **THEN** the next step replaces it as a full page with no Cancel
