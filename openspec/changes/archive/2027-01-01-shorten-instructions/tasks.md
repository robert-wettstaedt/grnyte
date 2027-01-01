# Tasks

## 1. Text

- [x] 1.0 Write the fate table outside the repo: every old statement, kept, shortened, moved or removed with the reason. Check: no statement of the nine files is without a fate.
- [x] 1.1 Root `AGENTS.md`: one place per rule as in `design.md`, and when a plan waits for a go-ahead. Check: each rule of `design.md`'s table stands once, and the rules that comments in code point to are still there.
- [x] 1.2 `grnyte-verify-native/SKILL.md`: no emulator, the two TalkBack corrections (focus with Android's `hid` tool: rest about 1.2 s, double-tap to activate, a new X and Y for every touch; "Display speech output" off by hand), no copy of `apps/native/AGENTS.md`, "Cleaning up" without what `cleanup.sh` prints; create `simulator.md` beside it. Check: `grep -i emulator` finds only the sentence that rules it out.
- [x] 1.3 `grnyte-verify/SKILL.md`: shorten, point to `simulator.md`; create `secure-context.md` beside it. Check: both links resolve.
- [x] 1.4 `start-issue/SKILL.md`: one step for going on after the plan, no copies of the gates, no wrong base branch; step 10's line on the phone follows the owner's answer on when it is used. Check: `review-loop`'s references to steps 7 and 9 still fit.
- [x] 1.5 `schema-change` and `scaffold-entity`: each shared rule once. Check: each names the other skill where it leaves a rule out.
- [x] 1.6 Remove `add-i18n-keys` and its link; the root's i18n line takes the rules that `design.md` names. Check: no tracked file outside `openspec/changes/` names it. The sandbox may not delete the link, so only the index loses it, and the owner deletes the link before `cleanup.sh`, or removes the worktree.
- [x] 1.7 `apps/web/AGENTS.md` and `packages/shared/AGENTS.md`: shorten. Check: the rules that comments in code point to are still there.

## 2. Proof

- [x] 2.1 Check that every file, script, command and section named in the new text exists.
- [x] 2.2 A reviewer compares old and new statement by statement and reads each skill cold; every loss that the fate table does not explain is restored.
- [x] 2.3 Run prettier over the touched paths (it skips `.agents/`) and `npm run issues:gate -- shorten-instructions --draft`. The rest of the usual sweep checks code, and only Markdown changes here.
