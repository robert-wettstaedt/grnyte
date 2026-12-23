# Plan review

Status: clean (2026-12-23). The plan is `add-native-app` decision 34, reviewed there; this change adds no
decision. Subtraction found one thing to remove first: the temporary map screen's inline directions call. The
tests each task writes first are named in `tasks.md`.

# Code review

Status: clean after round 2 (2026-12-23). Left as is: the device id lookup for a row made offline exists here and
in the PWA's favorite write; sharing it would change the PWA.
