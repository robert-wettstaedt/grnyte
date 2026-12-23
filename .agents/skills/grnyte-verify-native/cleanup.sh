#!/usr/bin/env bash
# List or delete what one issue's worktree left on this machine.
#   cleanup.sh list|builds|all <issue, or its worktree's full name>
set -euo pipefail

usage="usage: cleanup.sh list|builds|all <issue, or its worktree's full name>"
die() { echo "cleanup: $*" >&2; exit 1; }

MODE=${1:-}
NAME=${2:-}
[[ $MODE =~ ^(list|builds|all)$ && $# -eq 2 ]] || die "$usage"
# The number is what keeps `grnyte-gotrue` and the other shared stacks out of reach.
[[ $NAME =~ ^([0-9]+)(-[A-Za-z0-9._-]+)?$ ]] || die "not an issue or a worktree name that starts with one: '$NAME'"
ISSUE=${BASH_REMATCH[1]}

HERE=$(pwd -P)
cd "$(dirname "$0")"
WORKTREES=$(git worktree list --porcelain)
MAIN=$(echo "$WORKTREES" | sed -n '1s/^worktree //p')
[ -n "$MAIN" ] || die 'cannot find the main checkout'

# --- Whose is it ---

WT='' SIBLINGS=''
while read -r path; do
  base=${path##*/}
  if [ "$base" = "$NAME" ]; then
    WT=$path
  elif [[ $base == "$ISSUE" || $base == "$ISSUE"-* ]]; then
    SIBLINGS="$SIBLINGS$path"$'\n'
  fi
done < <(echo "$WORKTREES" | sed -n '2,$s/^worktree //p')
# A bare issue number stands for its worktree while there is only one.
if [ -z "$WT" ] && [ "$NAME" = "$ISSUE" ] && [ -n "$SIBLINGS" ]; then
  [ "$(echo -n "$SIBLINGS" | grep -c '')" -eq 1 ] || die "issue $ISSUE has several worktrees, name one:"$'\n'"$SIBLINGS"
  WT=${SIBLINGS%$'\n'} SIBLINGS=''
fi
SLUG=${WT:+${WT##*/}}
SLUG=${SLUG:-$NAME}
# A pattern for where the worktree is, or where it was.
OWN_DIR=$(sed 's/[][(){}.+*?^$|\\]/\\&/g' <<<"${WT:-$MAIN/.claude/worktrees/$SLUG}")
if [ -z "$WT" ] && [ "$NAME" = "$ISSUE" ]; then OWN_DIR="$OWN_DIR(-[^/ ]*)?"; fi

under() { [[ $1 == "$2" || $1 == "$2"[-_]* ]]; }
# yes: named after this worktree. unclear: another worktree could own it, or it names the issue some other way. no: the rest.
owned() {
  local rest=${1#grnyte-} path answer=no
  if [[ $1 =~ (^|[^0-9])$ISSUE([^0-9]|$) ]]; then answer=unclear; fi
  if [ "$rest" != "$1" ] && { under "$rest" "$SLUG" || { [ -z "$SIBLINGS" ] && under "$rest" "$ISSUE"; }; }; then
    answer=yes
    while read -r path; do
      path=${path##*/}
      if [ ${#path} -gt ${#SLUG} ] && under "$rest" "$path"; then answer=unclear; fi
    done <<<"$SIBLINGS"
  fi
  echo "$answer"
}

# --- What there is ---

# NOTES are for the owner, NEXT is what the agent does itself.
BUILDS=() REST=() UNCLEAR=() NOTES=() NEXT=()
kb() { du -sk "$1" 2>/dev/null | awk '{ print $1 }' || true; }
human() { awk -v k="${1:-0}" 'BEGIN { if (k >= 1048576) printf "%.1f GB", k / 1048576; else printf "%d MB", (k + 512) / 1024 }'; }
# An item is kind, kilobytes, id and label; the id is what the delete step gets.
SEP=$'\x1f'
item() { local IFS=$SEP; echo "$*"; }
add() {
  case $(owned "$1") in
    yes) REST+=("$(item "$2" "${3:-0}" "$4" "$5")") ;;
    unclear) UNCLEAR+=("$5") ;;
  esac
}

# Xcode keeps the packages it downloaded as git checkouts, and the sandbox forbids deleting a .git/config or a hook.
# Half a checkout breaks the next build, so `builds` keeps them, and the info.plist that says whose folder it is.
KEEP='SourcePackages|info.plist'
add_xcode() {
  local dir=$1 label=$2 packages
  packages=$(find "$dir" -maxdepth 3 -type d -name SourcePackages -prune -exec du -sk {} + 2>/dev/null | awk '{ s += $1 } END { print s + 0 }')
  if [ "$MODE" = all ] || [ "$packages" -eq 0 ]; then
    BUILDS+=("$(item xcode "$(kb "$dir")" "$dir" "$label")")
  else
    BUILDS+=("$(item xcode $(($(kb "$dir") - packages)) "$dir" "$label, without its downloaded packages ($(human "$packages"), all only)")")
  fi
}
delete_xcode() {
  local child
  if [ -z "$(find "$1" -maxdepth 3 -type d -name SourcePackages -prune 2>/dev/null)" ]; then
    rm -rf "$1"
  elif [ "$MODE" = all ]; then
    rm -rf "$1" 2>/dev/null || [ "$(kb "$1")" -lt 1024 ] || return 1
    if [ -e "$1" ]; then NOTES+=("A few kilobytes of git files stay in $1, because the sandbox protects them."); fi
  else
    for child in "$1"/*; do
      [[ ${child##*/} =~ ^($KEEP)$ ]] || delete_xcode "$child" || return 1
    done
  fi
}

find_builds() {
  local dir path dirs
  if [ -n "$WT" ]; then
    # Gradle builds each library in its own package folder. No package ships either folder.
    dirs=$(find "$WT/node_modules" "$WT/apps/native/node_modules" -maxdepth 5 -type d -path '*/android/*' \
      \( -name build -o -name .cxx \) -prune 2>/dev/null || true)
    for dir in "$WT"/apps/native/ios/{build,Pods} "$WT"/apps/native/android/{build,app/build,app/.cxx}; do dirs="$dirs"$'\n'"$dir"; done
    while read -r dir; do
      [ -d "$dir" ] || continue
      # A linked node_modules leads to another checkout.
      [[ $(cd "$dir" && pwd -P) == "$WT"/* ]] || continue
      if [ "$dir" = "$WT/apps/native/ios/build" ]; then
        add_xcode "$dir" "${dir#"$WT"/}"
      else
        BUILDS+=("$(item dir "$(kb "$dir")" "$dir" "${dir#"$WT"/}")")
      fi
    done <<<"$dirs"
  fi

  local derived=$HOME/Library/Developer/Xcode/DerivedData
  # The sandbox hides the folder's content, not that it exists.
  if [ -e "$derived" ] && ! ls "$derived" >/dev/null 2>&1; then
    NOTES+=("Xcode's build folder is not checked: the sandbox hides it (SKILL.md, 'Cleaning up').")
    return
  fi
  for dir in "$derived"/*/; do
    dir=${dir%/}
    [ -f "$dir/info.plist" ] || continue
    path=$(plutil -extract WorkspacePath raw -o - "$dir/info.plist" 2>/dev/null) || continue
    [[ $path =~ ^$OWN_DIR/ && $path != */../* ]] || continue
    add_xcode "$dir" "Xcode build folder ${dir##*/}"
  done
}

find_simulators() {
  local devices udid name
  devices=$(xcrun simctl list devices -j 2>/dev/null |
    jq -r '.devices[][] | [.udid, .name] | @tsv') || { NOTES+=('Simulators are not checked: simctl failed.'); return; }
  while IFS=$'\t' read -r udid name; do
    [ -n "$udid" ] || continue
    [ "$(owned "$name")" != no ] || continue
    add "$name" simulator "$(kb "$HOME/Library/Developer/CoreSimulator/Devices/$udid")" "$udid" "simulator $name ($udid)"
  done <<<"$devices"
}

find_docker() {
  local rows sizes name project id mounts size volume kind
  # An image with a second tag frees nothing, so it gets no size.
  sizes=$(docker system df -v --format json 2>/dev/null |
    jq -r 'def kb: (capture("^(?<n>[0-9.]+)(?<u>[a-zA-Z]+)") | (.n | tonumber) * ({B: 0.001, kB: 1, MB: 1000, GB: 1000000}[.u] // 0) | floor) // 0;
      (.Volumes[] | [.Name, (.Size | kb)]), (.Images | group_by(.ID)[] | select(length == 1)[] | ["\(.Repository):\(.Tag)", (.UniqueSize | kb)]) | @tsv') ||
    { NOTES+=('Docker is not checked: it does not answer.'); return; }
  size_of() { echo "$sizes" | awk -F'\t' -v n="$1" '$1 == n { print $2; exit }'; }

  rows=$(docker ps -a --format '{{.Names}}|{{.Label "com.docker.compose.project"}}')
  while IFS='|' read -r name project; do
    [ -n "$name" ] || continue
    size=0
    if [ "$(owned "${project:-$name}")" = yes ]; then
      mounts=$(docker inspect --format '{{range .Mounts}}{{if eq .Type "volume"}}{{.Name}} {{end}}{{end}}' "$name")
      for volume in $mounts; do
        # `docker rm -v` takes the unnamed ones only; a named one is listed by its own name.
        [[ $volume =~ ^[0-9a-f]{64}$ ]] && size=$((size + $(size_of "$volume" || true) + 0))
      done
    fi
    # A compose stack is owned by its project, so the shared stacks never match by a container's name.
    add "${project:-$name}" container "$size" "$name" "container $name and its unnamed volumes"
  done <<<"$rows"

  for kind in volume network; do
    rows=$(docker "$kind" ls --format '{{.Name}}')
    while read -r name; do
      if [ -n "$name" ]; then add "$name" "$kind" "$(size_of "$name")" "$name" "$kind $name"; fi
    done <<<"$rows"
  done
  rows=$(docker images --format '{{.Repository}}:{{.Tag}}')
  while read -r name; do
    if [ -n "$name" ]; then add "${name%%:*}" image "$(size_of "$name")" "$name" "image $name"; fi
  done <<<"$rows"
}

find_processes() {
  local pattern="node .*$OWN_DIR/[^ ]*node_modules/" all pid command dir=${WT:-$MAIN/.claude/worktrees/$SLUG}
  if ! all=$(ps -axo pid=,command= 2>/dev/null); then
    dir=${dir#"$MAIN"/}
    if [ -z "$WT" ] && [ "$NAME" = "$ISSUE" ]; then dir="$dir-.+"; fi
    # Unquoted and without a glob, because the owner's sandbox entry matches the command as it is written.
    # The bare worktree path would also find the sandbox wrapper of every command that runs meanwhile.
    NEXT+=("look for processes, as a call of its own: pgrep -fl $dir/node_modules/ $dir/apps/native/node_modules/")
    return
  fi
  while read -r pid command; do
    if [[ $command =~ $pattern ]]; then
      REST+=("$(item process 0 "$pid" "process $pid: ${command:0:120}")")
    fi
  done <<<"$all"
}

find_temporary() {
  local base path checkouts seen=' '
  for base in "${TMPDIR:-/tmp}" "$(getconf DARWIN_USER_TEMP_DIR 2>/dev/null || true)" /tmp; do
    base=$(cd "${base:-/tmp}" 2>/dev/null && pwd -P) || continue
    [[ $seen == *" $base "* ]] && continue
    seen="$seen$base "
    for path in "$base"/grnyte-*; do
      [ -O "$path" ] || continue
      [ "$(owned "${path##*/}")" != no ] || continue
      # Work in a checkout is nobody's leftover, however deep it sits.
      if ! checkouts=$(find "$path" -name .git -prune -print 2>/dev/null) || [ -n "$checkouts" ]; then
        UNCLEAR+=("$path, with a git checkout in it")
        continue
      fi
      add "${path##*/}" dir "$(kb "$path")" "$path" "temporary $path"
    done
  done
}

find_branches() {
  if [ -n "$WT" ]; then
    git -C "$WT" symbolic-ref --quiet --short HEAD || true
  else
    git for-each-ref --format='%(refname:short)' "refs/heads/feature/$SLUG" "refs/heads/feature/$ISSUE-*" |
      sort -u | while read -r branch; do
        # Checked out elsewhere means another worktree owns it.
        if [[ $branch == "feature/$SLUG" || $NAME == "$ISSUE" ]] &&
          ! grep -qxF "branch refs/heads/$branch" <<<"$WORKTREES"; then echo "$branch"; fi
      done
  fi
}

# --- Is the work safe ---

# Both answer with a reason, or with nothing when it is safe. A git command that fails is a reason: errexit is off here.

# A squash merge keeps no commit, so the head of a merged pull request counts as pushed.
unpushed() {
  local dir=$1 ref=$2 branch=$3 count sha heads
  count=$(git -C "$dir" rev-list --count "$ref" --not --remotes) && sha=$(git -C "$dir" rev-parse "$ref^{commit}") ||
    { echo "git cannot tell whether ${branch:-its HEAD} is pushed"; return; }
  [ "$count" != 0 ] || return 0
  heads=$(cd "$MAIN" && gh pr list --head "$branch" --state merged --json headRefOid --jq '.[].headRefOid' 2>/dev/null) || heads=''
  grep -qxF "$sha" <<<"$heads" || echo "$count unpushed commit(s) on ${branch:-a detached HEAD}"
}

refusal() {
  local lock changes
  [ -n "$WT" ] || return 0
  [ -d "$WT" ] || { echo "its folder is gone but git still lists it (git worktree prune)"; return; }
  if [[ $HERE/ != "$WT"/* ]]; then
    lock=$(echo "$WORKTREES" | awk -v w="worktree $WT" '$0 == w { on = 1; next } /^worktree / { on = 0 } on && /^locked/ { print }')
    if [ -n "$lock" ]; then echo "another session holds it ($lock)"; return; fi
    # After one of two worktrees is gone, the bare number would mean the other.
    if [ "$NAME" != "$SLUG" ]; then echo "you are not in it, so give its full name"; return; fi
  fi
  [ "$MODE" != builds ] || return 0
  changes=$(git -C "$WT" status --porcelain) || { echo 'git cannot read its status'; return; }
  if [ -n "$changes" ]; then echo 'it has uncommitted changes'; return; fi
  unpushed "$WT" HEAD "$BRANCHES"
}

# --- Delete ---

FAILED=0 REMOVED_KB=0
delete() {
  local kind size id label
  IFS=$SEP read -r kind size id label <<<"$1"
  if case $kind in
    dir) rm -rf "$id" ;;
    xcode) delete_xcode "$id" ;;
    simulator) xcrun simctl shutdown "$id" >/dev/null 2>&1 || true; xcrun simctl delete "$id" ;;
    container) docker rm -f -v "$id" >/dev/null ;;
    volume | network) docker "$kind" rm "$id" >/dev/null ;;
    image) docker rmi "$id" >/dev/null ;;
    process) kill "$id" ;;
  esac then
    REMOVED_KB=$((REMOVED_KB + size))
    echo "  deleted  $label"
  else
    FAILED=1
    echo "  FAILED   $label"
  fi
}

# Inside the sandbox `git worktree remove` can stop halfway, and no probe foresees every path it protects.
# As a call of its own the owner's settings can let it out, so this script only names it.
hand_over_worktree() {
  local remove="from the main checkout, as a call of its own: git worktree remove '${WT#"$MAIN"/}'"
  if [[ $HERE/ == "$WT"/* ]]; then
    NEXT+=("leave the worktree with ExitWorktree (remove). If that refuses, leave with 'keep' and run, $remove")
  else
    NEXT+=("remove the worktree $remove")
  fi
  NEXT+=("an agent runs that git command only if sandbox.excludedCommands lists it (SKILL.md, 'Cleaning up'), or else asks the owner to.")
  if [[ $BRANCHES == "feature/$SLUG" || ($SLUG == "$ISSUE" && $BRANCHES == "feature/$ISSUE"-*) ]]; then
    NEXT+=("then once more for the branch, from the main checkout: cleanup.sh all $SLUG")
  elif [ -n "$BRANCHES" ]; then
    NEXT+=("this script cannot find the branch once the worktree is gone, because of its name. Then delete it with: git branch -D $BRANCHES")
  fi
}

delete_branches() {
  local branch reason
  [ -z "$WT" ] || return 0
  for branch in $BRANCHES; do
    reason=$(unpushed "$MAIN" "refs/heads/$branch" "$branch")
    if [ -n "$reason" ]; then
      NOTES+=("Branch $branch is still there: $reason.")
    elif git -C "$MAIN" branch -D "$branch" >/dev/null; then
      echo "  deleted  branch $branch"
    else
      FAILED=1
      echo "  FAILED   branch $branch"
    fi
  done
}

free_kb() { df -Pk "$MAIN" | awk 'NR == 2 { print $4 }'; }

# --- Run ---

# Ignored by git and made again by a command, so not worth a line.
GENERATED='(node_modules|\.fallow|\.expo|\.svelte-kit|paraglide|build|dev-dist|ios|android)/$|storybook\.requires\.ts$|/project\.inlang/'

ignored() {
  git -C "$WT" status --porcelain --ignored | sed -n 's/^!! /  ignored by git, goes with the worktree: /p' | grep -Ev "$GENERATED" || true
}

show() {
  local title=$1 item kind size id label total=0
  shift
  [ $# -gt 0 ] || return 0
  echo "$title"
  for item in "$@"; do
    IFS=$SEP read -r kind size id label <<<"$item"
    total=$((total + size))
    printf '  %9s  %s\n' "$(human "$size")" "$label"
  done
  printf '  %9s  together\n' "$(human "$total")"
}

BRANCHES=$(find_branches)
REFUSAL=$(refusal)
if [ "$MODE" != list ] && [ -n "$REFUSAL" ]; then die "nothing deleted, $SLUG stays: $REFUSAL"; fi

find_builds
if [ "$MODE" != builds ]; then
  find_processes
  find_simulators
  find_docker
  find_temporary
fi

echo "cleanup: $SLUG${WT:+ in $WT}"
if [ "$MODE" = list ]; then
  show 'Native builds (builds, all):' ${BUILDS[@]+"${BUILDS[@]}"}
  show 'Everything else (all):' ${REST[@]+"${REST[@]}"}
  if [ -n "$WT" ]; then
    echo "Worktree (all names the command that removes it): $(human "$(kb "$WT")"), its native builds included"
    ignored
  fi
  if [ -n "$BRANCHES" ]; then echo "Branch (goes after the worktree): $BRANCHES"; fi
  if [ -n "$REFUSAL" ]; then echo "Would refuse 'all': $REFUSAL"; fi
else
  before=$(free_kb)
  # Processes first: a running bundler writes into what goes next.
  if [ "$MODE" = all ]; then
    for item in ${REST[@]+"${REST[@]}"}; do if [[ $item == process* ]]; then delete "$item"; fi; done
  fi
  for item in ${BUILDS[@]+"${BUILDS[@]}"}; do delete "$item"; done
  if [ "$MODE" = all ]; then
    for item in ${REST[@]+"${REST[@]}"}; do if [[ $item != process* ]]; then delete "$item"; fi; done
    if [ -n "$WT" ]; then ignored; hand_over_worktree; fi
    delete_branches
  fi
  after=$(free_kb)
  echo "Deleted $(human "$REMOVED_KB"). Free space went from $(human "$before") to $(human "$after")."
  if [ "$REMOVED_KB" -gt 102400 ] && [ $((after - before)) -lt $((REMOVED_KB / 2)) ]; then
    NOTES+=("The free space did not rise by what was deleted. A local Time Machine snapshot can still hold the files, or other work wrote meanwhile. Snapshots: $(tmutil listlocalsnapshots /System/Volumes/Data 2>&1 | sed 1d | tr '\n' ' ')(end of list). They expire by themselves; this script leaves them.")
  fi
fi
for item in ${UNCLEAR[@]+"${UNCLEAR[@]}"}; do echo "Left, not clear whose it is: $item"; done
for item in ${NOTES[@]+"${NOTES[@]}"}; do echo "Note: $item"; done
for item in ${NEXT[@]+"${NEXT[@]}"}; do echo "Next: $item"; done
exit $FAILED
