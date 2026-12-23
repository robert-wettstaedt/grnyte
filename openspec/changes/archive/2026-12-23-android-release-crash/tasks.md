# Tasks

## 1. Keep rule

- [x] 1.1 `app.config.test.ts` expects the rule in the app config, seen red
- [x] 1.2 `app.config.ts` passes the rule through `expo-build-properties`; `.fallowrc.jsonc` lists the package, which
      Expo loads by name
- [x] 1.3 `apps/native/AGENTS.md`: try a Release build after adding a native module

## 2. Verify

- [x] 2.1 A fresh `npx expo prebuild --platform android` writes the rule to `proguard-rules.pro`
- [x] 2.2 A Release build made from that starts on a phone
- [x] 2.3 prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`
