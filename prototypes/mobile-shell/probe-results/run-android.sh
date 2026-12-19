#!/bin/zsh
# Usage: run-android.sh <kind>   Runs one list variant on the Pixel and prints frame statistics.
: "${ANDROID_SERIAL:?set ANDROID_SERIAL to the phone's adb serial}"
PKG=rocks.grnyte.shellpoc
OUT="${OUT:-/tmp/mobile-shell-list}"; mkdir -p "$OUT"
kind=$1
tap() { # tap the centre of the node with resource-id $1
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1
  adb shell cat /sdcard/ui.xml > "$OUT/ui.xml"
  xy=$(python3 - "$1" "$OUT/ui.xml" <<'PY'
import re,sys
s=open(sys.argv[2]).read()
m=re.search(r'resource-id="%s"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"'%re.escape(sys.argv[1]),s)
if m:
    a=list(map(int,m.groups())); print((a[0]+a[2])//2,(a[1]+a[3])//2)
PY
)
  [ -z "$xy" ] && { echo "node $1 not found"; return 1; }
  adb shell input tap ${=xy}
}
adb shell input keyevent KEYCODE_WAKEUP
adb shell am force-stop $PKG
adb logcat -c
adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
sleep 4
tap "list-$kind" || exit 1
sleep 3
adb shell input swipe 540 1500 540 400 200   # raise the sheet to full height
sleep 2
adb shell screencap -p /sdcard/s.png && adb pull /sdcard/s.png "$OUT/android-$kind-top.png" >/dev/null 2>&1
adb shell dumpsys gfxinfo $PKG reset >/dev/null
tap start
sleep 0.5
for i in 1 2 3 4 5 6 7 8 9 10 11 12; do adb shell input swipe 540 1900 540 500 90; sleep 0.25; done
adb shell screencap -p /sdcard/s.png && adb pull /sdcard/s.png "$OUT/android-$kind-fling.png" >/dev/null 2>&1
sleep 2.5
for i in 1 2 3 4; do adb shell input swipe 540 600 540 2000 90; sleep 0.25; done
sleep 2.5
tap stop
sleep 1
echo "== $kind"
adb logcat -d -s ReactNativeJS | grep LISTPROBE | tail -1 | sed 's/.*LISTPROBE //'
adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb shell cat /sdcard/ui.xml | grep -o 'text="mount [0-9]* ms' | head -1
adb shell dumpsys gfxinfo $PKG | grep -E "Total frames|Janky frames:|50th|90th|95th|99th percentile" | head -6
adb shell dumpsys meminfo $PKG | grep -E "TOTAL PSS|TOTAL:" | head -1
