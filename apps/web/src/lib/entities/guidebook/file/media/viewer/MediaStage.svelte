<!--
  The per-file media surface: image (thumbnail-first) or video (adaptive HLS with an
  iframe fallback), plus pinch/zoom. Mounted under a `{#key file.id}` by the viewer so
  paging to a sibling starts every bit of this state fresh. Swipe/dismiss gestures live
  in the viewer's deck (which reads `onZoomChange` to stay out of the way while zoomed).
-->
<script module lang="ts">
  let soundOnUntilReload = false
</script>

<script lang="ts">
  import { browser } from '$app/environment'
  import MenuRow from '$lib/components/controls/MenuRow.svelte'
  import Markdown from '$lib/components/display/text/Markdown/Markdown.svelte'
  import RelativeTime from '$lib/components/display/text/RelativeTime.svelte'
  import Avatar from '$lib/components/display/visual/Avatar.svelte'
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import Modal from '$lib/components/overlay/Modal/Modal.svelte'
  import { getGradeBand } from '$lib/entities/guidebook/attributes/grade/scale/color'
  import { gradeLabel } from '$lib/entities/guidebook/attributes/grade/scale/label'
  import type { MediaFile } from '$lib/entities/guidebook/file/model/dto'
  import { sourceHost } from '$lib/entities/guidebook/file/upload/upload'
  import RouteGrade from '$lib/entities/guidebook/route/attributes/RouteGrade.svelte'
  import RouteRating from '$lib/entities/guidebook/route/attributes/RouteRating.svelte'
  import { panzoom } from '$lib/entities/guidebook/topo/view/panzoom'
  import ConditionsPill from '$lib/entities/logbook/ascent/form/ConditionsPill.svelte'
  import AscentType from '$lib/entities/logbook/ascent/type/AscentType.svelte'
  import { authorHref, entityHref } from '$lib/entities/ref/href'
  import { imageSrc } from '$lib/infra/media/images/derivatives'
  import { createHlsAttachment } from '$lib/infra/media/videos/hls'
  import { videoView, watchReadiness } from '$lib/infra/media/videos/view.svelte'
  import { m } from '$lib/paraglide/messages'
  import { getLocale } from '$lib/paraglide/runtime'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { motion } from '$lib/ui/context/motion.svelte'
  import { timeAgo } from '$lib/ui/i18n/ago.svelte'
  import { formatDateTime } from '$lib/ui/i18n/relativeTime'
  import { onMount } from 'svelte'
  import type { Attachment } from 'svelte/attachments'
  import { fade, scale } from 'svelte/transition'
  import MediaToolButton from '../tools/MediaToolButton.svelte'
  import { chromeClass, type ChromeMode, type MediaChrome } from './chrome.svelte'
  import { mediaKeyAction, type MediaKeyAction } from './keys'
  import { MEDIA_FOCUS_RING } from './toolbar'

  const SPEEDS = [0.25, 0.5, 0.75, 1, 1.5, 2]
  const CHROME_MODE: Record<'iframe' | 'image' | 'panel' | 'video', ChromeMode> = {
    iframe: 'pinned',
    image: 'manual',
    panel: 'pinned',
    video: 'timed',
  }
  const SEEK_SECONDS = 5
  const SEEK_BAR_STEP = 0.1
  // HTMLMediaElement's constants, which do not exist on the server, and /f/<id> server-renders.
  const HAVE_METADATA = 1
  const HAVE_FUTURE_DATA = 3
  const ASSUMED_30FPS_STEP_SECONDS = 1 / 30

  interface Props {
    chrome: MediaChrome
    file: MediaFile
    /** Reports when the video dropped to the iframe fallback, a cross-origin frame that
     *  swallows touch, so the deck surfaces its arrow buttons (swipe can't reach it). */
    onFallback?: (active: boolean) => void
    /** Reports the live zoom factor (1 = fit) so the deck can gate its swipe gestures. */
    onZoomChange?: (scale: number) => void
  }

  const { chrome, file, onFallback, onZoomChange }: Props = $props()

  const global = getGlobalState()

  // Links target auth-gated (app) routes, so only render them for a signed-in viewer
  // (the standalone /f/<id> page injects an undefined user for anonymous visitors).
  const signedIn = $derived(global.user != null)

  const guid = $derived(file.bunnyStreamFk)
  const isVideo = $derived(guid != null)
  // Ahead of the HLS attempt: a pending video has no playlist, so trying falls through to the
  // host's own holding page and takes the caption with it.
  const view = $derived(videoView(file))
  const preparing = $derived(view?.kind === 'preparing')
  const unavailable = $derived(view?.kind === 'unavailable')
  // Primitives, not `view`: it is a fresh object every evaluation, and any probe anywhere
  // re-evaluates it, so attaching on it restarts a playing video.
  const hlsUrl = $derived(view?.kind === 'playable' ? view.hls : '')
  const iframeUrl = $derived(view?.kind === 'playable' ? view.iframe : undefined)
  const posterUrl = $derived(view?.kind === 'playable' ? view.poster : undefined)

  // The viewer probes too, because a deep link opens it with no tile ever mounted to fill the
  // shared set. Gated on visibility and connectivity, or a backgrounded tab polls the CDN forever.
  watchReadiness(() => file)

  // Route context (name/grade/rating), shown by the share page; unset in the in-app viewer.
  // Already a display name: `file.route` is populated only by the share page's loader, which
  // runs it through `toDisplayName`, so resolving it again here would be a second opinion.
  // Guarded on the relation rather than the string, the way `routeHref` below is, so this stays
  // "there is no route" and never becomes an inlined fallback for a nameless one.
  const routeName = $derived(file.route == null ? '' : file.route.name)
  const routeHref = $derived(file.route == null ? '' : entityHref('routes', file.route.id))

  // Reel-style ascent context: a tappable collapsed line (type, date, first line of
  // the note) that expands into a sheet with the whole ascent.
  let infoOpen = $state(false)
  const ascentHref = $derived(file.ascent == null ? '' : entityHref('ascents', file.ascent.id))
  const ascentNotes = $derived(file.ascent?.notes.trim() ?? '')

  // Caption timestamp: relative ("3 days ago") within a week, absolute date beyond it.
  // Tapping swaps it to the exact date + time; hover shows the same via `title`.
  const uploadedRelative = $derived(timeAgo(file.createdAt))
  // Browser-only: this is a moment, and the zone that makes it readable is the reader's, which only
  // the browser knows. /f/<id> server-renders (it is outside the (app) layout's `ssr = false`), so
  // formatting it there would stamp the host's zone into the HTML and redraw it on hydration. Both
  // ways it shows (a hover title and a tap-to-swap) need a pointer anyway, so nothing is lost.
  const uploadedExact = $derived(browser ? formatDateTime(file.createdAt, getLocale()) : '')
  const uploadedIso = $derived(new Date(file.createdAt).toISOString())
  let showExact = $state(false)

  // Aspect (w/h) feeds panzoom's letterbox clamp. Images carry their EXIF-oriented
  // size on the row, so the fit is known before a byte loads; videos report theirs
  // once stream metadata arrives. Both fall back to the loaded natural size.
  let naturalWidth = $state(0)
  let naturalHeight = $state(0)
  let videoWidth = $state(0)
  let videoHeight = $state(0)
  const aspect = $derived.by(() => {
    const w = isVideo ? videoWidth : file.width || naturalWidth
    const h = isVideo ? videoHeight : file.height || naturalHeight
    return w > 0 && h > 0 ? w / h : undefined
  })

  // Image, thumbnail-first: the grid already fetched (and cached) the 256 derivative, so it
  // paints instantly while the 1024 one streams in behind the spinner and cross-fades over it.
  // The untouched original (often several MB on a crag connection) only streams once the user
  // zooms in. Both layers must name real derivative sizes for this to work at all.
  const cleanPath = $derived(file.path.replace(/^\/+/, ''))
  let wantFull = $state(false)
  const fullSrc = $derived(wantFull ? imageSrc(cleanPath) : imageSrc(cleanPath, 1024))
  let fullLoaded = $state(false)
  let fullFailed = $state(false)
  // A failed original drops back to the 1024 derivative; a failed derivative
  // leaves the thumbnail layer standing and stops the spinner (no endless "loading").
  const onFullError = () => {
    if (wantFull) {
      wantFull = false
    } else {
      fullFailed = true
    }
  }

  // Adaptive HLS with an iframe fallback (see createHlsAttachment): a fatal, unrecoverable
  // error flips videoFailed, dropping us to Bunny's iframe embed.
  let videoFailed = $state(false)
  // Tell the deck when we're on the iframe fallback so it can offer arrow navigation.
  $effect(() => {
    onFallback?.(videoFailed)
  })
  onMount(() => onZoomChange?.(1))

  // `paused` reflects the element's own play/pause events (one-way); playback is driven
  // imperatively via togglePlay so every play() is ours to catch. Svelte's two-way
  // bind:paused would instead fire an uncaught play() (on mount, and it fights our
  // autoplay) that rejects when teardown detaches the media: the DOMException on close.
  let videoEl = $state<HTMLVideoElement>()
  let paused = $state(true)
  let muted = $state(!soundOnUntilReload)
  let currentTime = $state(0)
  let duration = $state(0)
  let playbackRate = $state(1)
  let ended = $state(false)
  let seeking = $state(false)
  let readyState = $state(0)
  let speedOpen = $state(false)

  const playLabel = $derived(paused ? m.media_play() : m.media_pause())
  const muteLabel = $derived(muted ? m.media_unmute() : m.media_mute())

  const atEnd = $derived(ended || (paused && duration > 0 && duration - currentTime <= SEEK_BAR_STEP))

  // Not at the end: browsers can drop below HAVE_FUTURE_DATA there, with nothing left to load.
  const buffering = $derived(!atEnd && (seeking || readyState < HAVE_FUTURE_DATA))

  // `paused` is also true before autoplay starts, when there is nothing to step through.
  const canStep = $derived(paused && readyState >= HAVE_METADATA)

  const kind = $derived.by(() => {
    if (preparing || unavailable) return 'panel'
    if (!isVideo) return 'image'
    return videoFailed ? 'iframe' : 'video'
  })
  $effect(() => chrome.reset(CHROME_MODE[kind]))
  $effect(() => chrome.setPlaying(!paused && !buffering))
  $effect(() => {
    if (ended) chrome.reveal()
  })
  $effect(() => {
    // A fallback unmounts the footer and these sheets without closing them.
    chrome.setHold('stageSheet', (infoOpen || speedOpen) && kind !== 'iframe')
    return () => chrome.setHold('stageSheet', false)
  })

  const togglePlay = () => {
    const video = videoEl
    if (video == null || videoFailed) return
    if (video.paused) void video.play().catch(() => {})
    else video.pause()
  }

  // Seeks itself: play() only restarts an element that has truly ended, and `atEnd` is wider than that.
  const repeat = () => {
    if (videoEl == null) return
    videoEl.currentTime = 0
    void videoEl.play().catch(() => {})
  }

  const toggleMute = () => {
    muted = !muted
    soundOnUntilReload = !muted
  }

  const seekBy = (seconds: number) => {
    if (videoEl != null) videoEl.currentTime += seconds
  }

  const changeSpeed = (direction: -1 | 1) => {
    playbackRate = SPEEDS[Math.max(0, Math.min(SPEEDS.length - 1, SPEEDS.indexOf(playbackRate) + direction))]
  }

  const speedFormat = $derived(new Intl.NumberFormat(getLocale()))
  const formatSpeed = (speed: number) => `${speedFormat.format(speed)}x`

  const keyActions: Record<MediaKeyAction, () => void> = {
    faster: () => changeSpeed(1),
    seekBack: () => seekBy(-SEEK_SECONDS),
    seekForward: () => seekBy(SEEK_SECONDS),
    slower: () => changeSpeed(-1),
    stepBack: () => seekBy(-ASSUMED_30FPS_STEP_SECONDS),
    stepForward: () => seekBy(ASSUMED_30FPS_STEP_SECONDS),
    toggleMute,
    togglePlay,
  }

  const onKeydown = (event: KeyboardEvent) => {
    if (kind !== 'video') return
    const action = mediaKeyAction(event, { canStep, sheetOpen: chrome.sheetOpen })
    if (action == null) return
    event.preventDefault()
    chrome.reveal()
    keyActions[action]()
  }

  const formatTime = (s: number) => {
    if (!Number.isFinite(s)) return '0:00'
    const mins = Math.floor(s / 60)
    const secs = Math.floor(s % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  // Listeners, so the media stays a non-interactive surface. A click reads the press before it, because
  // `click` does not report its pointer type across the browser floor. d3 eats the click ending a drag.
  const pressHandling: Attachment<HTMLElement> = (node) => {
    let pointerType = ''
    // Read at the press: a popover closes about 12 ms later, before the click that dismissed it.
    let dismissedSheet = false
    const onDown = (event: PointerEvent) => {
      pointerType = event.pointerType
      dismissedSheet = chrome.sheetOpen
    }
    const onClick = () => {
      if (dismissedSheet) return
      if (pointerType === 'mouse' && isVideo) {
        togglePlay()
        chrome.reveal()
      } else {
        chrome.tap()
      }
    }
    // Zero movement filtered: browsers can fire a move when content changes under a still pointer.
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && isVideo && (event.movementX !== 0 || event.movementY !== 0)) {
        chrome.reveal()
      }
    }
    node.addEventListener('pointerdown', onDown, { capture: true })
    node.addEventListener('click', onClick)
    node.addEventListener('pointermove', onMove)
    return () => {
      node.removeEventListener('pointerdown', onDown, { capture: true })
      node.removeEventListener('click', onClick)
      node.removeEventListener('pointermove', onMove)
    }
  }

  // Legacy rows can hold a non-URL source (the z.url() validation arrived later);
  // render the credit only when it parses instead of crashing the whole stage.
  const host = $derived(sourceHost(file.source))

  const showSpinner = $derived(kind === 'video' ? buffering : kind === 'image' && !fullLoaded && !fullFailed)
