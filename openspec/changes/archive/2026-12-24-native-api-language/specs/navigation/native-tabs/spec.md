# Spec Delta

## ADDED Requirements

### Requirement: A new account starts with the app's language

The native app SHALL send its language of the moment with every call to the app API, so that an account created in the app starts with that language as its email and notification language.

#### Scenario: Signing up in German

- **WHEN** a person whose app runs in German creates an account in the app
- **THEN** their email and notification language starts as German

#### Scenario: The language changes while the app runs

- **WHEN** a person switches the app from English to German in the system settings and then creates an account
- **THEN** their email and notification language starts as German
