#!/bin/sh
# Vercel's `ignoreCommand`: exit 0 skips the deployment, any other code builds it.
# Skips only when every changed file is known not to reach the web build.
build() {
  echo "build: $1"
  exit 1
}

[ "$VERCEL_ENV" = production ] && build 'production'
[ "$VERCEL_GIT_COMMIT_REF" = main ] && build 'main'

# The branch's last built commit. A branch without one compares with develop instead.
base=${VERCEL_GIT_PREVIOUS_SHA:-develop}

# Fetched by name: the clone holds ten commits, and a force-push takes the built commit off the branch.
git fetch --quiet --depth=1 "https://github.com/$VERCEL_GIT_REPO_OWNER/$VERCEL_GIT_REPO_SLUG" "$base" ||
  build "cannot fetch $base"
# Without rename detection, so a file moved out of the web app still shows its old path.
changed=$(git diff --name-only --no-renames FETCH_HEAD HEAD) || build "cannot compare with $base"
[ -n "$changed" ] || build "same files as $base, so a redeploy"

web=$(printf '%s\n' "$changed" | grep -v -E '^(apps/native/|openspec/|prototypes/|brand/|\.agents/|\.claude/|\.github/|\.vscode/|\.fallow|[^/]+\.md$)')
[ -n "$web" ] && build "changed since $base: $(echo "$web" | head -5 | tr '\n' ' ')"

echo "skip: nothing changed since $base that the web app is built from"
exit 0
