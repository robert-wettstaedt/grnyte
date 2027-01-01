# grnyte domain vocabulary

A private guidebook and logbook for bouldering. This file is the vocabulary guardrail:
read it before writing user-facing copy, i18n keys, or naming anything in the domain.
It records distinctions the code depends on, not a style preference.

## Hierarchy

```
region > area (nests via parentFk) > block > route > ascent
```

Every level also carries `regionFk` directly, denormalised for RLS.

## Terms

**sector**
An area of type `'sector'` (`areaTypeEnum: ['area', 'sector']`): the leaf kind that holds
blocks. A sector _is_ an area, not a separate entity, so "sector" in the UI is correct and
must not be flattened to "area". Parking needs a real sector; blocks also accept a
still-untyped area. German: `Sektor`, which is what German bouldering guidebooks print
above "Block 1 / Block 2".

Renamed from `crag` in `0128_area_type_sector.sql`. **"Crag" survives as ordinary English
prose**, exactly the split **block** (entity) and "boulder" (prose) already make below: the
tagline "Private topos for private crags" and `install_offlineBody` ("ready at the crag
with no signal") both keep it, and so does every comment about somebody physically at one.
Never call the record a crag, and never translate the prose sense into German as `Sektor`.

One entity, never a collection. Neither word may be stretched to mean the whole body of
rock data, which is the **guidebook**, below. Two identifiers did exactly that, for two
different sets, and were renamed: `notify_crag_edits` to `notify_guidebook_edits`, and
`CRAG_OBJECT_TYPES` to `BURST_OBJECT_TYPES`.

**guidebook**
The corpus describing the rock: areas, blocks, routes, topos and photos. What a printed
guidebook would contain, which is why the app calls itself "a private guidebook and
logbook": the guidebook is the rock, the logbook is your ascents. Not a synonym for
either `sector` (one area) or the offline `field` policy (which also carries your logbook
and your regions' members).

The word is deliberately English-only as a domain term: it names identifiers and concepts,
not translations. German has no crisp one-word equivalent ("Guide" reads as a person and
"Kletterführer" is a mouthful), so per-locale copy describes the thing instead of
translating the noun. Copy is not settled yet; do not derive UI wording from this entry.

**block**
The entity. In prose the physical rock is a "boulder", which is correct English and used
deliberately in landing copy. Never call the record a boulder.

**route**
The entity. Bouldering colloquially says "problem"; grnyte does not. Route everywhere.

**ascent**
One logged entry of one person on one route, a row in `ascents`. An `attempt` is one too; a **send** is
only a successful one. German: `Begehung`. "Climb" is not a second word for it in names, comments or
docs, because it also reads as the route ("A route is one climb on this block") or the day out. Copy
that people read may still say "climb", and so do the verb and the person: `climbedAt`, **climber**.

**send**
The umbrella for a successful ascent: `flash`, `redpoint` or `repeat`. Anything that is
not an `attempt`. This is what `stats.sends` counts and what the profile header means by
"Sends". It is deliberately _not_ a value in `ascentTypeEnum`, because one word cannot be
both the umbrella and one of the things under it. KAYA and 8a.nu split it the same way.
Do not reintroduce "tick" or "ticked" as a third word for this; use sent.

**redpoint**
The strict ascent type: sent it, having needed more than one go. Sits next to `flash`
(first try) and `repeat` (done it before). Borrowed from sport climbing, as every serious
bouldering logbook also does, because bouldering has no native word for it. The German
label stays "Durchstieg"; the enum value does not oblige the copy.

**session**
One visit: a climber, a route, a day. One `ascents` row per route per day is what the app
expects and what a climber logs, because the row already means "I went, and this is how it
ended". Nobody records three rows on one route in one afternoon to mean "it took me three
goes", so a count of rows is a count of visits, not of tries. Rows that do share a route and
a day are a mistake, and anything counting sessions folds them into one rather than inflating
the total (`countSessions` in `projects.ts`). This is also
why a route worked and sent inside one day is not a project: projecting means going back.

**logbook**
A climber's own record: their ascents and the routes they saved. It belongs to one person,
where the **guidebook** is what a region shares.

**accolade**
The one claim a send's card may make, at most one, chosen by the system and never
customisable: `project` (the send ended a run of failed sessions) or `ceiling` (the hardest
of its kind in twelve months). For the ceiling there are two pools, not four types: a `flash`
competes only with flashes, while a `redpoint` and a `repeat` compete with each other,
because both are ascents that were worked. A repeat given a pool of its own is trivially its
own record, which is what the split exists to prevent. An `attempt` has no pool and is never
evidence about anybody's ceiling.

**community**
The people in a region. Never crew, team or squad.

**membership**
Who belongs to which region and what they may do there: the region's users and their role
permissions. The people it adds up to are the region's **community**.

**owner**
The one admin of a region who can hand it to another admin or delete it: `regions.created_by`, the
founder until a handover. Not a role: the owner is a `region_admin` like the others, so RLS and Zero
see nothing new, and the owner can never be demoted, removed or leave, which is what keeps every
region with members administrable. Copy says "Owner" ("Inhaber:in"), never "creator" or "founder".
In code, `regions.created_by` is read as the owner; anywhere else `createdBy` still means author.

**feedback**
What somebody sends about the app itself: a regression, a bug, an idea. Not about the rock
and not about another person, which is what keeps it separate from a **report**. Its kinds
(`feedbackKind: ['regression', 'bug', 'idea', 'other']`) are ordered by what a rewrite launch
actually produces, so `regression`, "this worked in the old app", comes first.

**report**
A notice that a piece of user content is illegal, under Art. 16 DSA. A different thing from
feedback in every way that matters: anyone may file one without an account, it names a piece
of content rather than the app, and answering it is a legal obligation with its own deadlines.
The two must never share a form, a table or a word. The public page is `/legal/report`.

**content report** (in-app report)
A member's report of someone else's content to their region's admins, on one of the grounds an
admin removes content for (`content_reports`, `/report/[kind]/[id]`). Not a **report**: it never
reaches the operator, so it creates no DSA knowledge, and a legal claim still goes through
`/legal/report`, which the form links to for the two legal grounds. It exists only while open:
closing it (the content is gone, or an admin dismisses it) tells the reporter and deletes it. The
person reported is never told. Code calls it a report (`report/`, `reports_*`); copy says "report"
for both, and the context, the region's admins versus the operator, tells them apart.

**region stats**
A region's own numbers: how much guidebook it holds (sectors, blocks, routes, and the grades those
routes carry), how much logbook (ascents, photos, videos), who is in it, and when something last
happened. A read, never a control: the region's other screens change things, this one only counts them.

Unrelated to `ProfileStats`, which is one climber's own logbook and is what the **send** entry above
means by `stats.sends`. Neither is derivable from the other: a region counts ascent rows and route
grades, a profile counts a person's sends. Two sets, two questions, and the word "stats" alone never
says which, so name the region one in full.

Not a **guidebook** figure either. Half of what it counts is guidebook and half is logbook and
people, so it sits above both rather than under one.

**move**
Giving an area, block or route a new parent inside its own region. Everything under it goes along,
except topo lines: a route's lines trace rock on its old block, so moving it off that block drops
them. Never across regions, which is a script and not a move. Copy says "Move", not "relocate".

**merge**
Folding a duplicate into the entity that stays. The **source** is the duplicate the merge starts
from; the **survivor** is the one picked to stay, and it takes over everything people attached to
the source. The source is retired, not deleted: it cannot be restored, its address shows not found,
and references to it in stored text are rewritten to name the survivor. History keeps what was
written. Copy says "Merge into", and never "combine" or "deduplicate".

**topo photo**
A topo's picture; "photo" alone where the topo is clear, as in copy and code (`photoAdded`,
`TopoPhotoStrip`). Not "topo image" or "topo file". It is stored as a `files`
row, but "file" stays the storage word: `files` also holds videos, and a topo's file is always a photo.

