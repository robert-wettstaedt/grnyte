# Plan review

Status: clean

## Rounds

### Round 1, snapshot `f0302677ce3833ee0220739eb416ecacf210ef96`

**What this proposes** (reader): The repo's instructions stop telling sessions to ask a coordinator for shared devices and to
announce when one is free. `AGENTS.md`, `/grnyte-verify-native` and two messages in `phone.sh` name the slot script's `take`
and `release` instead. A simulator from the slot script becomes the normal case, and a session creates its own
`grnyte-<issue>` simulator only when the owner asks. `phone.sh` gets new wording but no check of who holds the slot. The slot
script, `cleanup.sh` and product code stay as they are.

**How the existing system works, per this plan** (reader): The slot script gives out the phone, the simulators, the native
build and the full check. `take` waits, `keep` is a sign of life, `release` gives back, and a holder that is quiet for 15
minutes loses its slot to the next one who asks. Subagents share their session's slots, and the simulators are listed in a
file outside the repo. `phone.sh take` and `return` are separate: they save and restore the phone's settings through a state
file on the phone. A session that lost its slot leaves that file behind, so the next holder has to run
`phone.sh return --force`.

Claims (grounding): 20 hold, 1 incomplete (#P1), 1 outside the repo (#P10). None contradicted.

### Round 2, snapshot `96b9816b5698fcb743f00adf437e4410c130d758`

**What this proposes** (reader): `AGENTS.md`, `/grnyte-verify-native` and `phone.sh` stop sending sessions to a coordinator and
name the slot script's commands instead. The skill gains rules: take `build`, then a simulator, then `phone`; stop when a
`keep` fails; set a baseline on a shared simulator after the take, and reset it and shut it down before the release. A
session creates its own `grnyte-<issue>` simulator only when the owner asks. `phone.sh` gets new messages for a taken phone,
a refused return, a return and a forced return, but no check of who holds the slot. The slot script, `cleanup.sh` and
product code stay as they are.

**How the existing system works, per this plan** (reader): `take` waits for a slot, `keep` is a sign of life, and `release`
gives the slot back. After 15 quiet minutes a holder loses the slot to the next one who asks, and subagents have their
session's slots. `phone.sh take` and `return` are separate: they save and restore the phone's settings through a state file
on the phone. A session that lost its slot leaves that file behind, so the next holder runs `phone.sh return --force`.

Both reviewers confirm the fixes except P3, P8 and P9. What is left sits on the fixes of round 1 and changes neither the
approach nor the tasks, so it became apply notes and the review stops here (2027-01-01).

## Findings

| #   | raised by         | where          | severity   | claim                                                                                                          | status     | reason                                                        |
| --- | ----------------- | -------------- | ---------- | -------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------- |
| P1  | grounding, reader | tasks.md 1.4   | major      | `phone.sh:75` and the comment in `SKILL.md:112` also say `--force` is for a session that is gone               | fixed      | 1.3, 1.4, design `--force`                                    |
| P2  | grounding, reader | design.md      | major      | nothing covers settings left on a shared simulator                                                             | fixed      | baseline after the take, reset before the release             |
| P3  | reader            | design.md      | major      | two sessions that need two slots can wait for each other, and a simulator is lost during a build               | fixed      | one order of slots, `keep` of the simulator during a build    |
| P4  | reader            | tasks.md 1.4   | major      | after `--force` the message would make the holder release the phone it still needs                             | fixed      | its own message                                               |
| P5  | reader            | design.md      | major      | no rule for a kind the slot script does not have, and no source for the rule on own simulators                 | fixed      | reported as not checked; source named                         |
| P6  | both              | tasks.md 1.4   | apply-note | a stand-in for `adb` alone does not reach the message of a taken phone                                         | fixed      | `curl` too                                                    |
| P7  | both              | tasks.md 2.1   | apply-note | the search can pass while passages remain                                                                      | fixed      | more terms, without case                                      |
| P8  | reader            | design.md      | apply-note | the rule on reviewers has no task and a gap                                                                    | fixed      | the session takes the device first; 1.2                       |
| P9  | reader            | design.md      | apply-note | `keep phone` and a failed `keep` are missing                                                                   | fixed      | added                                                         |
| P10 | grounding         | proposal.md    | apply-note | the owner's switch cannot be checked in the repo                                                               | rejected   | the owner's instructions in this session name the slot script |
| P11 | reader            | .openspec.yaml | apply-note | `check-sheet.mjs` names `phone.sh take` without the slot                                                       | fixed      | `phone.sh`'s usage comment names the slot                     |
| P12 | both              | design.md      | major      | P3 again: two simulators, or a rebuild while holding a device, can still make two sessions wait for each other | apply-note | 1.2: one simulator at a time, release later slots first       |
| P13 | reader            | design.md      | major      | P8 again: nobody keeps the device while a reviewer drives it                                                   | apply-note | 1.2: the subagent repeats `keep`, one at a time               |
| P14 | reader            | design.md      | apply-note | `build` can be lost while waiting for a simulator, or held while waiting for the phone                         | apply-note | 1.2                                                           |
| P15 | both              | design.md      | apply-note | a failed `keep` does not always mean that somebody else has the device                                         | apply-note | 1.2                                                           |
| P16 | both              | design.md      | apply-note | a login against an own stack stays on a shared simulator                                                       | apply-note | 1.2                                                           |
