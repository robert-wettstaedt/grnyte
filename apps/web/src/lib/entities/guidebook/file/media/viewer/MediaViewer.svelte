<!--
  Fullscreen media viewer: a story/lightbox deck. The current media sits between its
  two siblings on a horizontal track; a single-finger drag moves the track live so the
  neighbour peeks in (release past a threshold pages, else it snaps back). A vertical
  drag translates + shrinks the current media and fades the backdrop toward the page
  behind (release past a threshold dismisses). Desktop gets side arrows + j/l keys.

  Gestures are read in the CAPTURE phase on the deck, so they fire before d3-zoom's
  bubble-phase handler on the media node; they only act on a single finger at fit scale
  (where d3's pan is a no-op), leaving pinch-zoom and zoomed panning entirely to d3.
-->
<script lang="ts">
  import { resolve } from '$app/paths'
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import { DESKTOP_QUERY } from '$lib/components/overlay/Modal/layout/branch'
  import { getTopSheet, scrimLevel, setEnclosingModal } from '$lib/components/overlay/Modal/layout/depth'
  import type { MediaFile } from '$lib/entities/guidebook/file/model/dto'
  import { deleteFile } from '$lib/entities/guidebook/file/write/writes'
  import { reportClaim } from '$lib/entities/moderation/report/model/dto'
  import { myOpenReport } from '$lib/entities/moderation/report/model/resources.svelte'
  import { videoView } from '$lib/infra/media/videos/view.svelte'
  import { m } from '$lib/paraglide/messages'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { notifyError, toaster } from '$lib/ui/context/toast/toast'
  import { canDeleteFile, canEditFile } from '@grnyte/shared/entities/guidebook/file/permissions'
  import { offersRemovalChoice } from '@grnyte/shared/entities/moderation/moderation/permissions'
  import { canReport } from '@grnyte/shared/entities/moderation/report/permissions'
  import { imageSrc } from '@grnyte/shared/media/images'
  import { Dialog, Portal } from '@skeletonlabs/skeleton-svelte'
  import { onDestroy } from 'svelte'
  import type { Attachment } from 'svelte/attachments'
  import { MediaQuery, SvelteSet } from 'svelte/reactivity'
  import MediaDeleteControl from '../tools/MediaDeleteControl.svelte'
  import MediaToolButton from '../tools/MediaToolButton.svelte'
  import MediaToolTip from '../tools/MediaToolTip.svelte'
  import ShareSheet from '../tools/ShareSheet.svelte'
  import SourceSheet from '../tools/SourceSheet.svelte'
  import { chromeClass, createMediaChrome } from './chrome.svelte'
  import { isMediaKeyExempt } from './keys'
  import MediaStage from './MediaStage.svelte'
  import { MEDIA_TOOL } from './toolbar'

  interface Props {
    file: MediaFile
    onClose: () => void
    /** Sync the open sibling's id to the host (`?media=`), for deep-linking. */
    onNavigate: (id: string) => void
    /** Text shared alongside the page URL (e.g. the route name). */
    shareText?: string
    /** Ordered siblings the deck pages through (includes `file`). */
    siblings: MediaFile[]
  }

  const { file, onClose, onNavigate, shareText = '', siblings }: Props = $props()

  const global = getGlobalState()

  // Opened from a phone sheet: above it, one under what opens from here, and holding it open.
  const sheet = getTopSheet()
  if (sheet) setEnclosingModal(sheet)
  const stacking = sheet && `z-index: ${scrimLevel(sheet.depth) - 1}`
  $effect(() => sheet?.hold())

  // A modal desktop panel's trap keeps the focus until another takes over. Asked before the viewer renders. Phone
  // sheets are aria-modal too, but have no data-state.
  const overPanel = document.querySelector('[aria-modal="true"][data-state="open"]') != null

  // A phone sheet above the viewer answers Escape itself, but the dialog hears the key first and does not know the sheet.
  const onEscapeKeyDown = (event: KeyboardEvent) => {
    const top = getTopSheet()
    if (top && top !== sheet) event.preventDefault()
  }

  // Which sibling is centred. Owned locally so the carousel is instant; the `?media=`
  // sync (onNavigate) trails it, and an external change to `file` (back/deep-link) folds
  // back in here. The effect reads `file.id`/`siblings` only (not currentIndex) so a
  // local page never gets reverted before onNavigate catches up.
  const findSiblingIndex = (id: string) => siblings.findIndex((sibling) => sibling.id === id)
  // Closure so the initial prop reads are one-time (the effect below owns updates).
  let currentIndex = $state((() => Math.max(0, findSiblingIndex(file.id)))())
  $effect(() => {
    const i = findSiblingIndex(file.id)
    if (i >= 0) currentIndex = i
  })

  const n = $derived(siblings.length)
  const canPage = $derived(n > 1)
  const currentFile = $derived(siblings[currentIndex] ?? file)
  const prevFile = $derived(siblings[(currentIndex - 1 + n) % n])
  const nextFile = $derived(siblings[(currentIndex + 1) % n])

  // Mirrors the files RLS, including the own-ascent grant a plain READ member has
  // on their own beta media (region EDIT/DELETE alone would hide their controls).
  const canEdit = $derived(canEditFile(global.userRegions, global.user?.id, currentFile))
  const canDelete = $derived(canDeleteFile(global.userRegions, global.user?.id, currentFile))
  const ownFile = $derived(currentFile.uploader?.id != null && currentFile.uploader.id === global.user?.id)
  // Only once the uploader is known: without the relation an own file would read as somebody else's.
  const reportable = $derived(
    currentFile.uploader != null &&
      canReport(global.userRegions, global.user?.id, {
        authorFk: currentFile.uploader.id,
        regionFk: currentFile.regionFk,
      }),
  )
  const reported = myOpenReport(
    () => 'file',
    () => currentFile.id,
  )
  const reportedClaim = $derived(reportClaim(reported.data != null, reported.phase))
  // Out of the Tab order by hand: the focus trap counts a link that is only invisible as a stop.
  const reportHeld = $derived(reportedClaim == null ? { style: 'visibility: hidden', tabindex: -1 } : {})
  // Only route videos carry a source (ascent clips are your own footage, and their picker
  // never asks for one). An unset `ascentCreatedBy` is what says "not ascent media".
  const canEditSource = $derived(canEdit && currentFile.bunnyStreamFk != null && currentFile.ascentCreatedBy == null)

  // The viewer dialog's own open state, controlled so a user close stays visible until the
  // navigation unmounts it, while a delete closes it through its machine first.
  let open = $state(true)
  // Open state of the delete confirmation, controlled so keyboard paging can be paused
  // while it is up (see onKeydown) and so it tears down through its own machine.
  let confirmOpen = $state(false)

  // Deleting removes the row and its storage for good (confirmed in the dialog). Close the
  // confirm, then close the VIEWER through its own `open` (so its machine restores the
  // aria-hidden it put on the page) before the host unmounts it. The confirm is non-modal
  // (see the dialog below) precisely so it adds no second aria-hidden layer to unwind here.
  // Close rather than page: the removed file syncs out of `siblings`, which the deck's local
  // currentIndex can't safely track, and the grid behind reflects it.
  const onDelete = async () => {
    try {
      await deleteFile(currentFile.id)
    } catch (cause) {
      notifyError(cause)
      return
    }
    toaster.create({ title: m.media_deleted(), type: 'info' })
    confirmOpen = false
    open = false
    onClose()
  }

  // ----- drag state -----
  let width = $state(0)
  let height = $state(0)
  let dragX = $state(0)
  let dragY = $state(0)
  let axis = $state<'h' | 'v' | null>(null)
  let animating = $state(false)
  // Live zoom of the current media (from panzoom). Above 1 the deck yields all gestures
  // to d3 so a zoomed-in pan is never hijacked.
  let stageZoom = $state(1)
  // The current video fell back to the iframe (which swallows swipes), so surface the arrows.
  let stageFallback = $state(false)

  // Drag feedback: the media shrinks and the backdrop fades toward the page as it lifts.
  const backdropOpacity = $derived(axis === 'v' && height > 0 ? Math.max(0.25, 1 - Math.abs(dragY) / height) : 1)
  const dismissScale = $derived(axis === 'v' && height > 0 ? Math.max(0.82, 1 - (Math.abs(dragY) / height) * 0.25) : 1)
  const chromeOpacity = $derived(axis === 'v' ? backdropOpacity : 1)

  const DURATION = 250 // ms; keep in step with the transition below
  // A page/dismiss schedules its finishing step here. Cleared on unmount so a
  // close mid-animation can't fire commit -> onNavigate -> goto and re-open the
  // viewer after it was dismissed.
  let settleTimer: ReturnType<typeof setTimeout> | undefined
  const settle = (fn: () => void) => {
    clearTimeout(settleTimer)
    settleTimer = setTimeout(fn, DURATION + 20)
  }
  onDestroy(() => clearTimeout(settleTimer))

  function commit(dir: -1 | 1) {
    currentIndex = (currentIndex + dir + n) % n
    onNavigate(siblings[currentIndex].id)
  }

  function snapBack() {
    animating = true
    dragX = 0
    dragY = 0
    settle(() => {
      animating = false
      axis = null
    })
  }

  function release() {
    if (axis === 'h' && canPage && width > 0 && Math.abs(dragX) > width * 0.22) {
      const dir: -1 | 1 = dragX < 0 ? 1 : -1
      animating = true
      dragX = dir === 1 ? -width : width
      settle(() => {
        animating = false // recentre with no transition: the peeked neighbour is already
        commit(dir) //          on screen, so swapping it to centre reads as no movement.
        dragX = 0
        axis = null
      })
    } else if (axis === 'v' && height > 0 && Math.abs(dragY) > height * 0.16) {
      animating = true
      dragY = dragY < 0 ? -height : height
      settle(onClose)
    } else {
      snapBack()
    }
  }

  // Arrows / keys page with the same slide as a completed swipe.
  function page(dir: -1 | 1) {
    if (!canPage || animating) return
    if (width > 0) {
      axis = 'h'
      animating = true
      dragX = dir === 1 ? -width : width
      settle(() => {
        animating = false
        commit(dir)
        dragX = 0
        axis = null
      })
    } else {
      commit(dir)
    }
  }
  const goPrev = () => page(-1)
  const goNext = () => page(1)

  const canHover = new MediaQuery('(hover: hover)')

  // While the share or source sheet is open, j/l must not page the deck underneath it:
  // the sheet would silently retarget its controls at another file.
  let shareOpen = $state(false)
  let sourceOpen = $state(false)

  // Opening focuses the deck, not the first control: a focused control would hold the chrome up
  // on a deep link or keyboard open, and take Space away from playback.
  let deck = $state<HTMLElement>()
  // False once the deck is gone: a delete step unmounting with the viewer hands the focus back, and the library would throw.
  const initialFocusEl = () => (deck?.isConnected ? deck : false) as never

  const chrome = createMediaChrome()
  onDestroy(() => chrome.destroy())
  $effect(() => chrome.setHold('sheet', shareOpen || sourceOpen || confirmOpen))

  const onKeydown = (event: KeyboardEvent) => {
    if (chrome.sheetOpen || !canPage || isMediaKeyExempt(event)) return
    const key = event.key.toLowerCase()
    if (key === 'j') {
      event.preventDefault()
      goPrev()
    } else if (key === 'l') {
      event.preventDefault()
      goNext()
    }
  }

  // Capture-phase touch reader on the deck. Single finger at fit only; d3-zoom (deeper,
  // bubble phase) still runs but can't move a fit-scale image, so it's a harmless
  // passenger. Passive: we never preventDefault (d3 already suppresses scroll).
  const deckGestures: Attachment<HTMLElement> = (node) => {
    let startX = 0
    let startY = 0
    let active = false

    const cancel = () => {
      active = false
      if (dragX !== 0 || dragY !== 0) snapBack()
      else axis = null
    }
    const start = (event: TouchEvent) => {
      if (animating || stageZoom > 1 || event.touches.length !== 1) return
      // A touch on a control (the seek slider above all) is interaction, not a swipe:
      // reading it as one slides the stage away mid-scrub and can page/dismiss.
      if (event.target instanceof Element && event.target.closest('input, button, a') != null) return
      active = true
      axis = null
      startX = event.touches[0].clientX
      startY = event.touches[0].clientY
    }
    const move = (event: TouchEvent) => {
      if (!active) return
      if (stageZoom > 1 || event.touches.length !== 1) return cancel()
      const dx = event.touches[0].clientX - startX
      const dy = event.touches[0].clientY - startY
      if (axis === null) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return
        axis = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v'
      }
      if (axis === 'h') {
        if (canPage) dragX = Math.max(-width, Math.min(width, dx))
      } else {
        dragY = dy
      }
    }
    const end = () => {
      if (!active) return
      active = false
      if (axis === null) return // a tap: let the media's own click handler have it
      release()
    }

    const opts = { capture: true, passive: true } as const
    node.addEventListener('touchstart', start, opts)
    node.addEventListener('touchmove', move, opts)
    node.addEventListener('touchend', end, opts)
    node.addEventListener('touchcancel', cancel, opts)
    return () => {
      node.removeEventListener('touchstart', start, opts)
      node.removeEventListener('touchmove', move, opts)
      node.removeEventListener('touchend', end, opts)
      node.removeEventListener('touchcancel', cancel, opts)
    }
  }

  // The peeking neighbour during a swipe, replaced by MediaStage's own progressive load once
  // it lands. 256 is the tile the grid already cached, so paging never waits on a fetch.
  // A video with no poster yet 404s the thumbnail, and the neighbour would draw a broken-image
  // glyph, which is the damaged look readiness exists to stop.
  /** File ids whose peek failed to load, so the slide blanks instead of drawing a broken glyph.
   *  Keyed by id, not URL: two files can share a `path` and would blank each other. */
  const failedPeeks = new SvelteSet<string>()

  const previewSrc = (f: MediaFile) => {
    const view = videoView(f)
    return view == null ? imageSrc(f.path, 256) : view.kind === 'playable' ? view.poster : undefined
  }

  const arrow = 'absolute top-1/2 z-20 -translate-y-1/2'
  const slide = 'absolute inset-0 flex items-center justify-center'