**forecast**
What CondiCaster expects the climbing to be like at a place: by the hour for today (score, temperature,
humidity, wind, rain) and by the day for three days (score, high, low). Off in a region until an admin
switches it on. German: `Vorhersage`. Never "weather": the score judges the climbing. Not an ascent's
**conditions** (`Bedingungen`), the temperature and humidity saved on it: those are the member's own
entry, also when the form started them from the forecast.

**CondiCaster crag**
The public crag on CondiCaster nearest to a block's or area's rounded position, so copy calls it nearby,
never the nearest: its pages show that crag's forecast (`crag_id` in the `forecast_*` tables). It is the
service's record, never one of ours, and the only record called a crag: everywhere else the word is
prose (see **sector**). German copy says "Gebiet auf CondiCaster".

**geolocation**
Where a block or parking spot sits on the map: a `geolocations` row, its fk, and every code name
for it (`blockGeolocationSchema`, `guidebook/block/geolocation/geolocation.ts`, `blocks.setGeolocation`). Copy says
"location" ("Standort"), never "pin". Only the marker drawn on a map is a pin, in code too
(`MapPin`, a change line's `variant: 'pin'`). Not the device's own position, which is
`userLocation` in code and "your location" in copy. Kept on purpose: a change row's
`column_name` stays `location` / `parkingLocation` (feed field names, not DB columns).

## Internal terms

These name concepts in code and in prose here, never in UI copy. They are in this file so that one
word is used for each of them, not because a reader ever sees the word.

**place**
What a marker on the map stands for: an area, a sector, a block or a parking spot. A word for code
only (`Place`, `map/place`), never copy: the app names the kind. Not an **entity**, which is the
stored area, block or route: a parking spot is a place and no entity, a route an entity and no
place. Both clients use it for the map and nowhere else.

**readiness**
Whether a video can be played yet: `pending`, `ready` or `failed`, on `bunny_streams.readiness`.
Three states where the host has eleven, because no climber distinguishes queued from encoding, and
because `videos/provider.server.ts` is the seam that keeps the host's vocabulary out of the rest of
the app. Monotonic: `ready` is a one-way door, and nothing may move a video back out of it, which is
what lets a client observation correct a stale row without ever corrupting it. In UI copy the word is
"Preparing", never "processing", which is the host's word for its own machinery.

**phase**
What a synced query may claim, as `QueryResource.phase` (`$lib/sync/resource/resource.svelte`), the one
answer a screen reads. **answered**: confirmed whole, by the server or offline by a finished
preload; latched, so a parked socket does not undo it. Only an answered query may state an absence
or a total. **arriving**: rows on screen, more expected, connection up; shown with an affordance and
no count. **partial**: offline, rows on hand that nothing confirmed; shown, but with no count and no
"none". **unavailable**: offline with nothing kept, so neither the rows nor their absence can be
stated. **loading** and **error** are what they say. Not "readiness", which is a video's.

**slot**
A block's position inside its area, stored as `blocks.order` and shown 1-based, so slot 2 renders
as "Block 3" when a block has no name of its own. Per-area, so a list spanning several areas has no
slot ordering worth showing: every area has a block at slot 0. `guidebook/block/order/order.ts` holds the rest.

**vocabulary**
The set of route tags a region has defined, stored as one key of its `settings` blob. A region's
own list, not a global one: two regions may both use the word `SD` and neither can see the other's.
A vocabulary rather than a list because it is also the allowlist a route write is checked against
(`regionTags`), so a word that is not in it cannot be stored on a route. In the UI the word is
"Tags". `settings.ts` and `tagVocabulary.ts` hold how it is read and who owns it.

### Parts of the sync system

"The server" and "PowerSync" each name two things, so say which one. A write and a read take different
paths, and that difference is most of what goes wrong.

**Postgres**
The source of truth. Every other copy of the data below is derived from it and can be rebuilt.

**app server**
The SvelteKit server (Vercel in production): remote functions, the server half of each mutator,
and `/api/sync/mutate`. Every write lands here and is committed to Postgres here. "Our server" means this.

**client**
The PWA running in a browser or as an installed home-screen app. "The app" in a sentence about syncing
means this. "Device" is the place its local copy lives, which is per browser profile, not per person. The
**native app** is a second client: the same streams and the same write route, on a SQLite file in the app.

**PowerSync service**
The self-hosted sync server (`sync.grnyte.rocks`, on the VPS). It reads Postgres's
replication stream and serves each client its **streams**. It never takes writes from a client in
this app. Its **bucket storage** is MongoDB, derived state.

**PowerSync client**
The SDK inside the client, and its **local database**: one SQLite file per account (`grnyte-<uid>`),
which holds the synced streams. **Collections** are TanStack DB's in-memory views over that file, the
thing a resource queries.

**Zero (library)**
`@rocicorp/zero`, the engine the app ran on before PowerSync. Only its library stays, on the app server:
the query definitions a server read runs (ZQL) and the server mutators the write route runs. No client
of it ships.

**stream**
A named set of rows the PowerSync service sends a client (`essentials`, `guidebook`, ...), defined in
`deployment/powersync/sync-config.yaml`. The tenancy boundary for synced reads.

**checkpoint**
A consistent position of the PowerSync service's data. A client is caught up to a checkpoint once its
local database has applied everything up to it; a **checkpoint request** asks the service for its
current position so a client can wait for a write the app server just committed.

**write route**
`/api/sync/mutate`: where `write()` posts, and where the device queue sends intents. It runs the server mutator
for the caller a Bearer token names, and never reads a cookie.

**intent**
A mutator call waiting on the device to be sent: its name, its args and the write id it goes under. A
**queued write** is the intent plus the optimistic row it shows; that row is **not uploaded** until the
server's copy replaces it. Only mutators in `packages/shared/src/queue/queueable.ts` (both apps) or `$lib/sync/powersync/queue/contract/queueable.ts` (that list plus the topo writes, which only the web queues) queue (adding, editing, deleting, restoring, moving and merging areas, blocks
and routes, reordering blocks and topos, topo lines, deleting own topo photos, ascents, comments, favorites).
Every intent is sent as made, in order, with two exceptions: a create never tried and deleted before upload, with no
queued create naming it (or deleted by an area, block, route or ascent delete, which takes what was made under it), is
completed unsent together with every intent naming its row (`queued_rows` keeps that
decision and `dropped_writes` those intents, a day for an Undo, which then goes out as the create with them behind it, in
order; undone alone, a row made under one that stays deleted goes out by itself and is refused with what it
carried); and once an edit of an entity (its **subject**, `routes:<id>`) is refused, the later edits of it queued behind are
refused unsent under that one. Nothing is dropped while a queued move, merge, reorder or line save naming the row, or one
made under it, changes another row than the deleted one: all of it is sent, the delete last. A row undone alone and then
moved out from under what was deleted goes first too: each delete above its old place, never tried, is sent right after the last such move, unless
a row undone alone still sits under it: then it keeps its turn, and that row's Undo is refused with a notice. A move, merge or
reorder **places** each row it names and the area or block it puts them in or orders (`routes:<id>:place`): once one
is refused, later moves, merges and reorders sharing a place are refused with it, while edits still go. A move never sent and then undone (its Undo names it, `undoes`) is skipped, and the Undo
goes out alone. A row made on the device is named by its **device
id**, a uuid its create carries; the server answers a resent create with the first row.

