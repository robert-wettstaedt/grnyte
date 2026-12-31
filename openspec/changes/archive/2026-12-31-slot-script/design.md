# Design

## Context

Agent sessions run in git worktrees of this repo, each shell command in its own macOS sandbox. Four facts shape the design. The first two were tried from a sandboxed worktree session:

- The sandbox allows writes to `~/.cache` from every worktree. `~/.config/grnyte` can be read but not written. It already holds the issue sync's private denylist.
- Every shell call is a new process, so a process id does not identify a session. Claude Code sets `CLAUDE_CODE_SESSION_ID` in every shell call of a session.
- A foreground shell call may last 10 minutes at most. After that the tool moves it to the background or ends it. A call started in the background has no such limit, and the session is woken once, when it exits.
- Native build commands (`./gradlew`, `npx expo run:ios`) leave the sandbox only when typed as a call of their own (`/grnyte-verify-native`, "Build and run"). A wrapper around them would keep them inside, and they would fail.

No screens, synced streams, server reads, mutators, remote functions or schema changes are involved. There is no Look section because nothing visible in the apps changes.

## Existing facilities checked

| Facility                             | Why not, or why                                                                                                                                                                                       |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `flock`                              | Not on macOS.                                                                                                                                                                                         |
| `lockf` (macOS)                      | Holds a lock only while one command runs, so it cannot hold the phone across many shell calls, and it has no list of who waits. Not on the Linux CI.                                                  |
| `shlock` (macOS)                     | Ties the lock to a process id, which a session does not have.                                                                                                                                         |
| atomic `mkdir`                       | Works, but a process that dies inside the critical section leaves the folder behind, and the script would need its own recovery.                                                                      |
| `phone.sh`'s state file on the phone | Saves and restores the phone's settings. It has no queue, no expiry, and covers the phone only. It stays as it is.                                                                                    |
| **`node:sqlite`**                    | Chosen. `BEGIN IMMEDIATE` makes each step atomic, the system drops the lock of a process that dies, and `timeout` waits for a busy database. It is part of Node 24, and works on macOS and on the CI. |

## Decisions

### 1. State in `~/.cache/grnyte-slots/slots.db`, configuration in `~/.config/grnyte/slots.json`

One table `claims`: `id` (ascending, the order of asking), `wants` (what was asked for), `slot` (null while waiting), `holder`, `label`, `run`, `since`, `seen`. A claim is one session's request, waiting or holding.

The configuration, with invented names:

```json
{
  "openSimulators": 4,
  "simulators": {
    "iphone": { "example-iphone-1": "<UDID>", "example-iphone-2": "<UDID>" },
    "ipad": { "example-ipad-1": "<UDID>" }
  }
}
```

The keys under `simulators` are kinds. `phone`, `build` and `check` are fixed in the script, because their names give nothing away. The configuration is rejected with a clear message when it is missing, is not valid JSON, has no whole number of at least 1 as `openSimulators`, has a kind without simulators or a simulator without an id, uses a name twice (as a slot or a kind), or has one id under two names.

### 2. A session is the holder

The holder is `CLAUDE_CODE_SESSION_ID`. Without it, in the owner's own terminal, it is `terminal`. The label people read is the checkout's folder name, plus the first eight characters of the session id when there is one. Two sessions in the main checkout therefore stay apart, and a session that moves from the main checkout into its worktree keeps its slots.

Subagents share their session's id, so a slot belongs to the session as a whole. The session takes the phone, a simulator or the build, and lets one subagent at a time work with it. The usage text says so. `run` is the exception (decision 4).

`release` and `keep` only ever touch the caller's own claims, so a non-holder is refused. They leave the session's `run` claims alone. When a session holds two simulators of a kind, `keep` and `release` refuse the kind and ask for the name.

There is no `--force`: a slot whose holder is gone frees itself after 15 minutes. The phone's settings are a separate matter: `phone.sh` keeps the gone session's saved ones on the phone and refuses the next `phone.sh take`. Its `phone.sh return --force` is made for that, and the line in `/grnyte-verify-native` names it.

### 3. `take` waits, and repeating it keeps the place

