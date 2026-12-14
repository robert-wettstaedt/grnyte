## Purpose

Decides what an error report from a grnyte client may contain, how grnyte stores it, and what it drops, so the native app and the PWA report alike and nobody's personal data rides along.

## ADDED Requirements

### Requirement: Clients report errors in the Sentry format to grnyte

The native app SHALL report unexpected JS errors and native crashes through the Sentry SDK to grnyte's own ingest. It SHALL NOT send performance traces, sessions, replays or screenshots, and SHALL NOT send personal data the SDK would add by default.

#### Scenario: A crash outside JS

- **WHEN** the app crashes in native code
- **THEN** an error report reaches grnyte on the next launch

#### Scenario: What a report leaves out

- **WHEN** the app reports an error
- **THEN** the report carries no IP address, email address, screenshot or trace

### Requirement: The ingest keeps errors only

The ingest SHALL store each error event of a report as one error log row and SHALL drop every other part of the report unread. It SHALL accept reports without sign-in. It SHALL link a row to an account only from the web session of a same-origin request, never from the report's own contents; native app reports SHALL NOT be linked to an account.

#### Scenario: A report with a session part

- **WHEN** a report holds an error event and a session update
- **THEN** one row is stored for the error and the session update is dropped

#### Scenario: A report that names a user

- **WHEN** a report from the app names a user id in its body
- **THEN** the row is stored without an account

#### Scenario: A report from the signed-in PWA

- **WHEN** the signed-in PWA reports an error from its own origin
- **THEN** the row is linked to that account

### Requirement: Reports cannot flood the log

The ingest SHALL apply grnyte's request rate limit and refuse a report whose content, once decompressed, is above a size cap. It SHALL fold repeats of the same error as server errors are folded: the first report is stored at once, repeats within the following minute are counted and not stored, and the first repeat after that minute is stored with the count.

#### Scenario: A crash loop

- **WHEN** one installation sends the same error 50 times within a minute
- **THEN** one row is stored

#### Scenario: The loop goes on

- **WHEN** the same error arrives again after that minute
- **THEN** a second row is stored, noting the 49 repeats it stood for

#### Scenario: A compressed report

- **WHEN** a gzip-compressed report is small on the wire but above the size cap once decompressed
- **THEN** it is refused
