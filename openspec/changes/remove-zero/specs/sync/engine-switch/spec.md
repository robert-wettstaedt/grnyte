# Spec Delta

## ADDED Requirements

### Requirement: No build setting picks a sync engine

Every build SHALL run PowerSync. No build setting SHALL choose another engine, and a build SHALL ignore a leftover `PUBLIC_SYNC_ENGINE` rather than fail on it.

#### Scenario: A leftover engine setting

- **WHEN** the app is built with `PUBLIC_SYNC_ENGINE=zero` still set in the deployment
- **THEN** the build succeeds and its output is the same as a build without the setting

#### Scenario: Built output

- **WHEN** CI builds the app
- **THEN** no client chunk, worker or precache entry holds the Zero client or the zero-cache URL

### Requirement: The app runs without Zero

The app SHALL read the guidebook, profiles and search from PowerSync, SHALL send every write to the app server's write route, and SHALL read what the device does not hold from the app server. It SHALL start no Zero client and SHALL open no connection to zero-cache.

#### Scenario: Logging an ascent

- **WHEN** a member logs an ascent
- **THEN** the write goes to the write route, and the ascent appears on the route page once PowerSync delivers the new row

#### Scenario: zero-cache is gone

- **WHEN** a member uses the app after zero-cache and its domain are removed
- **THEN** the guidebook, the feed, the inbox, comments and writes work, and the page sends nothing to zero-cache

### Requirement: The app carries no measurement tools

No build SHALL contain the tools that measured the PowerSync trial: no runtime setting that changes the sync engine, its storage or its multi-tab mode, no page-load counter and no sync timeline.

#### Scenario: Settings page

- **WHEN** an app admin opens the sync settings page
- **THEN** the page shows the sync service's health and no page-load count or sync timeline

#### Scenario: An old measurement setting

- **WHEN** a build runs with `PUBLIC_SYNC_ONLY_POWERSYNC=1` or `PUBLIC_POWERSYNC_VFS` set
- **THEN** the app behaves as it does without them

### Requirement: Admins see the sync service's health

An app admin SHALL reach a sync health page from the settings. It SHALL show the PowerSync service's state as the service reports it, or that the service is unreachable. Members who are not app admins SHALL NOT see the link and SHALL be refused by the page.

#### Scenario: Admin opens settings

- **WHEN** an app admin opens settings
- **THEN** the sync health link shows, and its page shows the PowerSync service's reported state

#### Scenario: Member without the admin permission

- **WHEN** a member who is not an app admin opens the sync health page's URL
- **THEN** the page refuses access

### Requirement: Admins see this device's sync state

The sync health page SHALL also show the state of the device it is open on: whether its sync connection is up, when it last completed a sync, and the error its sync currently holds, if any. It SHALL never show the access token.

#### Scenario: The service is healthy but this device cannot sync

- **WHEN** an app admin opens the sync health page while the service reports healthy and this device's sync holds an error
- **THEN** the page shows the service as healthy and this device's sync error next to it

#### Scenario: Everything is working

- **WHEN** an app admin opens the page on a device that is connected and has synced
- **THEN** the device section shows it is connected and when it last synced, and no error

## REMOVED Requirements

### Requirement: A build runs the sync engine its deployment names

**Reason**: PowerSync is the only engine; a switch with one value is config nobody turns.
**Migration**: Remove `PUBLIC_SYNC_ENGINE` from Vercel, CI and `.env`. "No build setting picks a sync engine" covers a leftover value.

### Requirement: A Zero build contains nothing of PowerSync

**Reason**: There is no Zero build.
**Migration**: None.

### Requirement: Screens read through the same functions on either engine

**Reason**: One engine remains; the twins merge into their base files.
**Migration**: None.

### Requirement: The PowerSync build runs without Zero

**Reason**: Replaced by "The app runs without Zero", which has no build to name.
**Migration**: None.

### Requirement: Production builds Zero until the cutover

**Reason**: The cutover shipped on 2026-11-29.
**Migration**: None.

### Requirement: No build carries measurement tools

**Reason**: Replaced by "The app carries no measurement tools", without the per-build scenario.
**Migration**: None.

### Requirement: Admins see the sync service's health in either build

**Reason**: Replaced by "Admins see the sync service's health"; there is one build.
**Migration**: None.

### Requirement: A PowerSync build carries no Zero client

**Reason**: The Zero client package is uninstalled, so nothing can import it; the build guard goes with it.
**Migration**: None.

### Requirement: Every pull request builds both engines

**Reason**: One engine, one build.
**Migration**: CI builds the app once.

### Requirement: Admins see this device's sync state in a PowerSync build

**Reason**: Replaced by "Admins see this device's sync state", without the Zero-build scenario.
**Migration**: None.
