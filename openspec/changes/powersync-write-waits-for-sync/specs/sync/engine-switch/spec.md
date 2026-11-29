# Spec Delta

## ADDED Requirements

### Requirement: Admins see this device's sync state in a PowerSync build

In a PowerSync build, the sync health page SHALL also show the state of the device it is open on: whether its sync connection is up, when it last completed a sync, and the error its sync currently holds, if any. It SHALL never show the access token. A Zero build SHALL NOT show this section.

#### Scenario: The service is healthy but this device cannot sync

- **WHEN** an app admin opens the sync health page while the service reports healthy and this device's sync holds an error
- **THEN** the page shows the service as healthy and this device's sync error next to it

#### Scenario: Everything is working

- **WHEN** an app admin opens the page on a device that is connected and has synced
- **THEN** the device section shows it is connected and when it last synced, and no error

#### Scenario: Zero build

- **WHEN** an app admin opens the page in a Zero build
- **THEN** only the service's state shows, as before
