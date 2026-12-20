# Target tree

Target tree for `src/lib`, cap 7 modules per folder.

`@grnyte/shared` (`packages/shared/src`) holds `powersync/`: schema localTables rows cardTree sql text, with their tests. The web app imports them as `@grnyte/shared/powersync/<module>`.

Notation: `name/` is a folder; `- a b c` lists modules (file stems; tests, stories and fixtures ride along) directly in the folder above. A folder counts as one module. Check result: 0 folders over 7 children, and every current file stem is placed (checked by script against the import graph and the directory listing). Exempt and unchanged: `src/routes`, `src/lib/paraglide` (generated, absent from this checkout, not counted as a lib child), `db/scripts/migrations`, `entities/event/cases`.

```
entities/
  device/                       # deviceId and device merges/moves (queue subject helpers, used by every queue.ts)
    - deviceId deviceMerges deviceMoves deviceParity deviceRemoval rowByUuid
  ref/                          # names and links every entity shares
    - displayName href subject
  guidebook/                    # the climbing hierarchy and its shared content: area > block > route, topo, media, merges
    area/
      model/
        - dto mapper permissions queries resources areaIds area
      write/
        - writes mutators queue save AreaFormFields
      lifecycle/
        - lifecycle guards parking stampDeletedAt softRestore areas
      restructure/
        - merge move recomputeAreaChains
    block/
      model/
        - dto mapper permissions queries resources breadcrumb gradeCounts
      write/
        - writes mutators queue save lifecycle blocks
      form/
        - BlockForm BlockFormFields
      geolocation/
        - BlockGeolocationConfirm BlockGeolocationField BlockGeolocationFieldFixture GeolocationPickerScreen geolocation geolocationStale pinFrame
      order/
        - order reorder fingerprint
      restructure/
        - merge move
    route/
      model/
        - dto mapper permissions queries resources offBlockLines
      write/
        - writes mutators queue save lifecycle routes
      form/
        - RouteFormFields editSeed firstAscensionist
      similar/
        - SimilarRoutes similarMatches similarNames
      attributes/               # what a route says about itself
        - RouteGrade RouteRating RouteRatingInput RouteTags RouteTagsInput user-grade
      restructure/
        - merge move
    topo/                       # absorbs components/Topo
      model/
        - dto mapper permissions resources
      write/
        - writes mutators queue edit guards topos
      editor/
        - editor change fingerprint TopoEditorStage
      lines/
        - path order lines
      view/
        - Topo TopoImage TopoLens TopoLine TopoPhotoMissing imageBox panzoom
    file/                       # absorbs components/Media, MediaDropZone, NotUploadedBadge
      model/
        - dto mapper permissions queries resources readiness
      write/
        - writes mutators edit guards files
      upload/
        - upload upload-manager rejection finalize finalizeImage finalizeVideo
        dropzone/
          - MediaDropZone MediaUploadTile NotUploadedBadge
      cleanup/
        - cleanup orphanReport parentDeleted sweep
      media/
        viewer/
          - MediaViewer MediaStage MediaLightbox chrome keys toolbar
        tools/
          - MediaToolButton MediaToolTip MediaDeleteControl ShareSheet SourceField SourceSheet
        gallery/
          - MediaGrid MediaThumbnail MediaTile
    merge/                      # absorbs components/GuidebookPicker
      model/
        - dto fields sides pair answers
      write/
        - merge repoint restore rewriteReferences
      preview/
        - preview preview.device catalogue
      picker/
        - GuidebookPicker BelongsTo selection Selectable SelectToggle RestructureRows restructure
      move/
        - MovePanel MoveSheet BulkMove moves
      combine/
        - MergePanel MergeSheet
    attributes/                 # small parts of a route or block that have their own table
      geolocation/
        model/
          - GeolocationMeta distance dto mapper queries resources
      grade/                    # absorbs components/GradeDonut, GradeHistogram
        model/
          - dto mapper queries resources grades
        chart/
          - GradeDonut GradeHistogram donut counts
        scale/
          - color label GradePicker
      firstAscensionist/
        model/
          - FirstAscentField dto mapper queries resources
  logbook/                      # what a user logs and keeps
    ascent/
      model/
        - dto mapper permissions queries resources
      write/
        - writes mutators queue save lifecycle
      form/
        - AscentFormFields editSeed ConditionPicker ConditionsPill
      type/
        - AscentType AscentTypeGlyph AscentTypeInput status
      summary/
        - stats projects sessions list accolade AscentRow
    favorite/
      model/
        - dto mapper queries resources
      write/
        - writes mutators queue save favorite
  membership/                   # who belongs to which region, and their roles
    region/
      model/
        - dto mapper permissions queries resources paths limits
      write/
        - writes mutators regions testLock fixture reauthCommands
      settings/
        - settings tagVocabulary tags coverage sameLayer mapLayers edit
      admin/                    # >5 sub-features worth, so nested
        - adminScreen stats
        members/
          - members invitations invite memberRestore
        ownership/
          - ownership guards
      lifecycle/
        - create delete deleteRegion
    user/                       # absorbs components/Profile, ContributionCalendar
      model/
        - dto mapper queries resources
      write/
        - writes mutators settings
      account/
        - provision unconfirmed delete
      profile/
        - ProfileView ProfileHeader crumbs profile ContributionCalendar
        lists/
          - ProfileFavorites ProfileRouteList ShowMoreList SectionHeading
    rolePermission/
      model/
        - dto mapper queries resources
  feed/                         # what the app tells users about activity
    event/                      # absorbs components/EventFeed; cases/ is exempt
      model/
        - dto mapper queries resources entity
      feed/
        - feed grouping window EventFeed EventFilterSheet EventFilters EventLog
      card/
        - card cardView EventCard EventCatalogue EventWording fixtures
        text/
          - line meta metadata verbs EventMeta storedName
      change/
        - change changed EventChanges ProseDiff
      emit/                     # server side: write event rows
        - event events promotion routeRelation testContext fixture
      cases/                    # EXEMPT, unchanged
    reaction/                   # absorbs components/Reactions
      model/
        - dto mapper queries resources
      write/
        - writes mutators queue edit reaction retention
      comments/
        - CommentComposer CommentReactions CommentSheet Comments thread dismiss contextGesture
      emoji/
        - EmojiPicker ReactionChip ReactionPicker Reactions toggle
    notification/               # absorbs components/PushSetup
      model/
        - dto mapper queries resources
      write/
        - writes mutators queue notification notifications
      row/
        - NotificationRow caption sourceType
      push/
        - push delivery PushSetup testPush
      digest/
        - digest digestRun
      alerts/
        - adminAlert adminRecipients errorAlert signup
      inbox/
        - inbox directed retention dispatch
  moderation/                   # review, reports and feedback
    moderation/
      model/
        - dto mapper permissions subjects preview
      write/
        - writes mutators moderation admin
      decision/
        - DecisionList GroundField ItemCard RemovalChoice choice
      record/
        - record statement
      removal/
        - removal reverse undo retention
    report/
      model/
        - dto permissions queries resources href target
      write/
        - writes mutators report reports retention ReportButton
      triage/
        - ReportQueue ReportRow queue
    feedback/
      model/
        - dto mapper inbox
      write/
        - writes mutators submit notify feedback retention
components/                     # generic primitives only; entity-owned parts moved out
  shell/
    AppNav/
      - NavIcon NavRail TabBar items
    page/
      - PageHeader PageHeaderAction ProsePage Banner Breadcrumb SiblingNav siblingNav
    - SignOutGuard
  status/
    - StatusBar statusBar OfflineNotice UpdateBadge InstallApp Toaster
    pill/
      - PillHost StatusPill
  feedback/
    states/
      - LoadingIndicator EmptyState ErrorState Message Name
    Skeleton/
      - Skeleton SkeletonChart SkeletonImage SkeletonRows SkeletonStrip SkeletonText
    QueryState/
      - QueryError QueryState fallback remoteResource
    WriteOutcomes/
      - ReopenParentless ReviewLine WriteOutcomes kept
  overlay/
    - Dialog KbdTooltip Disclosure ActionBar MoreMenu
    Modal/
      - Modal Modal.desktop Modal.mobile sheetTestEnv types
      layout/
        - branch depth nested placement
  controls/
    - ShareButton SaveButton MenuRow SettingLink SettingSection
  display/
    text/
      Markdown/
        - CollapsibleMarkdown Markdown enrich index markdown references
        remark/
          - remark-disable-links remark-grades remark-references remark-safe-urls remark-safe-urls.coverage
      MarkdownEditor/
        - LinkForm LinkModal MarkdownEditor MarkdownEditorFixture reference-node submit-on-enter
      - RelativeTime
    visual/
      Icon/
        - Icon icons
      Image/
        - Image failure
      - Avatar BarChart StatTile DesignSurface
    entity/
      EntityRow/
        - AreaRow BlockRow RouteRow UserRow RouteList
        row/
          - Row RowDescription Thumb HydratedRow
      EntitySearch/
        - EntityList entityItems recent search
      - ReferencedBy
  forms/                        # was src/lib/forms
    core/
      - Form FormSteps store randomId page.fixture screen.fixture
    seed/
      - seed conflicts fingerprint was EditKeys
      gate/
        - FormGate FormGateFixture editSession gate serverWait
    validation/
      - schemas zod zod.locale issue
    submit/
      - command submitHold pressRepeat
    fields/
      - AuthField Picker ClearButton
      wrapper/
        - FieldWrapper FormError FormHint OptionalBadge
      conflict/
        - ConflictFrame ConflictNote ConflictStrip FieldConflict
    bot/
      - BotCheck HiddenBotForm botCheck proofOfWork proofOfWorkFixture proofOfWorkKey
map/
  base/
    - Map StaticMap base map types data polyline
  layers/
    - layers LayerSections tiles attribution MapCredit
  locate/                       # where am I / where is it: camera, GPS, and the two buttons that jump to a place
    - camera coords userLocation ShowOnMapButton DirectionsButton
  explore/
    - exploreData filter filteredRoutes narrow summary summaryCounts
  picker/
    - GeolocationPicker GeolocationPickerScreen pickerMapProps
ui/                            # what the UI layer runs on: ambient state, i18n, static assets
  connectivity/
    - engine online onlineHold sync pill wanted
  device/
    - device storage indexedDbStub.test-helper visualViewport clipboard now
  navigation/
    - navigation scroll trail visible
    search/
      - searchHistory searchQuery
  pwa/
    - install leave push
    worker/
      - serviceWorker serviceWorkerMessages updateReady wipe zeroStorage
  context/
    - global motion
    toast/
      - sessionEnded toast.effect toast
  i18n/
    - ago collator message relativeTime units
  assets/
    - Save-Bouldering.jpg by.svg cc.svg logo.png logo.svg nc.svg sa.svg
sync/
  powersync/
    queue/
      - queue queue.harness undo
      contract/
        - queueable queueable.contract subject
      ops/
        - queue.creates queue.edits queue.deletes queue.moves queue.devicerows deviceIds
      userstate/
        - queue.comments queue.favorites queue.local
    db/
      - db.svelte lock resume
    live/
      - resource.svelte collections threads watch parity
    streams/                    # schema.server.test checks the package's schema against Postgres
      - evaluate streams streams.local syncFlags schema.server.test
      shape/
        - commentRows eventRows
      feeds/
        - explain feed inbox comments
  zero/                         # server-side Zero query and mutator library
    - zql-schema zql-schema.gen types tenancy mutators
    query/
      - queries filters guidebook permissions
  read/
    - read readSlots
  write/
    - write writeResult checkSession authClient.test-helper serverMutator syncMutate syncMutateAuth
  resource/
    - resource.svelte source.svelte phase settled deleting connection
auth/
  app/
    - appRequest endpoint
    contract/
      - v1 v1.contract versions outdated refusal constants
    identity/
      - appleToken appleReauth association bearer handoff carrier
  codes/
    - CodeEntry CodeEntryFixture MailedCodeStep codeAttempts codeFlows codes mail
  methods/
    - identities lastMethod methods unlink.gotrue
    providers/
      - AppleLogo GoogleLogo ProviderBlock TermsAgree AuthSteps
  oauth/
    flow/
      - flow transaction seal cookieJar testEnv
    providers/
      - providers linking issuer goTrue appleSignInEvents mailForwarding
  password/
    - NewPasswordStep common-passwords.txt password passwordPolicy passwords
  reauth/
    - ConfirmWithApple ReauthStep ReauthStepFixture appleConfirmation reauth reauthSteps reauthUndeliverable
  session/
    - index session authServer verify devices contested
    gotrue/
      - gotrue.contract gotrue gotrueGuards keys events retention
infra/                       # server and tooling infrastructure with no UI
  db/
    schema/
      - schema types typeLookup retired retiredUuids counters driverDates
    policy/
      - policy regionPolicies grants authGuards
    connection/
      - db pinned serverOnly supabaseAdmin secretKey testDb testAccounts
    migrate/
      - migrate migrate-step
    scripts/                    # existing folder, unchanged except region/
      - probe-storage-throughput setup-table-permissions
      guidebook/
        - guidebook-import guidebookApply guidebookPlan importRefs nextcloud
      migrations/               # EXEMPT
      region/
        - regionScripts
        move/
          - move-area moveArea regionMove
        purge/
          - purge-region purgeRegion
        split/
          - split-region splitRegion
      seed/
        - seed-dev-region seed-notifications seed-volume
  email/
    templates/
      - templates generate brand brand.cli shell push-templates test-send
    messages/
      - account feedback invite membership
    delivery/
      - send sendQuota suppression
  hooks/
    - auth crossSite paraglide rate-limit rate-limiting
  logging/
    - errors dto failure repeats retention
    capture/
      - crash report resumeLog stringify syncHealth
  remote/
    - kit-internal.d
    access/
      - authed require gates lock mutation cron
    restore/
      - restoreFidelity restoreSnapshots softDeletedParent
    harness/
      - testCommands testHarness testRegion
  media/
    images/
      - derivatives nextcloud.provider provider
    videos/
      - provider hdr hls observed view
      bunny/
        - bunny bunny.provider bunny.webhook
```

