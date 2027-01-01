## 1. Single values

- [x] 1.1 Test first, in the ascent, area and route edit page tests: a refused edit on a `pending` row that shows the refused value is saved with the replaced value as `was`. Seen red.
- [x] 1.2 Take the refused writes back in `editSession.seed` while the row is `pending` (D1). 1.1 is green. Correct the comments that say `was` stays the device's.
- [x] 1.3 Test in the route edit page test: a `pending` row that shows a newer value of the refused field keeps that one as `was`. Seen red by using what the refused write replaced without looking at the row.

## 2. Lists of a route

- [x] 2.1 Test first, in the route edit page test: a refused tag and climber change on a `pending` row sends both lists with what they replaced, and keeps a tag someone else added since. Seen red.
- [x] 2.2 Add `lists` to `editSession.seed` and pass the route's two (D2). 2.1 is green.

## 3. Location of a block

- [x] 3.1 Test first, in the block edit page test: a refused pin edit, a refused pin move, a move followed by an edit of the rough-guess flag, and a refused removal of a rough-guess pin (the flag stays off for a new pin), each on a `pending` row that shows it. One more on the map picker: Done sends the replaced pin as `was`. Seen red.
- [x] 3.2 Add `read` to `editSession.seed`, read both kinds of pin write as `pin` in the block form, and give `BlockForm` the kept pin (D2, D3). 3.1 is green.

## 4. Hand back

- [x] 4.1 Verification sweep over the touched paths: prettier, eslint, vitest `--project browser`, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 4.2 Drive the running app at 375x667 and 1280x800: open a refused edit offline, save it, go online, and see it arrive.

## Discovered

- [ ] [later] #1984 The topo editor restores refused lines on the device's own lines too, so the same loss looks possible there.
- [ ] [later] #1986 "Move on the map" dismisses a refused edit whose other fields it did not send.