`take <slot>` adds a claim, then looks once a second until it holds the slot, prints the slot (with a simulator's UDID), the 15 minutes and the commands `keep` and `release`, and exits 0. A session runs it as a background task: it is woken once, when it has the slot. When a call is cut off, the claim stays, and the same `take` again continues at the same place. Two running `take`s of one session for the same slot work on the same claim, and both report it. When one session waits for a kind and for a simulator of that kind by name, getting the named one ends both waits. If the kind is served with another one, the wait for the name goes on. `take` for a slot the session already holds succeeds at once and counts as a sign of life.

A kind stands for the simulator of that kind that the session already holds, in `take`, `keep` and `release` alike. So a repeated `take iphone` never claims a second one. A session that needs two of a kind asks for them by name.

When its claim disappears while a `take` waits, because the session released it or the Mac slept for more than 15 minutes, the `take` ends with an error and does not ask again.

A waiter counts as present while its last look is under 30 seconds old. A waiter that is not present is passed over but keeps its place, so a dead one never holds up the queue for longer than 30 seconds. After 15 minutes its claim goes.

Each step is one transaction: drop other sessions' claims older than 15 minutes, refresh the own claim, then go through the present waiters in the order they asked and set aside the first free matching slot for each. The caller gets its slot only from its own step. A slot set aside for somebody else is not written, so a waiter that dies never receives one.

A waiter whose slot is busy does not hold up one behind it that wants a different, free slot. When the simulator limit is reached, the next opening goes to the first waiter who can use it.

### 4. Signs of life: `keep` and `run`

- `keep <slot>` is one sign of life. It fails, and says so, when the session no longer holds the slot.
- `keep <slot> <minutes>` (at most 30) stays running and gives a sign of life every second until the time is up or the slot is released. A session starts it in the background beside a long native build, which cannot be wrapped (see Context). It follows the claim, not the slot's name, so an old one never keeps a later claim alive. The limit bounds a forgotten one. In an agent session it works for `build` only: an idle session with a background `keep` would block a device for the whole time. A terminal, which has no session id, may keep every slot for minutes.
- A full check is a workspace's or the root's whole test run, type check, or lint over a whole workspace or the repo. A single test file, and prettier or eslint over one's own paths, need no slot.
- `run <slot> -- <command>` waits for the slot, runs the command, keeps the slot alive meanwhile, gives it back and exits with the command's exit code. It prints which slot it got, with a simulator's UDID. It fits full checks. Each `run` is a claim of its own (`run` holds a random id), so two subagents of one session still run their checks one after the other. A `run` for a slot that its own session holds or waits for through `take`, by name or by kind, is refused, because it could wait for itself. A `run` that is stopped while it waits gives up its place, because nothing can repeat the same `run`. The command runs in a process group of its own, because `npm test` starts further processes. A `run` that is stopped while its command runs passes every signal on to the group, waits for the command to end, gives the rest of the group two seconds to clean up, ends what is left, and only then gives the slot back. It does the same when a signal from elsewhere kills only the command.
- A background command can outlive its session. A waiting `take` or `run` and a running `keep` therefore stop when the process in `CLAUDE_PID`, which Claude Code sets in every shell call, no longer exists. Only `ESRCH` means that: the sandbox answers `EPERM` for a living process. Without the variable they skip the check. A `run` whose command has started ends it.
- A `run` ends its command after 20 minutes, counted from `since` in the table, or when its session is gone: SIGTERM to the group, SIGKILL after five seconds for a command that ignores it. It says why and exits with 1. A hung command would otherwise hold the slot for as long as it lives. Time that the Mac sleeps counts. The limits also hold for a `run` that has lost its slot.

Rejected: letting a session claim a longer time up front (`take build 60`). A dead session would then block the slot for the whole time. Also rejected: reading the session's activity from Claude Code's own transcript files. They are undocumented, and an active session that forgot a slot would keep it forever.

- The limits come from what agent sessions did in four days, about twice the longest run that succeeded:

| What                         | Count | Median  | Longest  | Limit                 |
| ---------------------------- | ----- | ------- | -------- | --------------------- |
| Native build                 | 58    | 4 min   | 13.7 min | 30 min (`keep build`) |
| Test run, type check or lint | 562   | 0.7 min | 10.1 min | 20 min (`run`)        |

The quiet limit is 15 minutes. Between two uses of the phone, 95 of 100 gaps were under 10 minutes. A limit of 10 minutes would have run out in 127 gaps, 15 minutes in 94, and in 56 of those the session was working all the time, though maybe on something else. A shorter limit would therefore take the phone from more sessions that still use it. A single `keep` prevents that.

### 5. Holding one slot while waiting for another

Waiting is no sign of life for the slots a session already holds. If two sessions each hold what the other wants, the 15 minutes end the deadlock.

### 6. Modules

`scripts/slots/config.mjs` reads and checks the configuration, `queue.mjs` holds the table and the rules, `cli.mjs` is the command. Plain `.mjs`, as in `scripts/ci/`, so that it starts with `node` alone, also in a worktree without `node_modules`. No `tsconfig` covers the root's scripts except `scripts/issue-sync`, so there is nothing to type check.

## Risks

- The Mac sleeps for more than 15 minutes: on waking, whoever looks first may take a slot from a session that still works. `keep` and `run` then report the loss. Accepted, because a sleeping Mac is quiet for every session.
- A session that ignores the script can still use a device. The script hands out slots and cannot enforce them.
- `/clear` may give a session a new id. It can then not release what it held, and the slot frees itself after 15 quiet minutes, which start only when a running `keep build` has ended.
- A process that leaves the process group of a `run`'s command, as a daemon does, is not ended with it.
- A shell command killed with SIGKILL gives nothing back. Its slot frees itself after 15 minutes. A command that such a `run` had started goes on without the slot.
