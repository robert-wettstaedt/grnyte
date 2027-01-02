<script lang="ts">
  import { beforeNavigate } from '$app/navigation'
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import RouteRow from '$lib/components/display/entity/EntityRow/RouteRow.svelte'
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import QueryError from '$lib/components/feedback/QueryState/QueryError.svelte'
  import SkeletonRows from '$lib/components/feedback/Skeleton/SkeletonRows.svelte'
  import ErrorState from '$lib/components/feedback/states/ErrorState.svelte'
  import LoadingIndicator from '$lib/components/feedback/states/LoadingIndicator.svelte'
  import ConflictStrip from '$lib/components/forms/fields/conflict/ConflictStrip.svelte'
  import { createConflicts, type Conflicts } from '$lib/components/forms/seed/conflicts.svelte'
  import { dropRestoreParam, keptRefusal, restoreParam } from '$lib/components/forms/seed/gate/editSession.svelte'
  import { noEditPermission } from '$lib/components/forms/seed/gate/gate'
  import { serverWait } from '$lib/components/forms/seed/gate/serverWait.svelte'
  import Modal from '$lib/components/overlay/Modal/Modal.svelte'
  import OfflineNotice from '$lib/components/status/OfflineNotice.svelte'
  import { rowNid } from '$lib/entities/device/deviceId.svelte'
  import { locateFromPhotos } from '$lib/entities/guidebook/block/geolocation/geolocation'
  import { blockDetail, blockRouteList } from '$lib/entities/guidebook/block/model/resources.svelte'
  import { estimateBlockGeolocation } from '$lib/entities/guidebook/block/write/writes'
  import { imageRejectionMessage } from '$lib/entities/guidebook/file/upload/rejection'
  import { ImageUpload } from '$lib/entities/guidebook/file/upload/upload-manager.svelte'
  import { deleteRoute, restoreRoute } from '$lib/entities/guidebook/route/write/writes'
  import { createTopoEditor } from '$lib/entities/guidebook/topo/editor/editor.svelte'
  import TopoEditorStage from '$lib/entities/guidebook/topo/editor/TopoEditorStage.svelte'
  import { blockTopoList } from '$lib/entities/guidebook/topo/model/resources.svelte'
  import Topo from '$lib/entities/guidebook/topo/view/Topo.svelte'
  import {
    createTopo,
    deleteTopo,
    reorderTopos,
    replaceTopoImage,
    saveTopoLines,
  } from '$lib/entities/guidebook/topo/write/writes'
  import { userAscentStatus } from '$lib/entities/logbook/ascent/model/resources.svelte'
  import RemovalChoice from '$lib/entities/moderation/moderation/decision/RemovalChoice.svelte'
  import { entityHref } from '$lib/entities/ref/href'
  import { reportIfOnline } from '$lib/infra/logging/capture/report'
  import { m } from '$lib/paraglide/messages.js'
  import type { WriteRejection } from '$lib/sync/write/writeResult'
  import { awaitsServer, dismissRefusal, refusals } from '$lib/ui/connectivity/engine'
  import { isOnline } from '$lib/ui/connectivity/online.svelte'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { FAILURE_TOAST_MS, notifyError, offerUndo, toaster } from '$lib/ui/context/toast/toast'
  import { back } from '$lib/ui/navigation/navigation.svelte'
  import { orderFingerprint } from '@grnyte/shared/entities/device/fingerprint'
  import { gradeLabel } from '@grnyte/shared/entities/guidebook/grade/label'
  import { canDeleteRoute, canEditRoute } from '@grnyte/shared/entities/guidebook/route/permissions'
  import { canEditTopo } from '@grnyte/shared/entities/guidebook/topo/permissions'
  import { offersRemovalChoice } from '@grnyte/shared/entities/moderation/moderation/permissions'
  import { subjectKey } from '@grnyte/shared/queue/keys'
  import { expectingMore, summaryOf } from '@grnyte/shared/sync/phase'
  import { getGradeBand } from '@grnyte/shared/theme/colors'
  import { bestTopo } from '@grnyte/shared/topo/best'
  import type { LineValue } from '@grnyte/shared/topo/editor/line'
  import { anchorX } from '@grnyte/shared/topo/order'
  import { canEditPoints, convertPathToPoints, normalizePoints } from '@grnyte/shared/topo/path'
  import { imageRejection } from '@grnyte/shared/upload/limits'
  import { tick } from 'svelte'
  import { SvelteMap } from 'svelte/reactivity'
  import { fly } from 'svelte/transition'
  import { topoEditorKeydown } from './keydown'
  import TopoAddRouteModal from './TopoAddRouteModal.svelte'
  import TopoEditorHud from './TopoEditorHud.svelte'
  import TopoEditRouteModal from './TopoEditRouteModal.svelte'
  import TopoPhotoStrip from './TopoPhotoStrip.svelte'
  import TopoRouteCard from './TopoRouteCard.svelte'

  const global = getGlobalState()

  const blockId = $derived.by(rowNid('blocks', () => page.params.id))

  const block = blockDetail(() => blockId)
  const topos = blockTopoList(() => blockId)
  const routes = blockRouteList(() => blockId)
  const ascentStatus = userAscentStatus(() => global.user?.id)

  const blockHref = $derived(entityHref('blocks', blockId))

  // The batched dirty session. Committed lines come straight off the topo view, mapped to the
  // editor's EditLine shape; the controller clones them into a local working doc on first edit.
  // Legacy pixel-space paths (pre-normalization rows the migration skipped) are normalized by
  // the image dimensions here so editing them doesn't clamp the coords into 0-1 and mangle them.
  const editor = createTopoEditor((topoId) => {
    // `undefined`, not `[]`: "cannot say yet" rather than "no lines". A partial snapshot maps an
    // empty list for a photo that has plenty, and the basis stamped from it would be frozen.
    if (topos.phase.kind !== 'answered') return undefined
    const view = topos.data.find((v) => v.id === topoId)
    if (view == null) return undefined

    return view.lines.map((line) => ({
      path: line.path,
      points: normalizePoints(line.points, view.imageWidth, view.imageHeight),
      routeFk: line.routeId,
      topType: line.topType,
    }))
  })

  // Region-EDIT gates the whole editor. Rendered, not redirected: a silent bounce back to the
  // block left the reader with no idea why the editor refused to open.
  const canEditHere = $derived(block.data == null || canEditTopo(global.userRegions, block.data))

  // Precedence copied from QueryState (offline, then error, then empty), which this page cannot
  // use: it is `absolute inset-0` and reads `block.data` from `<svelte:head>` at the top level.
  // Keep the order, or the two surfaces drift.
  const blockOffline = $derived(block.phase.kind === 'unavailable')
  const blockErrored = $derived(block.phase.kind === 'error')
  const toposCount = $derived(summaryOf(topos.phase, topos.data.length))
  const blockEmpty = $derived(block.phase.kind === 'answered' && block.phase.empty)

  // A photo whose saved lines left the device waits for the server's copy before the editor opens.
  const sentTopo = $derived(topos.data.find((view) => view.pending && awaitsServer('topos', view.id)))
  const wait = serverWait(
    () => (topos.phase.kind === 'answered' ? { pending: sentTopo != null } : undefined),
    'topos',
    () => sentTopo?.id,
  )
  const waitState = $derived(wait.state({ href: blockHref, label: m.blocks_viewBlock() }))

  // `canEditHere` reads a missing block as "still loading", so every consumer needs this instead:
  // the window handler and the effects would otherwise stay armed behind the not-found screen.
  const editorLive = $derived(!blockOffline && !blockErrored && !blockEmpty && canEditHere && waitState == null)

  // Initial selection, applied once topos load. A ?topo=<id> deep-link (from the topo detail
  // page) opens on that photo; ?route=<id> (from a route detail page) opens on the photo the
  // route is drawn on with its line selected, or on the first photo with a fresh line armed
  // when it isn't drawn anywhere yet. No param falls back to the first photo. Latched so it
  // runs once, then the user drives selection.
  let selectionApplied = false
  // fallow-ignore-next-line complexity -- unchanged by the offline edits; held here so the page baseline can shrink
  $effect(() => {
    // `settled`, because this effect can DRAW: `?route=` arms a line, which stamps the basis.
    // A partial snapshot also makes `bestTopo` miss a route that is already drawn, so it
    // would arm a second one. Deferring is safe: nothing is latched until it runs.
    if (selectionApplied || topos.phase.kind !== 'answered' || topos.data.length === 0 || !editorLive) return
    selectionApplied = true

    const routeParam = page.url.searchParams.get('route')
    if (routeParam != null) {
      const hit = bestTopo(topos.data, Number(routeParam))
      editor.topoId = hit?.view.id ?? topos.data[0].id
      if (hit == null) {
        // Not drawn anywhere: start a fresh line, armed to place the first point.
        editor.addLine(Number(routeParam))
        editor.pointType = 'start'
      } else {
        editor.selectRoute(Number(routeParam))
      }
      return
    }

    const topoParam = page.url.searchParams.get('topo')
    const wanted = topoParam == null ? undefined : topos.data.find((topo) => topo.id === Number(topoParam))
    editor.topoId = wanted?.id ?? topos.data[0].id
  })

  // Opened from a refusal notice, or with one kept for this block when the editor opened (decided once: an online
  // save's own refusal passes through the list): the refused saves laid on the device's lines, once both are here.
  const keptId = keptRefusal(() => subjectKey('blocks', blockId), 'lines')
  const param = restoreParam(keptId)
  const restoreId = $derived(param() ?? keptId())
  let restoredFor: null | string = null
  // The photo the open restore laid its saves on, until this page saves it.
  let restoredTopo = $state<number>()
  // fallow-ignore-next-line complexity -- one restore waits on the rows, the live editor and its id, then lays each save
  $effect(() => {
    if (restoreId == null || topos.phase.kind !== 'answered' || routes.phase.kind !== 'answered' || !editorLive) return
    const refused = refusals().find((refusal) => refusal.id === restoreId)
    if (refused == null) {
      // Discarded from the notice: back to the device's lines. An Undo lists it again, which restores it again.
      if (restoredTopo != null) editor.forget(restoredTopo)
      restoredTopo = undefined
      restoredFor = null
      return
    }
    if (restoredFor === restoreId) return
    restoredFor = restoreId
    // A queued save names its routes by uuid (`saveTopoLines`); the editor keys them by serial.
    const nids = new Map(routes.data.map((route) => [route.uuid, route.id]))
    const saves = (refused.writes ?? [refused.args]).map(
      (args) => JSON.parse(args) as { changes: { line: LineValue | null; routeFk: number | string }[]; topoId: number },
    )
    restoredTopo = saves[0].topoId
    // A route the device no longer holds drops out.
    const nid = (key: number | string) => (typeof key === 'number' ? key : nids.get(key))
    editor.restore(
      restoredTopo,
      saves.map((save) => ({
        changes: save.changes.flatMap(({ line, routeFk }) => {
          const local = nid(routeFk)
          return local == null ? [] : [{ line, routeFk: local }]
        }),
      })),
    )
    conflictsOf(restoredTopo).add(refused.conflicts ?? [], true)
  })
  // Discarded in the pill: the refusal goes too, or the next open lays it back on. `restoredFor` stays, so the
  // restore does not run again before the dismiss lands; the notice's Discard clears `restoredTopo` first.
  $effect(() => {
    if (restoredTopo == null || restoredFor == null || editor.hasDoc(restoredTopo)) return
    void dismissRefusal(restoredFor)
    dropRestoreParam()
    restoredTopo = undefined
  })
  // Theirs pressed on every conflicting line leaves nothing to save; an Undo back to theirs settles nothing.
  const settled = (topoId: number) =>
    !editor.isDirty(topoId) && (lineConflicts.get(topoId)?.list.every((conflict) => conflict.picked) ?? false)

  // Each photo's lines someone else redrew meanwhile, by route, with Mine | Theirs (design D8).
  const lineConflicts = new SvelteMap<number, Conflicts>()
  function conflictsOf(topoId: number): Conflicts {
    const known = lineConflicts.get(topoId)
    if (known != null) return known
    const conflicts = createConflicts(
      () => !topos.data.find((view) => view.id === topoId)?.pending && (editor.deviceLines(topoId) ?? false),
    )
    lineConflicts.set(topoId, conflicts)
    return conflicts
  }
  // A dropped doc (Discard, a discarded restore, a synced save) leaves nothing to conflict.
  $effect(() => {
    for (const topoId of lineConflicts.keys()) if (!editor.hasDoc(topoId)) lineConflicts.delete(topoId)
  })
  const conflicts = $derived(editor.topoId == null ? undefined : lineConflicts.get(editor.topoId))
  const lineViews = $derived(
    (conflicts?.list ?? []).flatMap(({ line }) => {
      if (line == null || editor.topoId == null) return []
      const access = editor.lineAccess(editor.topoId, line)
      const view = conflicts?.view('lines', access, line)
      return view == null ? [] : [{ access, line, view }]
    }),
  )
  const selectedConflict = $derived(lineViews.find(({ line }) => line === editor.selectedRouteFk)?.view)
  const ghosts = $derived(
    lineViews.flatMap(({ line, view }) => {
      const other = view.other as LineValue | undefined
      return other == null ? [] : [{ points: convertPathToPoints(other.path), routeFk: line }]
    }),
  )
  // A line redrawn after Theirs is Mine again.
  $effect(() => {
    for (const { access, view } of lineViews) view.typed(access.value())
  })

  const currentTopo = $derived(topos.data.find((view) => view.id === editor.topoId) ?? topos.data[0])
  const routeById = $derived(new Map(routes.data.map((route) => [route.id, route])))

  // A topo with legacy pixel-space lines that can't be normalized (missing/mismatched image dims)
  // is shown read-only: editing would mix pixel and 0-1 coords and Save would overwrite the stored
  // path with garbage. New/empty topos and normal 0-1 topos stay fully editable.
  const currentTopoEditable = $derived(
    currentTopo == null ||
      currentTopo.lines.every((line) => canEditPoints(line.points, currentTopo.imageWidth, currentTopo.imageHeight)),
  )

  // Lines for the read-only viewer branch, numbered left-to-right like the editor and the viewer.
  const readOnlyLines = $derived.by(() => {
    if (currentTopo == null) return []
    const ordered = [...currentTopo.lines].sort((a, b) => anchorX(a) - anchorX(b))
    const numberById = new Map(ordered.map((line, index) => [line.id, index + 1]))
    return currentTopo.lines.map((line) => ({
      band: getGradeBand(line.gradeFk),
      id: line.id,
      number: numberById.get(line.id),
      points: line.points,
      topType: line.topType,
    }))
  })

  // Live left-to-right numbering off the working doc, so numbers update as points move.
  const drawnOrder = $derived(
    editor.currentLines.filter((line) => line.points.length > 0).sort((a, b) => anchorX(a) - anchorX(b)),
  )
  const routeNumber = $derived(new Map(drawnOrder.map((line, index) => [line.routeFk, index + 1])))

  const stageLines = $derived(
    editor.currentLines
      .filter((line) => line.points.length > 0 || line.routeFk === editor.selectedRouteFk)
      .map((line) => ({
        band: getGradeBand(routeById.get(line.routeFk)?.gradeFk),
        number: routeNumber.get(line.routeFk),
        points: line.points,
        routeFk: line.routeFk,
        selected: line.routeFk === editor.selectedRouteFk,
        topType: line.topType,
      })),
  )

  const topoRoutes = $derived(
    drawnOrder.flatMap((line) => {
      const route = routeById.get(line.routeFk)
      return route == null ? [] : [route]
    }),
  )

  const topoRouteCount = $derived(summaryOf(topos.phase, topoRoutes.length))

  const selectedRoute = $derived(editor.selectedRouteFk == null ? undefined : routeById.get(editor.selectedRouteFk))

  // 1-based position of the shown photo in the strip: for the routes sheet subtitle and
  // the per-photo actions title.
  const currentTopoIndex = $derived(topos.data.findIndex((topo) => topo.id === currentTopo?.id))

  // Block routes not yet on this photo: the add-route picker's candidates. Empty lines don't
  // count as drawn: a route picked and then abandoned without placing points must stay pickable,
  // or it would be stranded (in no list, not dirty, unreachable).
  const drawnFks = $derived(
    new Set(editor.currentLines.filter((line) => line.points.length > 0).map((line) => line.routeFk)),
  )
  const candidates = $derived(routes.data.filter((route) => !drawnFks.has(route.id)))
  // Gate on the selected route itself, not only its region: canDeleteRoute also grants an EDITor
  // the routes they created, and that branch needs the row's `createdBy`.
  const canDeleteSelectedRoute = $derived(
    selectedRoute != null && canDeleteRoute(global.userRegions, global.user?.id, selectedRoute),
  )
  const canEditSelectedRoute = $derived(selectedRoute != null && canEditRoute(global.userRegions, selectedRoute))

  let routesOpen = $state(false)
  let routeFormOpen = $state(false)
  let linesHidden = $state(false)
  let zoom = $state(1)
  let viewAtRest = $state(true)
  let zoomResetSignal = $state(0)
  let isFullscreen = $state(false)
  let saving = $state(false)
  let photoBusy = $state(false)
  let fileInput = $state<HTMLInputElement>()
  let replaceTargetId = $state<number>()

  function toggleFullscreen() {
    if (document.fullscreenElement == null) {
      document.documentElement.requestFullscreen?.().catch(() => {})
    } else {
      document.exitFullscreen?.()
    }
  }

  // The selection unmounts this panel, so let it finish closing first: a dialog torn down while a
  // nested one deactivates throws out of focus-trap's unpause, aborting its aria-hidden restore.
  async function addRouteLine(routeId: number) {
    routesOpen = false
    await tick()
    editor.addLine(routeId)
    editor.pointType = 'start'
  }

  let choice = $state<{ id: number; kind: 'route' | 'topo'; ontidy: () => Promise<void>; title: string }>()
  let choosing = $state(false)
  const choose = async (next: NonNullable<typeof choice>) => {
    choice = next
    await tick()
    choosing = true
  }
  const offersChoice = (ownLeaf = false) =>
    block.data != null && offersRemovalChoice(global.userRegions, block.data.regionFk, ownLeaf)

  async function deleteSelectedRoute() {
    if (selectedRoute == null) return
    if (offersChoice()) {
      const route = selectedRoute
      return choose({ id: route.id, kind: 'route', ontidy: () => removeRoute(route), title: route.name })
    }
    await removeRoute(selectedRoute)
  }

  async function removeRoute({ id, uuid }: { id: number; uuid: string }) {
    try {
      // Not runCommand/withUndo: deleteRoute names the block page (right for the route screen,
      // wrong here): stay in the editor, keep the undo snackbar.
      const result = await deleteRoute({ blockFk: blockId, id, uuid })
      // No snapshot: a second tap while the first delete runs, which has committed nothing yet.
      if (result?.data == null) return
      // Purge the route from every local doc and history only after the delete commits, so
      // neither Save nor undo can resurrect a line pointing at the deleted route, and a
      // failed delete leaves the drawn line intact instead of silently dropping it.
      editor.removeRouteEverywhere(id)
      await offerUndo(result.data, result.queued ? result.writeId : undefined, {
        message: m.routes_deleted(),
        onUndo: async (snapshot) => {
          await restoreRoute(snapshot)
          editor.restoreRouteEverywhere(id)
        },
      })
    } catch (cause) {
      notifyError(cause)
    }
  }

  // Photos are immediate writes, not part of the dirty session.

  function pickPhoto(replaceId?: number) {
    if (!isOnline()) return
    replaceTargetId = replaceId
    // Replace swaps one photo, so only Add allows a multi-select (set imperatively: the click
    // opens the OS picker in the same tick, before a reactive attribute would flush).
    if (fileInput != null) fileInput.multiple = replaceId == null
    fileInput?.click()
  }

  // fallow-ignore-next-line complexity -- unchanged by the offline edits; held here so the page baseline can shrink
  async function onFilePicked(event: Event) {
    const input = event.currentTarget as HTMLInputElement
    const files = [...(input.files ?? [])]
    input.value = ''
    if (files.length === 0 || block.data == null) return

    // Same gate the drop zone applies. Without it an 80MB file or a PDF uploads its whole
    // body before the staging bucket refuses it, and comes back as a bare `upload_failed`.
    const accepted: File[] = []
    for (const file of files) {
      const rejection = imageRejection(file)
      if (rejection == null) {
        accepted.push(file)
      } else {
        toaster.create({
          duration: FAILURE_TOAST_MS,
          title: `${file.name}: ${imageRejectionMessage(rejection)}`,
          type: 'error',
        })
      }
    }
    if (accepted.length === 0) return

    photoBusy = true
    try {
      for (const file of accepted) {
        // Per-file: one failed upload must not silently drop the rest of the batch.
        const upload = new ImageUpload(file)
        try {
          upload.start()
          const row = await upload.finalize({ id: block.data.id, type: 'block' })
          if (replaceTargetId != null) {
            await replaceTopoImage(replaceTargetId, row.id)
          } else {
            const result = await createTopo(block.data.id, row.id)
            if (result?.data != null) editor.topoId = result.data.id
          }
        } catch (cause) {
          notifyError(cause)
        } finally {
          // These uploads are headless: no tile ever renders the preview, and nothing
          // registers them in pendingUploads, so nothing else would ever revoke the blob
          // the ImageUpload constructor creates. Without this every picked photo pins its
          // full bytes in memory for the rest of the session.
          URL.revokeObjectURL(upload.previewUrl)
        }
      }
      // Backfill an estimated pin from the photo's GPS when the block has none yet. Best-effort:
      // the topo upload is the real action, so a failure here is reported, never thrown.
      if (block.data.geolocation == null) {
        await estimateLocationFromPhotos(accepted)
      }
    } finally {
      photoBusy = false
      replaceTargetId = undefined
    }
  }

  async function estimateLocationFromPhotos(files: File[]) {
    if (block.data == null) return

    // Loaded here, not at module scope: EXIF is only ever read once someone picks a
    // photo, so keeping the parser off the page chunk costs the picker one round trip and saves
    // every other visit to this editor the whole download.
    //
    // `lite` rather than the default entry, which drags in the tif/png file parsers, the
    // IPTC/XMP/ICC/JFIF/IHDR segment parsers and every tag dictionary for one GPS read. `lite`
    // keeps the jpg *and* heic/avif file parsers, which an iPhone photo needs.
    // Never `mini`: it drops those, so an iPhone photo would silently read as having no GPS.
    //
    // exifr's package.json has no `exports` map, so this deep dist path is an internal file the
    // package makes no promise about, and only the version range holds it still. Pin exifr to an
    // exact version in package.json ("exifr": "7.1.3") so a patch bump cannot move or rename it.
    // @ts-expect-error -- no declarations ship for the deep path; `parse` is the root build's own.
    const exifr = (await import('exifr/dist/lite.esm.mjs')) as Pick<typeof import('exifr'), 'parse'>

    const blockId = block.data.id
    const outcome = await locateFromPhotos(files, {
      // `parse`, not the `gps` helper: that one collects range-read failures and then drops them,
      // so a failed read arrives looking exactly like a photo that carries no location.
      // ifd0 rides along because exifr's types do not let it be disabled; only `gps` is read.
      read: (file) => exifr.parse(file, { exif: false, gps: { pick: [1, 2, 3, 4] }, mergeOutput: false }),
      report: reportIfOnline,
      save: ({ lat, long }) => estimateBlockGeolocation({ id: blockId, lat, long }),
    })

    if (outcome === 'none') {
      toaster.create({ title: m.blocks_photoNoLocation(), type: 'info' })
    } else if (outcome === 'failed') {
      toaster.create({ duration: FAILURE_TOAST_MS, title: m.blocks_photoLocationFailed(), type: 'warning' })
    }
  }

  // An own photo's delete queues offline; the removal choice for someone else's needs a connection.
  const deleteOffersChoice = $derived(
    currentTopo != null && offersChoice(global.user?.id != null && currentTopo.createdBy === global.user.id),
  )

  async function deleteCurrentTopo() {
    if (currentTopo == null) return
    if (deleteOffersChoice) {
      const id = currentTopo.id
      return choose({ id, kind: 'topo', ontidy: () => removeTopo(id), title: m.topos_deletePhotoConfirm() })
    }
    if (!confirm(m.topos_deletePhotoConfirm())) return
    await removeTopo(currentTopo.id)
  }

  async function removeTopo(id: number) {
    const remaining = topos.data.find((topo) => topo.id !== id)
    try {
      await deleteTopo(id)
      // Drop the deleted topo's local doc too, or its dirty leftovers would make Save 404.
      editor.forget(id)
      editor.topoId = remaining?.id
    } catch (cause) {
      notifyError(cause)
    }
  }

  async function persistReorder(orderedIds: number[]) {
    if (block.data == null) return
    try {
      // `was`: the stored order the drop was made on, so a reorder synced in meanwhile refuses.
      const was = orderFingerprint(topos.data.map((topo) => topo.id))
      await reorderTopos({ blockId: block.data.uuid, orderedIds, was })
    } catch (cause) {
      notifyError(cause)
    }
  }

  function editRoute(routeFk: number) {
    editor.selectRoute(routeFk)
    routesOpen = false
  }

  // Topos saved but not yet echoed back by Zero. Their local docs are kept until the
  // committed lines catch up (isDirty flips false), then dropped. Discarding right after
  // the command would flash the stale pre-save lines for the replication-lag window.
  let pendingSync = $state<number[]>([])
  // The stage's photo is offline: points cannot be placed against it, so the HUD holds its actions.
  let photoOffline = $state(false)
  // Topos a save was refused over a line conflict: the next save, once, changes the lines now on the device.
  const stale: number[] = []

  function saved(id: number) {
    // Stamp the saved baseline so the pill/guard clear now, not after the Zero echo.
    editor.markSaved(id)
    if (id === restoredTopo && restoredFor != null) {
      void dismissRefusal(restoredFor)
      dropRestoreParam()
    }
    if (id === restoredTopo) restoredTopo = undefined
    lineConflicts.delete(id)
    pendingSync = [...pendingSync, id]
  }

  function refusedSave(id: number, cause: unknown) {
    const { field }: Partial<WriteRejection['body']> = Object(cause).body ?? {}
    if (field === 'lines' && !stale.includes(id)) stale.push(id)
  }

  async function save() {
    saving = true
    // Save each dirty topo independently: one failed photo must not skip the rest, and the
    // ones that did save should still clear their pill.
    // The first cause is kept: the count alone reduced every failure to the generic toast.
    const failures: unknown[] = []
    for (const id of editor.dirtyTopoIds) {
      rebaseIfStale(id)
      try {
        await saveTopoLines({ changes: editor.changesFor(id), topoId: id }).catch((cause) =>
          conflictsOf(id).note(cause),
        )
        saved(id)
      } catch (cause) {
        // A line conflict shows on its line: a toast would only send the user to this screen.
        if (!Object(cause).body?.conflicts?.length) failures.push(cause)
        refusedSave(id, cause)
      }
    }
    saving = false
    if (failures.length > 0) notifyError(failures[0])
  }

  function rebaseIfStale(id: number) {
    const at = stale.indexOf(id)
    // A pending topo's device lines are not the server's yet: it rebases on a later save.
    if (at < 0 || topos.data.find((view) => view.id === id)?.pending) return
    stale.splice(at, 1)
    editor.rebase(id)
  }

  $effect(() => {
    // Drop an id once the committed lines catch up (forget its doc), or once the editor no
    // longer tracks it at all (discardAll/forget already dropped the doc). Otherwise a
    // Discard right after Save would strand the id here for the page's lifetime.
    const done = pendingSync.filter((id) => !editor.hasDoc(id) || editor.syncedWithCommitted(id))
    if (done.length > 0) {
      for (const id of done) editor.forget(id)
      pendingSync = pendingSync.filter((id) => !done.includes(id))
    }
  })

  function leave() {
    back(blockHref)
  }

  // Guards every way out (back button, browser back, breadcrumbs), not only `leave`.
  beforeNavigate((navigation) => {
    // Nothing to lose behind the permission screen.
    if (editorLive && editor.dirty && !confirm(m.topos_leaveConfirm())) {
      navigation.cancel()
      return
    }
    // A settled restore's refusal goes on leaving, as a save's would: until then Mine can still bring it back.
    if (navigation.to?.url.pathname === page.url.pathname) return
    if (restoredTopo != null && restoredFor != null && settled(restoredTopo)) void dismissRefusal(restoredFor)
  })

  const onKeydown = topoEditorKeydown({
    editor,
    onEditRoute: () => {
      if (canEditSelectedRoute) routeFormOpen = true
    },
    onSave: () => {
      if (editor.dirty && !saving) save()
    },
    onToggleFullscreen: toggleFullscreen,
    surfaceOpen: () => routeFormOpen || routesOpen,
    topos: () => topos.data,
  })