**refusal**
A queued write the server would not apply (the route went, the permission ended), kept on the device
with its values until the person dismisses it, and offered for correcting while its subject is still there. A move is
refused when a row sits under neither the parent the device showed (its `was`) nor the destination: someone moved it
first. A refused write is never sent again: the refusal and the mark that says so are stored in one step, so it keeps its
message, or stays dismissed, when the app closes on it. A reorder is refused when the order changed since the reader started arranging (its `was` hashes that
starting order), unless it already stands as asked. A merge is refused when a survivor field its patch overwrites
changed since the device showed it (its `was`). Every
queued write naming a refused create, and every later queued edit of a refused edit's subject, is refused with it,
unsent, and shown under that one notice. A refused create of an area, block, route or ascent keeps that group until it is
saved again from its add form (then the group is queued again, in order) or discarded.
The rows it leaves with its values are named in `refused_rows`, also once it is dismissed: the native app's edit forms wait
for the server's copy of those, and open at once after an accepted write.

**conflict**
A field, list entry, map layer or topo line a refused edit changed that someone else changed first: the stored value
is neither what the edit's `was` names nor what it sends. Shown with Mine | Theirs. _Avoid_: clash, which stays for
collisions (two names, two ids).

**write id**
The id a client makes for one write and sends with every copy of it, and with the same write made again
right after it was reported as failed. The app server records it with the
write (`applied_writes`, 30 days), so a write sent twice applies once and gets the first answer.