## Grouping rationale (one line each, from the import graph)

- Top level (7): `entities` (all synced domain data), `components` (generic UI + form framework), `map` (OpenLayers and its screens), `ui` (what the UI layer runs on: state, i18n, assets), `sync` (PowerSync + Zero + read/write plumbing), `auth`, `infra` (db, email, hooks, logging, remote guards, image/video providers; no UI).
- `entities` root is 5 domains plus `device/` and `ref/`: `guidebook` (area, block, route, topo, file, merge, attributes: the climbing hierarchy and the content shared across it; they share lifecycle and restructure code), `logbook` (ascent, favorite: what a user logs and keeps), `membership` (region, user, rolePermission: who belongs where and what they may do), `feed` (event, reaction, notification: what the app tells users about activity), `moderation` (moderation, report, feedback: review and what users say to us). Entity folders are now `entities/<domain>/<name>/` (one extra level; AGENTS.md wording and every `$lib/entities/<name>/...` import change).
- `guidebook/attributes/` holds geolocation, grade, firstAscensionist: tiny model-only entities used by route, block and area rows; keeps `guidebook` at 7.
- `merge/` takes `components/GuidebookPicker`: only RouteList, ReopenParentless, explore and add flows import it, and all are move/merge UIs. It sits in `guidebook` because it merges and moves areas, blocks and routes.
- `moderation/moderation/` repeats the name on purpose: the domain is the review area, the inner folder is the entity of that name.
- `file/` takes Media, MediaDropZone, NotUploadedBadge (importers: ascent, notification, topo, routes); `videos/` and `images/` stay in `infra/media` because `components/Image` and routes `/image` use them as well as file.
- `components/forms` (was `$lib/forms`): the form framework is a UI role; `bot/` stays inside because BotCheck/HiddenBotForm are its components and routes import both halves.
- `map/locate/` takes ShowOnMapButton and DirectionsButton: only routes import them, both jump to a place.
- `auth/session` absorbs `auth/server` (renamed: `server/` is a kind folder) and the root `index.ts`/`session.remote.ts`; `mail` joins `codes` (it sends the codes), `mailForwarding` joins `oauth/providers` (Apple relay), `events`+`retention` sit under `session/gotrue` (they log and sweep GoTrue and auth events).
- `sync/powersync/queue`: the 8 `queue.*.server.test` suites are split by what they write (`ops` = row creates/edits/deletes/moves, `userstate` = comments/favorites/local); they have no source module of their own.
- `sync/powersync/streams/shape` = commentRows, eventRows (import entity mappers). The card nodes they read, `COMMENT` among them, live in the package's `cardTree`, so no SQL module imports a mapper.
- `db/connection` keeps testDb and testAccounts with the connection code they open; `db/schema` holds schema + typed lookups; `drizzle.config` and `generate:*` scripts point at these.

