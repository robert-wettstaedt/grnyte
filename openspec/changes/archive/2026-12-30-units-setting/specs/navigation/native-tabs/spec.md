## MODIFIED Requirements

### Requirement: Settings choose the grade scale and the units

The native app's settings SHALL offer the grade scale (Font or V-scale) and the units (automatic, metric or imperial), saved to the account as the email and notification language is. Every distance and temperature in the app SHALL follow the units setting, also on a page that is already open. Only with automatic SHALL the phone's region decide.

#### Scenario: Switching to the V-scale

- **WHEN** a person picks the V-scale
- **THEN** grades in the app show in the V-scale

#### Scenario: Metric on a phone set to the US

- **WHEN** a person with metric units opens a place on a phone whose region is the US
- **THEN** the place's distance shows in metres or kilometres

#### Scenario: Changing the units with a place open

- **WHEN** a person with a place open picks imperial in the settings and goes back to the place
- **THEN** its distance shows in feet or miles without a restart
