---
name: grnyte-verify
description: Run and verify a change in the real dev app end-to-end, covering the dev server, test logins, Chrome and Firefox driving, the iOS Simulator, Storybook sweeps and psql assertions. Use when asked to test/verify/screenshot a change in the app, confirm a flow works end-to-end, drive the UI, check a German or dark-mode layout, or check permission-gated behavior. Knows this project's ports, test data, and gotchas that the generic run/verify skills don't. Login credentials live in memory, not in git.
---

# Verify in the real app

Drive the running app; types and tests are not enough.

## Logins

They are in memory (`dev-test-login`), never in this file. Pick the user by two things:

- **Permission tier:** no permissions, read-only, write, or full with delete. Delete-gated UI needs the last one.
- **Regions:** a fifth user belongs to a single region, the only way to the code that branches on how many there are.

Memory also names useful seed data, such as an area with geolocated blocks or a route with images and video.

## Is the stack up?

Probe the ports. Sandboxed `lsof` sees only processes of the same command, so a running server looks absent.

```sh
curl -s -o /dev/null -w 'app %{http_code}\n' http://localhost:3000/         # 000 = down, any code = up
curl -s -o /dev/null -w 'powersync %{http_code}\n' http://localhost:58100/  # 404 is up
docker ps --filter name=supabase-db --format '{{.Names}} {{.Status}}'
```

If the app is down, `npm run dev -w @grnyte/web`; it takes :3001 when :3000 is in use.

## Drive it (chrome-devtools MCP)

1. `navigate_page` to `http://localhost:3000/<route>`. If you are not signed in, sign in at `/auth/signin`.
2. `take_snapshot` to read state and get `uid`s, `click`/`fill` by uid, `take_screenshot` when layout matters. Its
   `filePath` must be inside the workspace, not the scratchpad; delete the file afterwards.
3. `evaluate_script` for what the tree hides: a computed style, `video.currentSrc`, a live `transform`.
4. `list_console_messages`, filtered to `error` and `warn`.

### Locale, theme and viewport

Check `en` and `de`, dark and light, 375x667 and 1280x800. German is longer and is where layouts overflow (topo editor
top row and add button, tab strip, ascent labels, long profile titles): screenshot any layout, button row, tab strip or
form label in `de` at 375 too.

```js
document.cookie = 'PARAGLIDE_LOCALE=de; path=/; max-age=34560000' // or en
localStorage.setItem('mode', 'light') // or dark, system
location.reload()
```

For server-rendered copy alone: `curl -sH 'Cookie: PARAGLIDE_LOCALE=de' http://localhost:3000/<route>`.

### Gestures and browsers

- **Swipe:** the media viewer listens to `touch*` only, which `drag` (a mouse) never sends. Synthetic `Touch` events may
  read `style.transform` between moves, but they skip the browser's own gesture handling: the proof is a real swipe in
  the simulator (`idb ui swipe`). Topo and map take `drag`.
- **`(hover: hover)` and `(pointer: coarse)`:** `emulate` with `viewport: '390x844x3,mobile,touch'`; reset it afterwards.
- **Check layout in Firefox too** (firefox-devtools MCP): layout bugs have survived a pass in Chrome alone. Judge
  transitions in Chrome, because the Firefox window reports `document.hidden` and Svelte outros never finish there.
- **A Safari-only code path** can be forced in Chrome through `navigate_page`'s `initScript`, for example by patching
  `HTMLMediaElement.prototype.canPlayType` to reach hls.js.
- **A locked or wedged browser** is usually a leaked session, yours or another agent's: one profile serves all.
- **Don't throttle the network** to judge render or load order: the sync stalls and the app never starts. Check DOM and
  state instead.

## Secure context

Geolocation, push, the service worker and PWA install on a phone or simulator need HTTPS: read `secure-context.md`
beside this file first.

## Real WebKit: the iOS Simulator

Use it for WebKit behaviour (PWA install, iOS push, safe areas, scroll bounce, real swipes), or when chrome-devtools
cannot attach. It is Mobile Safari, not an emulation. Drive it as `../grnyte-verify-native/simulator.md` says. The theme
follows the simulator, the language is the cookie above.

## Every state of one thing: Storybook

When a change affects every state of one thing (the wording of each event kind, each row variant), sweep its stories
instead of the app.

- `npm run storybook -w @grnyte/web` (:6006). If the port is taken it asks for another and hangs, so pass your own from
  `apps/web`: `npx storybook dev -p 6007 --no-open --quiet`. Wait for it, then list the ids, never guess them:

  ```sh
  P=6006; until curl -sf -o /dev/null http://localhost:$P/index.json; do sleep 1; done
  curl -s http://localhost:$P/index.json | jq -r '.entries[] | select(.type == "story") | "\(.id) | \(.title) | \(.name)"'
  ```

- Open `/iframe.html?id=<id>` with chrome-devtools and read the rendered text, not the fixture. Look for empty or
  `undefined` names, a case that renders nothing, two that render the same, an untranslated key, the wrong actor.
- **Feed events:** `apps/web/src/lib/entities/feed/event/cases/` lists the cases, `card/EventCatalogue.stories.svelte`
  beside it renders them. A new case is an entry in `cases/`, not a story.
- **To prove a refactor changed nothing,** fingerprint every story before and after and diff (memory:
  `storybook-fingerprint-equivalence`).
- No second story for a case the catalogue covers. A story of a deleted fixture or entity is deleted with it.

## Database

Query through the container, never the host ports (:5433, :6543), where a trivial statement can hang forever:

```sh
docker exec -i supabase-db psql -U postgres -d postgres -c "select ..."   # -i also reads stdin
```

Check that the row changed, then revert your test data.

## Before you finish

- Run `svelte-autofixer` (Svelte MCP) on every new or edited `.svelte` until it is clean.
- Type check beside the running server as `apps/web/AGENTS.md`, "Commands" says, never with `npm run check`.
- Delete screenshots and temp files you made inside the repo.