## Moved `.remote.ts` files (old paths keep a shim for one release)

15 `.remote.ts` files under src/lib: 12 move, 3 keep their path.

| #    | Old path                                              | New path                                                          |
| ---- | ----------------------------------------------------- | ----------------------------------------------------------------- |
| 1    | src/lib/auth/session.remote.ts                        | src/lib/auth/session/session.remote.ts                            |
| 2    | src/lib/sync/read.remote.ts                           | src/lib/sync/read/read.remote.ts                                  |
| 3    | src/lib/logging/errors.remote.ts                      | src/lib/infra/logging/errors.remote.ts                            |
| 4    | src/lib/entities/file/files.remote.ts                 | src/lib/entities/guidebook/file/write/files.remote.ts             |
| 5    | src/lib/entities/merge/merge.remote.ts                | src/lib/entities/guidebook/merge/write/merge.remote.ts            |
| 6    | src/lib/entities/notification/notifications.remote.ts | src/lib/entities/feed/notification/write/notifications.remote.ts  |
| 7    | src/lib/entities/feedback/feedback.remote.ts          | src/lib/entities/moderation/feedback/write/feedback.remote.ts     |
| 8    | src/lib/entities/region/regions.remote.ts             | src/lib/entities/membership/region/write/regions.remote.ts        |
| 9    | src/lib/entities/region/stats.remote.ts               | src/lib/entities/membership/region/admin/stats.remote.ts          |
| 10   | src/lib/entities/report/reports.remote.ts             | src/lib/entities/moderation/report/write/reports.remote.ts        |
| 11   | src/lib/entities/event/events.remote.ts               | src/lib/entities/feed/event/emit/events.remote.ts                 |
| 12   | src/lib/entities/moderation/moderation.remote.ts      | src/lib/entities/moderation/moderation/write/moderation.remote.ts |
| stay | src/lib/auth/password/password.remote.ts              | unchanged                                                         |
| stay | src/lib/auth/methods/identities.remote.ts             | unchanged                                                         |
| stay | src/lib/auth/reauth/reauth.remote.ts                  | unchanged                                                         |

