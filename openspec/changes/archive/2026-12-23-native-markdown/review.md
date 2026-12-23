# Plan review

Status: clean (2026-12-23). The plan is `add-native-app` decision 30, reviewed there; this change adds no decision.
Subtraction found two things to share before the app builds on them: the transform chain and the rule for a reference
without a row, which the app would otherwise copy. The tests each group writes first are named in `tasks.md`.
