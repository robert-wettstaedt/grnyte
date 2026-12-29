## Purpose

Decides the pieces every native content screen reuses: icons, loading placeholders, the floating pill for previous and next, where actions sit, long lists, rendered descriptions, topo thumbnails, and how an entry to a screen not built yet is kept out of a release.

## ADDED Requirements

### Requirement: Icons come from one list and follow each platform

Both clients SHALL name icons from one shared list. In the native app an icon SHALL be the platform's own symbol (SF Symbols on iOS, Material Symbols on Android) where the list gives one for that platform, and the list's fallback icon otherwise. An active state (a saved item, an active filter) SHALL use the filled variant, so an icon used for one SHALL have a symbol on both platforms. A native control SHALL accept only icons that have a symbol on both platforms.

#### Scenario: A symbol on one platform only

- **WHEN** an icon has an SF Symbol but no Material Symbol
- **THEN** iOS draws the SF Symbol and Android draws the fallback icon

#### Scenario: A saved place

- **WHEN** a person has saved a block
- **THEN** the Save action shows the filled variant of its icon

### Requirement: Placeholders have the shape of the content they stand for

While a section of a content screen loads, the native app SHALL show a placeholder with the same height as the loaded section, so nothing moves when the data arrives. It SHALL show nothing for a section that answers within about 250 ms. Text the person already saw on the row they tapped (a name, a count) SHALL show at once instead of a placeholder. A list whose length is known SHALL show that many placeholder rows, up to one screen. Images SHALL keep their final size while loading. With reduced motion on, placeholders SHALL not pulse, and a screen reader SHALL hear one loading announcement per screen.

#### Scenario: Opening a block from the map

- **WHEN** a person taps a block marker labelled "8 routes" and the routes take a second to load
- **THEN** the header shows the block's name at once and the list shows eight placeholder rows of the routes' height, which the routes replace without the page moving

#### Scenario: A fast answer

- **WHEN** a section's data arrives within 250 ms
- **THEN** no placeholder is drawn for it

### Requirement: A floating pill steps through siblings

A place or route that has siblings SHALL show a floating pill at the bottom with previous and next controls and the position among its siblings ("3 of 12"), in the same order as the PWA, wrapping at both ends. With it SHALL sit the screen's one primary action when the person may use it, also when there are no siblings. Stepping SHALL replace the current screen, so back does not walk through siblings. In the map sheet the pill SHALL hide at the sheet's smallest height. On Android it SHALL fade out while the sheet is dragged and return when it settles. With reduced motion it SHALL appear and disappear without animation. While the iOS tab bar is minimized on a route page, the pill MAY show a compact form with the previous and next controls and the primary action, without the position. Each control SHALL be reachable by VoiceOver and TalkBack as a button with its own label.

#### Scenario: Stepping to the next block

- **WHEN** a person on block 3 of 12 taps next, then goes back
- **THEN** block 4 opens with "4 of 12", and back returns to where they were before block 3, not to block 3

#### Scenario: The smallest sheet height

- **WHEN** a person drags the sheet to its smallest height
- **THEN** the pill slides away, and it returns when the sheet is raised

#### Scenario: A route alone on its block

- **WHEN** a person opens the only route of a block
- **THEN** the bar shows "Log ascent" without previous and next controls

#### Scenario: VoiceOver on a route

- **WHEN** a VoiceOver user moves through the pill on a route
- **THEN** they hear "Previous", the position, "Next" and "Log ascent", each as one element

### Requirement: Actions sit in four fixed places

A place or route screen SHALL show its actions in four places: an action row in the body (directions where the place has a destination, show on map, save); a more menu as the last item of that row, holding share and the entries the person's role allows; where the role allows none, and on parking, share SHALL stand in the menu's place; the floating pill's primary action; and inline actions in the section they act on. An entry SHALL appear only when the person's permissions allow it, by the same rules as the PWA.

#### Scenario: A member without edit rights

- **WHEN** a region user opens a block they did not create
- **THEN** the action row shows directions, show on map, save and more, the more menu holds share and report, and the pill has no add action

#### Scenario: A maintainer on their own block

- **WHEN** a maintainer opens a block they created
- **THEN** the more menu holds share, edit, move, merge and delete but not report, and the pill offers adding a route

### Requirement: Long lists stay smooth

A content list of 2,000 routes SHALL scroll on a Pixel 5 with fewer than 5% janky frames.

#### Scenario: The largest area

- **WHEN** a person scrolls the full routes list of an area with 2,000 routes on a Pixel 5
- **THEN** fewer than 5% of frames are janky

### Requirement: Descriptions render like the PWA's

The native app SHALL render a description with the PWA's rules: references to areas, blocks, routes and users become links or their missing and offline labels, grade names become grade badges, unsafe links render as plain text, and GitHub-flavoured Markdown (tables, task lists, strikethrough, footnotes) is supported.

#### Scenario: An unsafe link

- **WHEN** a description contains `[click](javascript:alert(1))`
- **THEN** the app shows "click" as text that does not open anything

#### Scenario: A reference to a deleted route

- **WHEN** a description references a route that no longer exists
- **THEN** the app shows the "route not found" label, not a link

### Requirement: Topo thumbnails match the topo viewer

A topo thumbnail (in a block's topo strip, a sector's topo view, a route's header image or a route row) SHALL draw the photo and its lines the way the topo viewer draws them, without zoom or taps on the lines.

#### Scenario: A route row

- **WHEN** a route row shows its thumbnail
- **THEN** the thumbnail shows the route's line in its grade colour over the photo, as the viewer would

### Requirement: No release contains an entry to a screen that does not exist

An entry that leads to a screen planned in a later change SHALL show a "not built yet" notice in development and tester builds. A production release SHALL NOT be produced while any such entry remains.

#### Scenario: Starting a release with a gap left

- **WHEN** a production release is started while the add-route entry still leads to no screen
- **THEN** the workflow fails and names the gap

#### Scenario: A tester build with a gap left

- **WHEN** a TestFlight build is made while the add-route entry still leads to no screen
- **THEN** the build goes out, and tapping the entry shows the not-built-yet notice