</script>

<svelte:head>
  <title>
    {blockEmpty ? m.blocks_notFound() : `${m.topos_editTopos()} – ${block.data?.name ?? m.common_block()}`} – {PUBLIC_APPLICATION_NAME}
  </title>
</svelte:head>

<!-- Guarded, not moved: `<svelte:window>` has to stay at the top level. Capture phase, so an Escape
     that closes a dialog is seen while `formOpen` is still true: zag closes from a document
     listener, which in the bubble phase would already have run and left this one deselecting. -->
<svelte:window onkeydowncapture={editorLive && !photoOffline ? onKeydown : undefined} />
<svelte:document onfullscreenchange={() => (isFullscreen = document.fullscreenElement != null)} />

{#if blockOffline}
  <OfflineNotice excluded={block.phase.kind === 'unavailable' && block.phase.excluded} />
{:else if blockErrored}
  <ErrorState type="generic" title={m.queryState_error()} />
{:else if blockEmpty}
  <ErrorState type="notfound" title={m.blocks_notFound()} />
{:else if !canEditHere}
  <ErrorState {...noEditPermission({ href: blockHref, label: m.blocks_viewBlock() })} />
{:else if waitState != null}
  <ErrorState {...waitState} />
{:else}
  <div class={['bg-surface-950 absolute inset-0 top-0', routesOpen && 'md:right-94 lg:right-105']}>
    {#if currentTopo == null && expectingMore(topos.phase)}
      <!-- "No topos yet" is a claim about the whole list, so it waits for one. -->
      <div class="absolute inset-0 flex items-center justify-center" role="status" aria-label={m.common_syncing()}>
        <LoadingIndicator />
      </div>
    {:else if currentTopo == null && topos.phase.kind !== 'answered'}
      <!-- Offline with nothing confirmed: nothing is coming, and a photo cannot be added. -->
      <div class="absolute inset-0 flex items-center justify-center p-6">
        <OfflineNotice />
      </div>
    {:else if currentTopo == null}
      <div class="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
        <p class="text-surface-600-400 max-w-xs text-sm">{m.topos_emptyState()}</p>
        <button class="btn preset-filled-primary-500" disabled={photoBusy || !isOnline()} onclick={() => pickPhoto()}>
          {#if photoBusy}
            <LoadingIndicator />
          {:else}
            <Icon name="image" size={18} />
          {/if}
          {m.topos_addPhoto()}
        </button>
        {#if !isOnline()}
          <p class="text-surface-600-400 text-sm">{m.topos_addPhotoOffline()}</p>
        {/if}
      </div>
    {:else if currentTopoEditable}
      <TopoEditorStage
        class="h-full w-full"
        imagePath={currentTopo.imagePath}
        width={currentTopo.imageWidth}
        height={currentTopo.imageHeight}
        alt={m.topos_alt()}
        lines={linesHidden ? [] : stageLines}
        ghosts={linesHidden ? [] : ghosts}
        onPhotoFailure={(failure) => (photoOffline = failure === 'offline')}
        onZoom={(value, atRest) => {
          zoom = value
          viewAtRest = atRest
        }}
        resetZoom={zoomResetSignal}
        {editor}
      />
    {:else}
      <!-- Legacy pixel-space topo: read-only (the editor would mangle its coordinates). -->
      <div class="absolute inset-0 flex items-center justify-center p-4">
        <Topo
          class="max-h-full w-auto"
          imagePath={currentTopo.imagePath}
          width={currentTopo.imageWidth}
          height={currentTopo.imageHeight}
          alt={m.topos_alt()}
          lines={linesHidden ? [] : readOnlyLines}
        />
      </div>
      <div class="pointer-events-none absolute inset-x-0 top-16 z-20 flex justify-center px-3">
        <p class="preset-filled-surface-50-950 rounded-full px-3 py-1.5 text-center text-xs shadow-lg">
          {m.topos_legacyReadOnly()}
        </p>
      </div>
    {/if}
  </div>

  <TopoEditorHud
    {editor}
    bind:linesHidden
    {isFullscreen}
    {zoom}
    {viewAtRest}
    {saving}
    onLeave={leave}
    onToggleFullscreen={toggleFullscreen}
    onResetZoom={() => zoomResetSignal++}
    onSave={save}
    {photoOffline}
  />

  {#if block.data != null}
    <TopoEditRouteModal bind:open={routeFormOpen} block={block.data} routeId={selectedRoute?.id} />
  {/if}

  {#if currentTopo != null && currentTopoEditable && selectedRoute != null}
    <TopoRouteCard
      conflict={selectedConflict}
      {editor}
      route={selectedRoute}
      canDelete={canDeleteSelectedRoute}
      canEdit={canEditSelectedRoute}
      onDeleteRoute={deleteSelectedRoute}
      onEditRoute={() => (routeFormOpen = true)}
    />
  {:else}
    <div
      class="p-safe-3 no-page-zoom pointer-events-none absolute inset-x-0 bottom-0 z-30 flex flex-col items-stretch gap-2"
      transition:fly={{ duration: 220, y: 24 }}
    >
      <!-- Down here, clear of the HUD columns; a selected line's card carries its own note. -->
      <div class="w-full max-w-md self-center rounded-xl shadow-lg">
        <ConflictStrip conflicts={editor.topoId != null && settled(editor.topoId) ? undefined : conflicts} />
      </div>
      {#if currentTopo != null && currentTopoEditable && selectedRoute == null}
        <div class="pointer-events-auto flex justify-start">
          <Modal
            backdrop
            bind:open={routesOpen}
            panel
            panelClass="fixed inset-y-0 right-0 z-40"
            contentClass="h-full w-94 rounded-none border-y-0 border-r-0 lg:w-105"
            title={m.topos_routesOnPhoto()}
            subtitle={toposCount != null
              ? m.topos_position({ position: currentTopoIndex + 1, total: toposCount })
              : undefined}
            snapPoints={[0.7]}
          >
            {#snippet trigger(props)}
              <button
                {...props}
                type="button"
                class="preset-filled-surface-50-950 flex h-11 items-center gap-2 rounded-2xl px-4 text-sm font-bold shadow-lg"
                onclick={() => (routesOpen = true)}
              >
                <Icon name="list" size={18} />
                {m.topos_routes()}
                {#if topoRouteCount != null}
                  <span class="tabular-nums opacity-60">{topoRouteCount}</span>
                {/if}
              </button>
            {/snippet}

            {#if topoRoutes.length === 0 && topos.phase.kind === 'answered'}
              <p class="text-surface-600-400 py-6 text-center text-sm">{m.topos_noRoutesDrawn()}</p>
            {:else if topoRoutes.length === 0 && expectingMore(topos.phase)}
              <SkeletonRows count={2} lines={1} />
            {:else if topoRoutes.length === 0 && topos.phase.kind === 'error'}
              <QueryError compact />
            {:else if topoRoutes.length === 0}
              <OfflineNotice compact />
            {:else}
              <nav class="flex flex-col gap-1.5">
                {#each topoRoutes as route (route.id)}
                  <RouteRow
                    {route}
                    active={route.id === editor.selectedRouteFk}
                    grade={gradeLabel(global.grades, global.gradingScale, route.gradeFk)}
                    number={routeNumber.get(route.id)}
                    status={ascentStatus.get(route.id)}
                    detailsHref={entityHref('routes', route.id)}
                    onclick={() => editRoute(route.id)}
                  />
                {/each}
              </nav>
            {/if}

            {#snippet footer()}
              <!-- Only once the lines are whole: a drawn route would otherwise be offered again. -->
              {#if block.data != null && topos.phase.kind === 'answered'}
                <TopoAddRouteModal block={block.data} {candidates} onAdd={addRouteLine} />
              {/if}
            {/snippet}
          </Modal>
        </div>
      {/if}

      <TopoPhotoStrip
        topos={topos.data}
        currentTopoId={currentTopo?.id}
        {photoBusy}
        onSelect={(topoId) => (editor.topoId = topoId)}
        onAddPhoto={() => pickPhoto()}
        onReplacePhoto={(topoId) => pickPhoto(topoId)}
        deleteNeedsConnection={deleteOffersChoice}
        onDeletePhoto={deleteCurrentTopo}
        onReorder={topos.phase.kind === 'answered' ? persistReorder : undefined}
        total={toposCount}
      />

      <input bind:this={fileInput} type="file" accept="image/*" class="hidden" onchange={onFilePicked} />
    </div>
  {/if}
{/if}

{#if choice != null}
  <RemovalChoice bind:open={choosing} id={choice.id} kind={choice.kind} ontidy={choice.ontidy} title={choice.title} />
{/if}