Route-level `.remote.ts` files under src/routes are untouched.

`.remote.test.ts` files that follow their source: stats.remote.test (to admin/), regions.remote.test and reauthCommands.remote.test (to region/write/), read.remote.test and readSlots.remote.test (to sync/read/), reports.remote.test, moderation.remote.test, feedback.remote.test, finalizeImage/finalizeVideo.remote.test (to file/upload/), merge.remote.test, session.remote.test, errors.remote.test, `remote/restoreFidelity|restoreSnapshots.remote.test` (to infra/remote/restore/), `softRestore.remote.test` (to area/lifecycle/).

## Depth and counts

- Max folder depth under src/lib: 5 (file paths reach depth 6). Deepest: `entities/guidebook/file/media/viewer`, `entities/guidebook/file/upload/dropzone`, `entities/guidebook/attributes/grade/chart`, `entities/membership/region/admin/members`, `infra/db/scripts/region/move`.
- Folders (excluding src/lib itself, counting the two exempt ones as leaves): 232. Per depth: 1:7, 2:44, 3:64, 4:99, 5:18.
- Modules placed: 832 (today: 119 folders; 48 over the 7 cap).
- Entity folders: all 19 have `model/` and no loose files at their root. No `write/` for event, rolePermission, geolocation, grade, firstAscensionist (they have no writes/mutators files). Max 5 sub-features per entity (ascent, event, notification hit 5); region nests `members/` and `ownership/` under `admin/`.

