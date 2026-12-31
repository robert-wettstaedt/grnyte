# Spec Delta

## Purpose

How the native app waits for content it does not have yet: fixed forms as their real, disabled fields with one
delayed top-bar progress indicator; content of unknown structure as shaped placeholder rows with a short hold;
one announcement for a screen reader; never a bare "Loading…" word or empty page.

## ADDED Requirements

### Requirement: A waiting fixed form shows its real fields, disabled

An edit form or settings page whose row is not on the device yet SHALL show its real fields from the first
frame with empty (or cached) values, dimmed to the disabled look, non-interactive and not read by screen
readers; the save/check action SHALL NOT be shown while waiting and cancel/back stays active. It SHALL NOT show
placeholder field rows or a bare "Loading…" word. Sync-status indicators (syncing pill, start spinner,
existing sync-status labels) are not covered here.

#### Scenario: Edit form whose row has not arrived

- **WHEN** a reader opens a route, ascent, area or block edit form whose row is not on the device yet
- **THEN** the real form is visible, dimmed and non-interactive, the save action is not shown, Cancel works,
  and no "Loading…" word and no placeholder field rows are shown

#### Scenario: Block move

- **WHEN** the move-on-the-map page waits for its row
- **THEN** a full-bleed static fill fills the map area under the bar and the bar carries the delayed indicator

#### Scenario: Settings before its row is there

- **WHEN** the settings page opens and the account's settings row is not on the device yet
- **THEN** the real settings rows are visible, dimmed and non-interactive with blank values (pickers with no
  selected value), and the header shows the delayed progress indicator

#### Scenario: Values arrive

- **WHEN** the row is read
- **THEN** the fields enable with their values; the tags group, a block's location group, an ascent's about card
  and multi-line descriptions appear as they are, nothing else moves

### Requirement: One delayed progress indicator says the form is loading

A waiting fixed form SHALL show exactly one system progress indicator in its top bar, unseen until 500 ms have
passed since the wait began and then fading in over 180 ms; it stays until the values arrive. A wait that ends
before 500 ms SHALL show no indicator and no loading announcement. After ~10 s the indicator SHALL be replaced by
one inline note (no action), keeping cancel/back active. Under reduced motion the indicator appears without the
fade and still turns; no other motion is added.

#### Scenario: Quick wait

- **WHEN** the values arrive before 500 ms
- **THEN** no progress indicator and no loading announcement were ever shown

#### Scenario: Wait continues

- **WHEN** the row has not arrived 500 ms after the form opened
- **THEN** one system progress indicator fades in in the top bar and the form stays disabled

#### Scenario: Long wait

- **WHEN** the wait passes ~10 s
- **THEN** the indicator is replaced by one note, and cancel/back still works

### Requirement: Unknown-structure content shows placeholders in its shape

The first ascensionists page while the region's people arrive, and the map's search while places have not
arrived SHALL show placeholder rows shaped like the content to come instead of an empty page or a bare
"Loading…" word, and SHALL hold a quick answer unseen (shared hold) and announce loading once to a screen
reader; placeholders SHALL NOT be focusable or read out.

#### Scenario: First ascensionists page while the people arrive

- **WHEN** the first ascensionists page is open and the region's people have not arrived
- **THEN** it shows placeholder rows in place of the list, no "Loading…" word, and one loading announcement

#### Scenario: Map search while places arrive

- **WHEN** the map's search waits for places that have not synced yet
- **THEN** it shows result-shaped placeholder rows, with no "Loading…" word and no spinner on an empty page

#### Scenario: A read that finishes within the hold

- **WHEN** content arrives before the hold ends
- **THEN** no placeholder was ever visible

### Requirement: Reduced motion

With reduced motion on, placeholder rows SHALL show still, without pulsing; the form indicator still turns.

#### Scenario: Reduced motion on

- **WHEN** the reader has reduced motion on and a view waits past its delay
- **THEN** placeholder rows are static and the progress indicator still turns
