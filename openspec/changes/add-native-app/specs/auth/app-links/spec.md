## MODIFIED Requirements

### Requirement: grnyte publishes app-link files

grnyte SHALL serve `/.well-known/apple-app-site-association` and `/.well-known/assetlinks.json` as JSON over HTTPS, with no redirect and without sign-in, naming the configured app IDs (`rocks.grnyte` unless configured otherwise) with the team ID and signing certificate fingerprints from configuration. Each file SHALL answer 404 until its own app-specific setting is turned on: the Apple file by a dedicated switch, not by the team ID web sign-in already needs, and the Android file by its certificate fingerprints.

#### Scenario: Apple's fetcher

- **WHEN** the Apple file is switched on and an anonymous request fetches `/.well-known/apple-app-site-association`
- **THEN** it receives 200 with a JSON body, not a redirect to sign-in

#### Scenario: Web sign-in configured, no native app yet

- **WHEN** the team ID is set for web sign-in but the Apple file's switch is off
- **THEN** the Apple file answers 404

#### Scenario: Android not configured

- **WHEN** no Android certificate fingerprint is configured
- **THEN** the Android file answers 404

#### Scenario: Prod names only the store app

- **WHEN** the app IDs are not configured
- **THEN** both files name `rocks.grnyte` only

### Requirement: App links never claim sign-in or API paths

The Apple file SHALL exclude `/auth/*` and `/api/*` before any rule that includes paths, then include only grnyte's content paths (areas, blocks, parking spots, routes, the feed, public profiles, ascents, events, moderation notices and listed region pages), the same list Android's link filters use. A content path SHALL join the list only once the native app can show it. Region pages SHALL be listed one by one, never as a `/regions` prefix. Neither file SHALL claim a page a web flow ends on, the web home (`/explore`), the own-profile tab, invitations, `/settings`, `/notifications`, another account screen or the whole site, so a web flow never jumps into the app mid-flow.

#### Scenario: Plain web sign-in with the app installed

- **WHEN** a person with the app installed signs in on the web with no destination, landing on the web home (`/explore`)
- **THEN** the sign-in ends in the browser

#### Scenario: Sign-in callback on a phone with the app

- **WHEN** a person with the app installed signs in on the web and the provider returns to `/auth/callback`
- **THEN** the return stays in the browser

#### Scenario: Content link

- **WHEN** a person with the app installed taps a link to `/routes/123`
- **THEN** the app may open it

#### Scenario: Moderation notice from a decision mail

- **WHEN** a person with an app that shows moderation notices taps the notice link in a decision mail
- **THEN** the app may open it

#### Scenario: Region page

- **WHEN** a person with an app that shows region pages taps a link to `/regions/4`
- **THEN** the app may open it

#### Scenario: Region sub-page not listed

- **WHEN** a person with the app installed taps a link to a region sub-page that is not listed, such as one added after the app's release
- **THEN** it opens in the browser

#### Scenario: Region screen after a web confirmation

- **WHEN** a person with the app installed confirms a region deletion with Apple on the web and the flow returns to `/regions/4/delete`
- **THEN** it ends in the browser

#### Scenario: New person without a region

- **WHEN** a person with the app installed and no region signs in on the web and is sent to `/regions/new`
- **THEN** it ends in the browser

#### Scenario: Path outside the content list

- **WHEN** a person with the app installed taps a link to `/legal/privacy`
- **THEN** it opens in the browser

#### Scenario: Web link flow with the app installed

- **WHEN** a person with the app installed links Google from settings on the web
- **THEN** the return lands on the web's sign-in methods screen in the browser, not in the app