</script>

<svelte:window onkeydown={onKeydown} />

{#if kind === 'panel'}
  <!-- Our own panel, not the host's holding page, which hides the footer context below. -->
  <div class="absolute inset-0 grid place-items-center p-6" role="status">
    <div class="flex max-w-xs flex-col items-center gap-3 text-center">
      <Icon name={preparing ? 'hourglass' : 'image-off'} size={40} class="opacity-70" />
      <p class="text-lg font-semibold">{preparing ? m.media_preparing() : m.media_unavailable()}</p>
      <p class="text-sm opacity-80">{preparing ? m.media_preparingHint() : m.media_unavailableHint()}</p>
    </div>
  </div>
{:else if kind === 'iframe'}
  <iframe
    class="absolute inset-0 h-full w-full"
    src={iframeUrl}
    title={m.common_playVideo()}
    allow="autoplay; fullscreen; picture-in-picture"
    allowfullscreen
  ></iframe>
{:else}
  <div
    class={['absolute inset-0 overflow-hidden', isVideo && !chrome.visible && 'cursor-none']}
    use:panzoom={{
      aspect,
      enabled: true,
      onZoom: (k) => {
        // First zoom-in is the signal to stream the true original.
        if (k > 1) wantFull = true
        chrome.zoomed()
        onZoomChange?.(k)
      },
    }}
    {@attach pressHandling}
  >
    {#if kind === 'video'}
      <video
        bind:this={videoEl}
        {@attach createHlsAttachment(hlsUrl, () => (videoFailed = true))}
        class="h-full w-full object-contain"
        playsinline
        poster={posterUrl}
        bind:muted
        bind:currentTime
        bind:duration
        bind:videoWidth
        bind:videoHeight
        bind:playbackRate
        bind:ended
        bind:seeking
        bind:readyState
        onplay={() => (paused = false)}
        onpause={() => (paused = true)}
      ></video>
    {:else}
      <!-- Both layers ride the same panzoom child so they zoom/pan together. -->
      <div class="relative h-full w-full">
        <img
          src={imageSrc(cleanPath, 256)}
          alt=""
          class="pointer-events-none absolute inset-0 h-full w-full object-contain select-none"
        />
        <img
          src={fullSrc}
          alt=""
          class={[
            'pointer-events-none absolute inset-0 h-full w-full object-contain transition-opacity duration-300 select-none',
            !fullLoaded && 'opacity-0',
          ]}
          bind:naturalWidth
          bind:naturalHeight
          onload={() => (fullLoaded = true)}
          onerror={onFullError}
        />
      </div>
    {/if}
  </div>

  {#if showSpinner}
    <div
      class={['pointer-events-none absolute inset-0 grid place-items-center', kind === 'video' && 'skeleton-hold']}
      role="status"
      aria-label={m.media_loading()}
    >
      <div class="size-10 animate-spin rounded-full border-[3px] border-white/30 border-t-white"></div>
    </div>
  {/if}

  {#if kind === 'video' && atEnd && chrome.visible}
    <div class="pointer-events-none absolute inset-0 z-10 grid place-items-center">
      <button
        type="button"
        class="btn preset-glass-neutral btn-lg pointer-events-auto gap-2 {MEDIA_FOCUS_RING}"
        transition:scale={{ duration: motion(), start: 0.9 }}
        onclick={repeat}
      >
        <Icon name="rotate-ccw" size={20} />
        {m.media_repeat()}
      </button>
    </div>
  {/if}
{/if}

<!-- Bottom caption + (for videos) transport, over the media. The caption is the
     Reels-style attribution slot: uploader + upload date now (source folded in for
     videos); ascent notes will extend it here later, collapsed then into a sheet.
     Hidden only over the raw iframe fallback, which renders its own chrome. -->
{#if kind !== 'iframe'}
  <footer
    class={[
      'p-safe-3 absolute inset-x-0 bottom-0 z-10 flex flex-col gap-3 bg-linear-to-t from-black/70 to-transparent pt-3!',
      chromeClass(chrome.visible),
    ]}
    {@attach chrome.surface}
  >
    <div class="flex flex-col gap-1.5">
      {#if file.uploader}
        {@const profile = signedIn ? authorHref(file.uploader) : undefined}
        <div class="flex items-center gap-2">
          <svelte:element
            this={profile == null ? 'div' : 'a'}
            href={profile}
            class={['flex items-center gap-2', profile != null && 'hover:opacity-80']}
          >
            <Avatar author={file.uploader} size={28} solid />
            <span class="text-sm font-semibold">{file.uploader.name}</span>
          </svelte:element>
          <span class="opacity-50">·</span>
          <button
            type="button"
            class="text-xs opacity-80"
            title={uploadedExact === '' ? undefined : uploadedExact}
            onclick={() => (showExact = !showExact)}
          >
            <time datetime={uploadedIso}>{showExact ? uploadedExact : uploadedRelative}</time>
          </button>
        </div>
      {/if}

      {#if file.route != null}
        <svelte:element
          this={signedIn ? 'a' : 'div'}
          href={signedIn ? routeHref : undefined}
          class={['flex flex-wrap items-center gap-2 self-start', signedIn && 'hover:opacity-80']}
        >
          <span class="text-sm font-semibold">{routeName}</span>
          <RouteGrade
            band={getGradeBand(file.route.gradeFk)}
            grade={gradeLabel(global.grades, global.gradingScale, file.route.gradeFk)}
          />
          <RouteRating rating={file.route.rating} />
        </svelte:element>
      {/if}

      <!-- Beta context: this file hangs on an ascent, not on the route itself. The
           collapsed line is the trigger; the sheet holds the whole ascent. -->
      {#if file.ascent != null}
        {@const ascent = file.ascent}
        <Modal
          backdrop
          bind:open={infoOpen}
          panel={false}
          contentClass="w-96"
          title={m.common_details()}
          subtitle={file.uploader?.name}
        >
          {#snippet trigger(props)}
            <button
              {...props}
              type="button"
              class={[props.class, 'flex max-w-full flex-col items-start gap-1 self-start text-left']}
              onclick={() => (infoOpen = !infoOpen)}
            >
              <span class="flex items-center gap-2">
                <AscentType status={ascent.type} />
                {#if ascent.dateTime != null}
                  <RelativeTime class="text-xs opacity-80" day at={ascent.dateTime} />
                {/if}
                <Icon name="chevron-down" size={14} class="rotate-180 opacity-60" />
              </span>
              {#if ascentNotes !== ''}
                <span class="max-w-full text-sm opacity-90">
                  <Markdown className="short" disableLinks encloseReferences="strong" markdown={ascentNotes} />
                </span>
              {/if}
            </button>
          {/snippet}

          <div class="flex flex-col gap-3">
            <div class="flex items-center gap-2">
              <!-- No gap between type and grade: adjacent .route-tags seam into one pill. -->
              <span class="flex">
                <AscentType status={ascent.type} />
                <RouteGrade
                  band={getGradeBand(ascent.gradeFk)}
                  grade={gradeLabel(global.grades, global.gradingScale, ascent.gradeFk)}
                />
              </span>
              <RouteRating rating={ascent.rating} />
              {#if ascent.dateTime != null}
                <span class="flex-1"></span>
                <RelativeTime class="text-surface-600-400 text-xs font-semibold" day at={ascent.dateTime} />
              {/if}
            </div>

            <ConditionsPill
              class="self-start"
              humidity={file.ascent?.humidity}
              temperature={file.ascent?.temperature}
            />

            {#if ascentNotes !== ''}
              <div class="text-sm">
                <!-- Reference/link anchors target auth-gated app routes; strip them for an
                     anonymous viewer (the /f share page) so they don't bounce to /auth. -->
                <Markdown markdown={ascentNotes} disableLinks={!signedIn} />
              </div>
            {/if}

            {#if signedIn}
              <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- ascentHref is pre-resolved above. -->
              <a class="btn preset-outlined-surface-200-800 w-full" href={ascentHref}>
                {m.ascents_viewAscent()}
                <Icon name="chevron-right" size={15} />
              </a>
            {/if}
          </div>
        </Modal>
      {/if}

      {#if host != null}
        <!-- eslint-disable svelte/no-navigation-without-resolve -- external origin URL, not an app route -->
        <a href={file.source} target="_blank" rel="noopener noreferrer" class="self-start text-sm underline opacity-80">
          {m.media_source()}: {host}
        </a>
        <!-- eslint-enable svelte/no-navigation-without-resolve -->
      {/if}
    </div>

    {#if kind === 'video'}
      <div class="flex items-center gap-3">
        <span class="shrink-0 text-xs tabular-nums opacity-80">{formatTime(currentTime)}</span>
        <input
          type="range"
          class="min-w-0 flex-1"
          min="0"
          max={duration || 0}
          step={SEEK_BAR_STEP}
          aria-label={m.media_seek()}
          bind:value={currentTime}
          onpointerup={(event) => event.currentTarget.blur()}
        />
        <span class="shrink-0 text-xs tabular-nums opacity-80">{formatTime(duration)}</span>
      </div>

      <div class="flex items-center gap-2">
        <MediaToolButton
          fill="currentColor"
          icon={paused ? 'play' : 'pause'}
          key="K"
          label={playLabel}
          onclick={togglePlay}
          shortcuts="Space k"
        />

        {#if canStep}
          <span class="flex gap-2" transition:fade={{ duration: motion() }}>
            <MediaToolButton
              icon="step-back"
              key=","
              label={m.media_stepBack()}
              onclick={() => seekBy(-ASSUMED_30FPS_STEP_SECONDS)}
            />
            <MediaToolButton
              icon="step-forward"
              key="."
              label={m.media_stepForward()}
              onclick={() => seekBy(ASSUMED_30FPS_STEP_SECONDS)}
            />
          </span>
        {/if}

        <span class="flex-1"></span>

        <MediaToolButton icon={muted ? 'volume-off' : 'volume-1'} key="M" label={muteLabel} onclick={toggleMute} />

        <Modal bind:open={speedOpen} panel={false} contentClass="w-64" snapPoints={[0.65]} title={m.media_speed()}>
          {#snippet trigger(props)}
            <MediaToolButton
              attributes={props}
              key="< >"
              label={`${m.media_speed()}: ${formatSpeed(playbackRate)}`}
              onclick={() => (speedOpen = !speedOpen)}
            >
              <span class="text-sm font-semibold tabular-nums">{formatSpeed(playbackRate)}</span>
            </MediaToolButton>
          {/snippet}

          <div class="pb-2">
            {#each SPEEDS as speed (speed)}
              <MenuRow
                icon="gauge"
                label={formatSpeed(speed)}
                selected={speed === playbackRate}
                onclick={() => {
                  playbackRate = speed
                  speedOpen = false
                }}
              />
            {/each}
          </div>
        </Modal>
      </div>
    {/if}
  </footer>
{/if}
