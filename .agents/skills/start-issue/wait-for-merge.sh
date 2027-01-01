#!/usr/bin/env bash
# Ends when a pull request is merged or closed, so that a session with this in the background wakes up.
#   wait-for-merge.sh <pull request number>
set -euo pipefail

[[ $# -eq 1 && $1 =~ ^[0-9]+$ ]] || { echo 'usage: wait-for-merge.sh <pull request number>' >&2; exit 2; }

fails=0
while :; do
  if state=$(gh pr view "$1" --json state --jq .state); then
    fails=0
    [ "$state" = OPEN ] || { echo "Pull request $1: $state"; exit 0; }
  elif (( ++fails >= 30 )); then
    echo "Pull request $1: GitHub did not answer 30 times in a row, gave up" >&2
    exit 1
  fi
  sleep "${WAIT_SECONDS:-60}"
done
