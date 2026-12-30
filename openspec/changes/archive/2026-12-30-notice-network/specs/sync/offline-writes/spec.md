## MODIFIED Requirements

### Requirement: A form waits briefly for the server when online

When a queueable write is made from a form while the device is online, the form SHALL wait up to about 10 seconds for the server's answer and SHALL show a refusal on the form as for any other write. Offline, or when no answer arrives in time, the form SHALL finish and say that the write is saved on this device and will upload once online. In the native app the wait SHALL also end as soon as the device goes offline.

#### Scenario: A refusal while online

- **WHEN** a climber online logs an ascent on a route that was deleted a moment earlier
- **THEN** the form shows the refusal and keeps the typed values

#### Scenario: Offline

- **WHEN** a climber logs an ascent offline
- **THEN** the form finishes at once and says the ascent is saved on this device and will upload once online

#### Scenario: The network goes while a native form waits

- **WHEN** a climber saves in the native app while online and the network goes before the server answers
- **THEN** the form stops waiting, finishes and says the ascent is saved on this device and will upload once online