**server read**
A read the device holds no copy of: `readQuery` runs the Zero query definition on
the app server as the caller. It is fetched again after an own write, on return to the app, back
online, and when its change marker moves; a read without a marker does not update live. An own open
report is not one: it is synced (`content_reports`), so the report buttons read it off the device.

**change marker**
A number per region (`region_counters.events`) or account (`user_counters.notifications`) that a trigger
moves when the events or notifications behind it changed. It counts nothing: it tells a client to fetch again.
The app syncs it and asks its server reads again when it moves (events: `listEvents`; open threads and
the inbox read the device), held while the app is hidden and asked once on return. A comment moves the events marker through `events.comment_count`; an emoji or a comment edit moves none,
so others' show on the next fetch.

**feed-visible event**
An event the unfiltered feed can show: not a bulk import's tail (`batch IS NULL OR batch_size IS NOT NULL`).

**feed window**
The newest 100 feed-visible events of one region and category (ascents, other edits), flagged `events.feed_recent`
and mirrored onto their changes and root emoji. The `feed` stream syncs it. Postgres keeps it, because a stream
query has no `ORDER BY` or `LIMIT`.

**latest event**
The event an area's, block's or route's log lists first: about the entity, or naming it in a change.
`sync_internal.latest_events` points at it, and `events.latest` (mirrored onto its changes) syncs it with the feed.

