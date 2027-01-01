#!/usr/bin/env bash
# Take the shared Android phone for this checkout, and return it as it was.
# First get the phone slot: node scripts/slots/cli.mjs take phone
#   phone.sh take <metro-port> [build.apk] [port...]   phone.sh return [--force]
set -euo pipefail

ADB=${ADB:-$(command -v adb || echo "${ANDROID_HOME:-$HOME/Library/Android/sdk}/platform-tools/adb")}
APP=rocks.grnyte.dev
# The state lives on the phone, so any checkout can return it.
STATE=/data/local/tmp/grnyte-phone.state
ROOT=$(cd "$(dirname "$0")/../../.." && pwd)
SLOTS='node scripts/slots/cli.mjs'

die() { echo "phone: $*" >&2; exit 1; }
# The one real device, never an emulator: its settings are someone's daily ones.
SERIAL=${ANDROID_SERIAL:-$("$ADB" devices </dev/null | awk -F'\t' 'NR > 1 && $2 == "device" && $1 !~ /^emulator-/ { print $1 }')}
[ -n "$SERIAL" ] && [ "$(echo "$SERIAL" | wc -l)" -eq 1 ] || die "need exactly one phone attached, found: ${SERIAL:-none}"

adb() { "$ADB" -s "$SERIAL" "$@" </dev/null; }
phone() { adb shell "$@" | tr -d '\r'; }
# "Override size: 1x2" wins over "Physical size: 3x4"; no override means reset.
override() { local out; out=$(phone wm "$1") || return; out=$(echo "$out" | sed -n 's/^Override [a-z]*: //p'); echo "${out:-reset}"; }
# `settings put <ns> <key> null` would store the word, so an unset or empty key is deleted.
setting() { if [ -z "$3" ] || [ "$3" = null ]; then phone settings delete "$1" "$2" >/dev/null; else phone settings put "$1" "$2" "$3"; fi; }
owner() { phone cat "$STATE" | sed -n 's/^owner=//p'; }

take() {
  local metro=${1:-} apk='' ports=() arg
  [[ $metro =~ ^[0-9]+$ ]] || die "usage: phone.sh take <metro-port> [build.apk] [port...]"
  shift
  for arg in "$@"; do
    if [[ $arg == *.apk ]]; then
      [ -f "$arg" ] || die "no such file: $arg"
      apk=$arg
    elif [[ $arg =~ ^[0-9]+$ ]]; then
      ports+=("$arg")
    else
      die "not a port or an .apk: $arg"
    fi
  done

  # Metro names its project in this header: another checkout's Metro on the port would serve its code.
  local served
  served=$(curl -sI -m 5 "http://localhost:$metro/status" | tr -d '\r' | awk 'tolower($1) == "x-react-native-project-root:" { print $2 }' || true)
  [ "$served" = "$ROOT/apps/native" ] ||
    die "port $metro serves '${served:-nothing}', not $ROOT/apps/native. Start this checkout's Metro there."

  if phone test -e "$STATE"; then die "not returned by $(owner). If you hold the phone slot, run 'phone.sh return --force' first. If not: $SLOTS take phone"; fi

  # One assignment per read: a failed read stops here and never becomes saved state.
  local size density font rotation night services enabled reverse
  size=$(override size)
  density=$(override density)
  font=$(phone settings get system font_scale)
  rotation=$(phone wm user-rotation)
  night=$(phone cmd uimode night)
  services=$(phone settings get secure enabled_accessibility_services)
  enabled=$(phone settings get secure accessibility_enabled)
  reverse=$(adb reverse --list)
  {
    printf '%s\n' "owner=$(basename "$ROOT")" "size=$size" "density=$density" "font_scale=$font" "rotation=$rotation" \
      "night=${night#Night mode: }" "a11y_services=$services" "a11y_enabled=$enabled"
    echo "$reverse" | awk 'NF >= 3 { print "reverse=" $2 " " $3 }'
  } | "$ADB" -s "$SERIAL" shell "cat > $STATE"

  adb reverse tcp:8081 "tcp:$metro" >/dev/null
  for arg in ${ports[@]+"${ports[@]}"}; do adb reverse "tcp:$arg" "tcp:$arg" >/dev/null; done
  if [ -n "$apk" ]; then adb install -r "$apk"; fi
  phone am force-stop "$APP"
  phone input keyevent KEYCODE_WAKEUP
  echo "phone: taken. Phone port 8081 reaches Metro on $metro. Run 'phone.sh return' when done."
}

give_back() {
  phone test -e "$STATE" || die "nothing to return: no state on the phone"
  [ "$(owner)" = "$(basename "$ROOT")" ] || [ "${1:-}" = --force ] ||
    die "taken by $(owner), not this checkout. Only if you hold the phone slot: 'phone.sh return --force'."
  local state
  state=$(phone cat "$STATE")
  get() { echo "$state" | sed -n "s/^$1=//p"; }

  phone am force-stop "$APP"
  if [ "$(get size)" = reset ]; then phone wm size reset; else phone wm size "$(get size)"; fi
  if [ "$(get density)" = reset ]; then phone wm density reset; else phone wm density "$(get density)"; fi
  setting system font_scale "$(get font_scale)"
  phone wm user-rotation "$(get rotation)"
  phone cmd uimode night "$(get night)" >/dev/null
  setting secure enabled_accessibility_services "$(get a11y_services)"
  setting secure accessibility_enabled "$(get a11y_enabled)"
  adb reverse --remove-all
  get reverse | while read -r from to; do adb reverse "$from" "$to" >/dev/null; done
  phone rm "$STATE"
  phone input keyevent KEYCODE_SLEEP
  if [ "${1:-}" = --force ]; then
    echo "phone: returned for $(get owner). Now take it: phone.sh take <metro-port>"
  else
    echo "phone: returned. When your session is done with it: $SLOTS release phone"
  fi
}

case ${1:-} in
  take) shift; take "$@" ;;
  return) shift; give_back "$@" ;;
  *) die "usage: phone.sh take <metro-port> [build.apk] [port...] | phone.sh return [--force]" ;;
esac
