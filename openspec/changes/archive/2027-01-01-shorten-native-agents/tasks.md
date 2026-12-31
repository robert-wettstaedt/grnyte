# Tasks

## 1. Text

- [x] 1.1 Give every statement of `apps/native/AGENTS.md` its fate in a table outside the repo, checked against code, tests, lint rules and the other instruction files.
- [x] 1.2 Create the rule files listed in `design.md` under `apps/native/.claude/rules/`, each with `paths:`.
- [x] 1.3 Rewrite `apps/native/AGENTS.md` to what holds for the whole app, with the list of rule files.

## 2. Proof

- [x] 2.1 Check that every `paths:` glob matches at least one tracked file, and that each moved rule names or concerns files that its globs match, except for a folder that a rule names for later (`plugins/`).
- [x] 2.2 Let an agent with a fresh context read one ordinary file per rule file, a file where one of its rules would be broken, and note which rule files loaded.
- [x] 2.3 Check that every name in backticks in the new text exists in the code, and that the sections other files point to are still there.
- [x] 2.4 A reviewer compares old and new statement by statement; every loss that the table does not explain is restored.
- [x] 2.5 Run prettier over the touched paths and `npm run issues:gate -- shorten-native-agents --draft`. The rest of the usual sweep checks code, and only Markdown changes here.

## Discovered

- [ ] [later] #1962 `apps/native/AGENTS.md` does not load when a file of the app is read, because no `CLAUDE.md` stands beside it.