## Could not place sensibly / weak spots

- `common-passwords.txt` (data in `auth/password`): not a module in the code sense; left beside password policy.
- `infra/remote/harness` (testCommands, testHarness, testRegion) and `queue.harness`: shared test infrastructure with no owning domain; a kind-like name, kept because they are imported by many domains.
- `entities/membership/region/write` holds `fixture`, `testLock`, `reauthCommands` (test-only; no better home).
- `event/emit` is a name guess for event.server, promotion, routeRelation, testContext, fixture; the bodies were not read. Same for `area.server`, `areas`, `blocks`, `routes` server tests (placed with lifecycle/write).
- `auth/session/index.ts` is imported as `$lib/auth` by many files (a barrel-like entry). Moving it breaks every `$lib/auth` import; consider splitting it as a separate task.
- `ui/device/` (device, storage, clipboard, now) and `entities/device/` (deviceId, device merges and moves) share a name at different levels; `$lib/ui/device` vs `$lib/entities/device` reads ambiguously in imports.
- Path references outside src/lib that must change: package.json generate scripts (`zql-schema.gen.ts`, powersync `schema.ts`, `email/generate`, `brand.cli`), drizzle config (`db/schema.ts`), `db/scripts/*` run paths, `vite.config.ts` SERIAL_TESTS, `src/sw.ts` (pwa), `queueable.contract.json` and `v1.contract.json` readers, `gates.test.ts` names, AGENTS.md citations (`$lib/state/scroll`, `$lib/forms/was`, `$lib/map/base.svelte.ts`, `$lib/entities/<name>/`).
- Not read: file contents for the remaining server handlers; grouping is by name, importer fan-in, and the earlier draft. Import fan-in spot checks were done for ShowOnMapButton, DirectionsButton, GradeDonut, GradeHistogram, forms/bot, videos, images only.
