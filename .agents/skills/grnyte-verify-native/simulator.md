# Driving a simulator from the shell

For Safari in a simulator, and for the app where the session has no simulator tool. None of this needs a desktop
permission. Xcode 27 has no Simulator.app; DeviceHub.app is its GUI and has no command line for posture or rotation.

## `idb`: read, tap, type

`simctl` cannot tap or type. `idb` is in `/opt/homebrew/bin`. Start one long-lived companion per
simulator. Without `--only simulator` the companion hangs while it looks for physical devices.

```sh
nohup idb_companion --udid <UDID> --only simulator > "$TMPDIR/comp.json" 2> "$TMPDIR/comp.log" &
cat "$TMPDIR/comp.json"                      # {"grpc_port":N}
C=localhost:<N>
idb --companion $C describe                  # confirms it is attached
idb --companion $C ui describe-all           # accessibility tree
idb --companion $C ui tap <x> <y>
idb --companion $C ui text "The Roof"        # types into the focused field
idb --companion $C ui swipe <x1> <y1> <x2> <y2> --duration 0.4
idb --companion $C ui key 40                 # HID usage: 40 Return, 41 Escape
idb --companion $C ui button HOME            # also APPLE_PAY, LOCK, SIDE_BUTTON, SIRI
idb --companion $C ui --help                 # rotate, pinch, multi-tap
```

- Coordinates are points, screenshots are pixels: divide by the screen's scale (3 on an iPhone 17 Pro, 402x874 pt).
- `ui swipe` moves at constant speed and lifts at the end, so chained swipes are separate flicks. For one held drag
  over several points, use idb's gRPC client: `DOWN(p0)..DOWN(pn), UP` (example: `brand/capture/rig.py`).

## `hinge`: iPhone Duo

`brew install artemnovichkov/tap/hinge`. Poses are `hinge close`, `half`, `open` or `hinge <deg>`; also `rotate`,
`orient`, `posture` and `screenshot`.

## `simctl`: the rest

```sh
xcrun simctl list devices booted
xcrun simctl openurl booted "<url>"
xcrun simctl io booted screenshot "$TMPDIR/s1.png"
xcrun simctl ui booted appearance dark       # or light
```

With more than one simulator booted, pass the UDID in place of `booted`. In the sandbox `xcrun` prints `couldn't create
cache file ... xcrun_db-...`, and `simctl io` prints `Detected file type` or `No display specified`: noise, not failures.
