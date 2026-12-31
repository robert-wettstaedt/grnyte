# Plan review

Status: clean (2026-12-31, after round 2; decisions 1 to 4 and Risks brought in line with the code review)

## Round 1

Snapshot `2bc4c057f`, reader and grounding. 1 blocker, 11 major, 4 apply-notes.

**What this proposes** (reader): A dependency-free Node command, `scripts/slots/cli.mjs`, with `take`, `keep`, `release`, `run` and `status`. Agent sessions on one Mac use it to queue for the phone, a native build, a full check, or a simulator listed in a local file. Slots go out in the order asked, simulators have a total limit, and a holder quiet for 15 minutes loses its slot. State is one SQLite table in `~/.cache`; simulator names stay outside the repo.

**How the existing system works** (reader): One coordinating session hands out devices, builds and checks by message, and every message wakes a session. Each shell call is a new sandboxed process, so only `CLAUDE_CODE_SESSION_ID` identifies a session. `phone.sh` saves and restores the phone's settings but has no queue or expiry. Native builds must be typed as bare calls, so they cannot be wrapped.

**Claims** (grounding): all hold, except the foreground limit (#P13, contradicted) and that background tasks die with the session (#P14, no evidence). Not probed: `node:sqlite` on the Linux CI, a background call of more than 10 minutes.

## Round 2

Snapshot `e4c0ecdab`, reader (fresh) and grounding. #P3 reopened by both, 7 apply-notes. All other rows confirmed. Closed by the convergence stop: #P3 sat on a round 1 fix and was a matter of wording in one task.

**What this proposes** (reader): A Node command without dependencies, `scripts/slots/cli.mjs`, with `take`, `keep`, `release`, `run` and `status`. Agent sessions on one Mac use it to queue for the phone, one native build, one full check, or a simulator from a private local file. The session is the holder, except that each `run` is a claim of its own. Slots go out in the order asked, and a holder that is quiet for 15 minutes loses its slot. The two doc lines count only where the owner's instructions name the command.

**How the existing system works** (reader): One coordinating session hands out devices, builds and checks by message, and every message wakes a session. Each shell call is a new sandboxed process, so the session id identifies the caller, and background calls can outlive their session. `phone.sh` saves and restores the phone's settings, and `return --force` clears those of a session that is gone. Native builds must be typed as bare calls, so they cannot be wrapped.

## Findings

| #    | Raised by         | Where          | Severity   | Claim                                               | Status | Reason                                                                                           |
| ---- | ----------------- | -------------- | ---------- | --------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------ |
| #P1  | reader            | design.md:47   | major      | Two subagents share one `take`                      | fixed  | Decision 2: the session holds, one subagent at a time; usage says so                             |
| #P2  | reader            | proposal.md:21 | major      | An expired phone cannot be used: `phone.sh` refuses | fixed  | Decision 2 and task 2.2 name `phone.sh return --force`                                           |
| #P3  | reader            | tasks.md:13    | major      | Contrary rules stay in the skill                    | fixed  | The "Build and run" rule is changed; the rest holds until the switch, follow-up issue (task 2.3) |
| #P4  | reader            | proposal.md:20 | major      | Two authorities after the merge                     | fixed  | The lines count only where the owner's instructions name the command                             |
| #P5  | reader            | tasks.md:17    | major      | Needs a local file nobody creates                   | fixed  | Task 3.1                                                                                         |
| #P6  | reader            | design.md:65   | major      | `run` stopped while its command runs                | fixed  | Decision 4, scenario, test                                                                       |
| #P7  | reader            | design.md:53   | major      | `release` during a waiting `take`                   | fixed  | Decision 3, scenario, test                                                                       |
| #P8  | reader            | proposal.md:10 | major      | Kinds half defined                                  | fixed  | Decision 3, scenario, test                                                                       |
| #P9  | reader            | proposal.md:5  | major      | "Full check" undefined                              | fixed  | Decision 4, task 2.2                                                                             |
| #P10 | reader            | design.md:53   | apply-note | `take` prints the deadline and `keep`               | fixed  | Decision 3                                                                                       |
| #P11 | reader            | design.md:64   | apply-note | `keep` follows the claim's id                       | fixed  | Decision 4                                                                                       |
| #P12 | reader, grounding | tasks.md:18    | apply-note | Type check left out without a reason                | fixed  | Decision 6                                                                                       |
| #P13 | grounding         | design.md:9    | blocker    | A foreground call is not ended by its timeout       | fixed  | Context, decision 3 (two running `take`s)                                                        |
| #P14 | grounding         | design.md:64   | major      | A background `keep` can outlive its session         | fixed  | Decision 4 (`CLAUDE_PID`), scenario, tests                                                       |
| #P15 | grounding         | tasks.md:5     | major      | 1.1 tests a command that 1.2 creates                | fixed  | Task 1.1 creates it                                                                              |
| #P16 | grounding         | tasks.md:17    | apply-note | A temp `HOME` breaks the version manager's `node`   | fixed  | Tasks 1.1, 3.1                                                                                   |
| #P17 | reader, grounding | design.md:75   | apply-note | Only `ESRCH` means gone                             | fixed  | Decision 4                                                                                       |
| #P18 | reader, grounding | design.md:75   | apply-note | A waiting `run` has no command yet                  | fixed  | Decision 4                                                                                       |
| #P19 | grounding         | design.md:59   | apply-note | Two of a kind held: `release <kind>` is unclear     | fixed  | Decision 2, test                                                                                 |
| #P20 | reader            | design.md:49   | apply-note | The rule for subagents leaves out `build`           | fixed  | Decision 2                                                                                       |
| #P21 | reader            | design.md:51   | apply-note | `release` and the session's own `run`               | fixed  | Decision 2                                                                                       |
| #P22 | reader            | tasks.md:14    | apply-note | The follow-up issue has to be filled                | fixed  | Task 2.3                                                                                         |
| #P23 | reader            | tasks.md:18    | apply-note | Who writes the local file                           | fixed  | Task 3.1                                                                                         |
