## ADDED Requirements

### Requirement: The native app sends queued writes from the background

The native app SHALL try to send its queued writes when it leaves the foreground, and again whenever the operating system next lets it run in the background. The system decides when that is, so sending from the background is best effort; the app SHALL also send on every start and every return to the foreground.

#### Scenario: Leaving the app with a connection

- **WHEN** a person logs an ascent with a connection and leaves the app before it is sent
- **THEN** the ascent is sent without the person reopening the app

#### Scenario: Connection returns while the app sleeps

- **WHEN** a person logs an ascent offline, leaves the app, and a connection returns hours later
- **THEN** the ascent is sent the next time the system runs the app in the background, or at the latest when the person next opens it

### Requirement: Sending from the background follows the same rules as in the app

Writes sent from the background SHALL be sent in the order they were made, applied once however late they arrive, and held rather than dropped when the app must be updated first, exactly as when the app is open.

#### Scenario: App update required in the background

- **WHEN** a background send is answered that the app must be updated first
- **THEN** the writes stay queued, and the app asks for the update when it is next opened