</script>

<svelte:window onkeydown={onKeydown} />

{#snippet preview(f: MediaFile)}
  {@const src = previewSrc(f)}
  {#if src == null || failedPeeks.has(f.id)}
    <!-- No poster, or one that would not load. A blank slide, never a broken-image glyph. A
         playable video can still have no poster yet (status 4 precedes the derivatives), and
         unlike the tile this peek has no ladder to fall through. It does not retry: the blank
         stands until the viewer is reopened. -->
    <div class="bg-surface-900 h-full w-full"></div>
  {:else}
    <img
      {src}
      alt=""
      class="pointer-events-none max-h-full max-w-full object-contain select-none"
      onerror={() => failedPeeks.add(f.id)}
    />
  {/if}
{/snippet}

<!-- closeOnInteractOutside is off: the fullscreen viewer dismisses via the close button,
     Escape or a vertical drag, never an outside tap. Left on, a tap on the portaled Share
     sheet (a body-level sibling, so "outside" to zag) would close the whole viewer.

     trapFocus is on only over a desktop panel, whose own trap would keep the focus. A trap follows
     the desktop popovers, but reads a phone sheet's fields as outside and takes the focus from
     them (the other half is the pointer-events rule in Modal.mobile). It is read once, when the
     dialog opens, and a turned phone swaps popovers for sheets: so not on every desktop page.
     Screen readers still don't see those sheets (zag aria-hides everything outside a modal
     dialog's content, with no way to exempt a portal); that predates the source editor. -->
<Dialog
  {open}
  onOpenChange={(event) => {
    // Stays open until the navigation unmounts it: closed but mounted would be an invisible, playing video.
    if (!event.open) onClose()
  }}
  onRequestDismiss={(event) => {
    // A link closes the panel under the viewer, and the library this with it: going back then would cancel the link.
    // In a window that got narrow the panel comes back as a sheet, which would cover the viewer.
    if (window.matchMedia(DESKTOP_QUERY).matches) event.preventDefault()
  }}
  closeOnInteractOutside={false}
  trapFocus={overPanel}
  {initialFocusEl}
  {onEscapeKeyDown}
>
  <Portal>
    <Dialog.Positioner class="fixed inset-0 z-50" style={stacking}>
      <Dialog.Content class="relative h-full w-full overflow-hidden text-white">
        <div
          bind:this={deck}
          class="absolute inset-0 outline-none"
          tabindex="-1"
          bind:clientWidth={width}
          bind:clientHeight={height}
          {@attach deckGestures}
        >
          <!-- Backdrop: fades toward the page behind as the media lifts on a vertical drag. -->
          <div
            class="absolute inset-0 bg-black"
            style:opacity={backdropOpacity}
            style:transition={animating ? `opacity ${DURATION}ms` : undefined}
          ></div>

          <!-- Horizontal track: prev | current | next, moved live by a horizontal drag. -->
          <div
            class="absolute inset-0"
            style:transform="translateX({dragX}px)"
            style:transition={animating ? `transform ${DURATION}ms` : undefined}
          >
            {#if canPage}
              <div class={slide} style:transform="translateX(-100%)">{@render preview(prevFile)}</div>
            {/if}

            <div class={slide}>
              <div
                class="h-full w-full"
                style:transform="translateY({dragY}px) scale({dismissScale})"
                style:transition={animating ? `transform ${DURATION}ms` : undefined}
              >
                {#key currentFile.id}
                  <MediaStage
                    {chrome}
                    file={currentFile}
                    onZoomChange={(k) => (stageZoom = k)}
                    onFallback={(active) => (stageFallback = active)}
                  />
                {/key}
              </div>
            </div>

            {#if canPage}
              <div class={slide} style:transform="translateX(100%)">{@render preview(nextFile)}</div>
            {/if}
          </div>
        </div>

        <!-- Top toolbar, fades out with the media on a dismiss drag. -->
        <header
          class={[
            'p-safe-3 absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 bg-linear-to-b from-black/60 to-transparent pb-10!',
            chromeClass(chrome.visible),
          ]}
          style:opacity={chrome.visible ? chromeOpacity : 0}
          style:transition={axis === 'v' ? 'none' : undefined}
          {@attach chrome.surface}
        >
          <MediaToolTip key="Esc" label={m.common_close()}>
            <Dialog.CloseTrigger class={MEDIA_TOOL} aria-keyshortcuts="Escape" aria-label={m.common_close()}>
              <Icon name="close" size={20} />
            </Dialog.CloseTrigger>
          </MediaToolTip>

          <div class="flex items-center gap-2">
            {#if canEditSource}
              <SourceSheet file={currentFile} bind:open={sourceOpen} />
            {/if}

            <ShareSheet file={currentFile} {canEdit} {shareText} bind:open={shareOpen} />

            {#if reportable}
              <!-- Held in place, unsaid, until the caller's reports answer: "Report…" would claim none. -->
              <MediaToolTip label={reportedClaim === 'reported' ? m.reports_reported() : m.reports_entry()}>
                <a
                  {...reportHeld}
                  aria-label={reportedClaim === 'reported' ? m.reports_reported() : m.reports_entry()}
                  class={MEDIA_TOOL}
                  href={resolve('/(app)/report/[kind=removable]/[id]', { id: currentFile.id, kind: 'file' })}
                >
                  <Icon name="flag" fill={reportedClaim === 'reported' ? 'currentColor' : 'none'} size={20} />
                </a>
              </MediaToolTip>
            {/if}

            {#if canDelete}
              <!-- Non-modal: the viewer is already a modal blocking the page, so a second
                   modal layer here only adds an aria-hidden stack that strands on teardown. -->
              <MediaDeleteControl
                bind:open={confirmOpen}
                choice={offersRemovalChoice(global.userRegions, currentFile.regionFk, ownFile)}
                id={currentFile.id}
                modal={false}
                {onDelete}
              />
            {/if}
          </div>
        </header>

        <!-- Arrows on hover, and always over the iframe fallback (swipe can't reach it). -->
        {#if (canHover.current || stageFallback) && canPage}
          <div class={['absolute inset-0 z-20', chromeClass(chrome.visible)]} {@attach chrome.surface}>
            <MediaToolButton
              class="{arrow} left-3"
              icon="chevron-left"
              key="J"
              label={m.media_previous()}
              onclick={goPrev}
            />
            <MediaToolButton
              class="{arrow} right-3"
              icon="chevron-right"
              key="L"
              label={m.media_next()}
              onclick={goNext}
            />
          </div>
        {/if}
      </Dialog.Content>
    </Dialog.Positioner>
  </Portal>
</Dialog>