**refloat**
The fold continuing an open event: it rewrites `created_at` to now, so an older event returns to the top of the feed.

**user key** / **rebuild key**
Work for the sync flag worker (`sync_internal.sync_flag_queue`, drizzle/0156). A user's write marks only its own new
row and queues user keys; pg_cron's worker recomputes everything else within seconds. Rebuild keys come from
`enqueue_region` and bulk writers, go after every user key, and may take up to an hour.

**bulk writer**
A transaction that touches thousands of objects (the guidebook import, account deletion). It sets
`sync_internal.bulk`, so its keys are rebuild keys and never delay other members' updates.

## Events

How the feed stores what happened. It replaced the `activities` audit log: nothing reads that
table any more, and the vocabulary lives in `apps/web/src/lib/entities/feed/event/`.

One word means two things. **`events.verb`** is an AS2 verb, a stored value out of a closed set
(`create`, `update`, `delete`, `add`, `remove`, `join`, `leave`, `invite`, `accept`).
**Headline verb**, below, is a paraglide message key. They are unrelated, so say which you mean.

**feed**
What the app tells people about activity in their region: events, the reactions on them and the
notifications they cause. Not the PowerSync `feed` stream, which syncs the **feed window**.

**event**
One thing that happened: an actor, a verb, and one object named by a real foreign key. One
event per mutation call, so a block reorder is one `Update` on the area and a session of
five ascents is five events. A second call on the same object within 15 minutes joins the
open event rather than opening a new one. This is the only thing in the system with a
stable id a person would recognise, which is why reactions, comments and notifications all
point at it.

