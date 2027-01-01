# development/agent-gates Specification

## Purpose

Checks and instructions that keep agents on the repo's workflow rules.

## Requirements

### Requirement: The native tsconfig keeps its generated type entries

The native app's `tsconfig.json` SHALL keep `.expo/types/**/*.ts` and `expo-env.d.ts` in `include`, and a
Node test SHALL fail when either is missing so that a rewrite by `expo start` cannot be committed.

#### Scenario: A tool rewrites the tsconfig

- **WHEN** `apps/native/tsconfig.json` has an `include` without `.expo/types/**/*.ts` or `expo-env.d.ts`
- **THEN** `npm run test:run -w @grnyte/native` fails on `src/tsconfig.test.ts`

#### Scenario: The checked-in tsconfig

- **WHEN** `npm run test:run -w @grnyte/native` runs on the repository's tsconfig
- **THEN** the tsconfig test passes