**change**
One changed column under an event: the column, and what it moved between. Most events carry
no change row at all, because most of what a person does is not a diff.

**field edit**
An `update` event on an area, block, route or file: somebody changed a column on it.
The narrowest reading of "an edit", and the only thing the feed may draw at compact tier.
Deliberately not three neighbours it keeps being merged with: the `notifyGuidebookEdits`
setting, which is broader in both directions (every verb, and everything that is not an
ascent or a person); `BURST_OBJECT_TYPES` in the shared `grouping.ts`, which asks which objects share
a burst card and excludes files; and a `delete`, a role change or an ascent correction,
none of which are background. Three sets, three questions.

**reaction**
A row in `reactions`, which holds **both** emoji and comments, discriminated by `type`. The
code name is deliberately wider than the UI word: in the interface "Reactions" means only
the emoji half, and comments are "Comments". Do not assume `event.reactions` is the emoji
bar. Stream's vocabulary, and the shape is what lets a reaction target a comment through
one foreign key instead of a polymorphic pair.

**target**
What a reaction hangs off: the event, or one comment under it (`parent_fk`). One emoji per person
per target, which is what `reactions_one_emoji_idx` spells as `coalesce(parent_fk, 0)`, so a reader
holds one on the card and one more on each comment. The unit the toggle guards against a double tap
is the target, never the emoji.

**reply**
A comment with a `parent_fk`. One level only: answering a reply files under that reply's own
parent, so a thread is a list of comments each with a flat list of answers, never a tree.
"Reply" is the UI word too.

**subscriber**
Who hears about a comment: the event's actor, plus every distinct author of a comment on
it, minus whoever is writing. Derived at fan-out, never stored. A reply notifies the whole
thread, not only the parent's author, but each person gets exactly one row and the most
specific sentence they qualify for: answered, then named, then the plain thread line.

**actor** / **climber**
The actor did the thing (`events.actorFk`). The climber is whose ascent it is
(`ascents.createdBy`). A region admin may edit anyone's ascent, so a card has to say
which of the two it means: "Jonas edited Mara's ascent", never "Jonas edited an ascent".

**group**
Events folded into one card: one actor, one kind of doing, close in time. First match wins and
the kinds are `EventGroupKind` in the shared `grouping.ts`. None is a stored entity, they exist only for
the feed.

**headline verb**
The message key a group's headline resolves to. Not `events.verb`, which is a stored AS2
value; this is copy. Each key holds a _whole sentence_ with `{actor}` and `{name}`
placeholders, never a verb fragment: German puts the participle after the object ("hat die
Route Rampe hinzugefügt"), which a fixed markup order cannot express. `Message.svelte`
splits the resolved sentence to render the placeholders.

**card view**
What a card says, computed before any markup: the headline key and its parts, the summary,
the rows and their state. Pure, and it returns message keys rather than resolved copy, so
it can be asserted against without asserting against a translation.

**change line**
One changed column as the expanded half of a card renders it: an icon, a label, and what the
column moved between. Decided by the shared `change/change.ts` under the same contract as the card view (keys
and raw values, never resolved copy and never a formatted string), because the unit, the locale and
the grading scale belong to whoever is reading.

**change kind**
Which shape a change line takes. The set is `ChangeKind` in the shared `verbs.ts`; a column declares its
own in its catalogue entry there, next to its label, so a column states how it renders
where it states what it is called. A `pair` also declares the `format` its two chips read through.

**entity ref**
What a card row points at: an id plus an `EventObjectType` (`EventEntityRef` in the shared `entity.ts`),
derived from the event's real foreign keys, never a stored polymorphic pair.

**tombstone**
A card row whose entity is gone, named off the newest line that named it. The only other row
state is `entity`: there is no pending state, because an entity arrives nested with the row
that names it.

## Accounts and sign-in

Copy says "Sign in" ("Anmelden") and "Create account" ("Konto erstellen"), never "Sign up" beside
"Sign in". In user copy "confirm" only ever means confirming an email address or "confirm it's you".

**signed-in device**
One sign-in on one browser or installed app: an auth session (`auth.sessions`) in code. Copy says
"device" ("Sign out other devices", "This device"), never "session", which means a climbing visit.

**installed app**, **native app**
The installed app is the PWA, grnyte's web app added to a home screen. The native app is the Expo
app (`rocks.grnyte`), which signs in through `/api/app/v1/` with a Bearer token, never a cookie.

**native checkpoint**, **early run**
The native checkpoint is the bar the native app must clear on real devices before its screens are built: a cold
start to the first map row under 2 s, a first sync of the biggest region under 15 s, an ascent logged offline
that reaches the server once, and one hour in use without a restart. The early run is the first measurement
against it, taken on a build that has the sync start and a debug screen but no real screens, so a miss costs
little. The formal checkpoint repeats it once the map and the ascent form exist.

**sign-in method**
A way an account can sign in: `email` (a password), Apple or Google (`signInMethods`). Mails that
name how to get back in list these. The settings screen is "Sign-in methods".

**sign-in provider**
Apple or Google as a **sign-in method** (`OAuthProvider`, `apps/web/src/lib/auth/oauth/`). Not the video host
behind `videos/provider.server.ts`, which the code also calls a provider. Copy names the brand
("Continue with Apple"), never "provider".

**mail forwarding**
Whether Apple still forwards mail sent to the private address it made for grnyte (Apple's private
relay). The person can turn it off at Apple, and Apple tells grnyte (`apple_mail_forwarding`). Copy
says "forwarding" and "the private address Apple made for grnyte", never "relay".

**link**, **unlink**
Adding a **sign-in provider** to an account, or removing it (`identity.link`, `unlinkProvider`). The
code's terms only: copy says "Add" and "Remove", never "Link" or "Unlink".

**re-authentication**
Proving it is still you before a sensitive action (password, email, account deletion, region
handover), by a mailed code. Copy says "Confirm it's you", never "re-authenticate".

**profile step**
The screen after a first sign-in that sets the username and grading scale (`/auth/profile`). An
account without a profile row is held there; one carrying a **deletion marker** is refused.

### Internal terms

**grant**
The stored proof of a **re-authentication** (`reauth_grants`): one action, one signed-in device,
valid 5 minutes (`GRANT_LIFETIME_MS`). Never in copy, which says "confirmed it's you", so it cannot
collide with "confirmation" of an email address.

**confirmer**
A way to produce a **grant**: the mailed code today, "Confirm with Apple" in a later change.

**handoff**
A browser sign-in the **native app** starts (`oauth/start`) and finishes through the app carrier on
`/auth/callback/<provider>`, which hands the app a one-time code it exchanges for a session.

**return channel**
Where a **handoff** hands its code back: `/app-return` on iOS (an https URL iOS gives only to the
app), `<appId>:/auth` on Android, where the app ID is `rocks.grnyte` unless the start names another
one the stack lists. The app names it at the start.

**contested**
An unconfirmed account that a second sign-up or a password reset reached before its owner
confirmed it. Its password is replaced on confirmation, so whoever holds the mailbox wins.

**deletion marker**
The `account_deleted` row in `auth_events` that keeps a deleted account from making a new profile.
Named so, not "tombstone", which is an event card's.
