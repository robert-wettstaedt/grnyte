<script module lang="ts">
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import { RECONNECT_HOLD_MS, type ConnectionName } from '$lib/sync/resource/connection'
  import { isOnline } from '$lib/ui/connectivity/online.svelte'
  import { motion } from '$lib/ui/context/motion.svelte'
  import { isInstalled } from '$lib/ui/device/device.svelte'
  import { installPromoMode, promptInstall } from '$lib/ui/pwa/install.svelte'
  import { isUpdateReady } from '$lib/ui/pwa/worker/updateReady.svelte'
  import { slide } from 'svelte/transition'
  import { resolveStatus, type Queued, type ResumeState } from './statusBar'
</script>

<script lang="ts">
  import { m } from '$lib/paraglide/messages'
  import { connection as engineConnection, resume as engineResume, queuedCount } from '$lib/ui/connectivity/engine'
  // These props exist only so the story can show states that are hard to trigger live
  // (a stalled catch-up, a deploy mid-session). Unset, the bar reads the
  // real device, the real sync connection and the real service worker.
  interface Props {
    connectionState?: { name: ConnectionName }
    /** Overrides the hold below. A story pinning a state has already waited for it, and
     *  10s of blank canvas reads as a broken story rather than as a deliberate delay. */
    holdMs?: number
    online?: boolean
    /** The person's queued changes and whether this is an installed app. */
    queued?: Queued
    /** The sync's catch-up after a return to the foreground; it has its own show delay, not the hold below. */
    resume?: ResumeState
    updateReady?: boolean
  }

  const props: Props = $props()

  let settled = $state<ConnectionName>('connected')

  // The shared signal rather than a local `navigator.onLine` pair: that flag reads true on a fresh
  // document load with the network already dead, so the bar would say "reconnecting" to somebody
  // with no signal at all while the screen behind it said "not downloaded". `isOnline()` folds the
  // sync connection in alongside the browser flag and the reachability probe; `settled` reads the sync alone.
  const online = $derived(props.online ?? isOnline())
  const raw = $derived(props.connectionState?.name ?? engineConnection())

  // Hold a non-connected state for its threshold before showing anything: every
  // change restarts the timer, so flapping never reaches the bar.
  $effect(() => {
    if (raw === 'connected') {
      settled = raw
      return
    }

    const hold = props.holdMs ?? RECONNECT_HOLD_MS
    const timer = setTimeout(() => (settled = raw), hold)
    return () => clearTimeout(timer)
  })

  const updateReady = $derived(props.updateReady ?? isUpdateReady())

  const resume = $derived(props.resume ?? engineResume())

  const queued = $derived(
    props.queued ?? {
      canPrompt: installPromoMode({ permanent: true }) === 'prompt',
      count: queuedCount(),
      installed: isInstalled(),
    },
  )

  const status = $derived(resolveStatus(online, settled, updateReady, resume, queued))

  // Collapses whenever the bar says something else, so a new state never arrives expanded.
  const detailText = $derived(status?.detail?.())
  let open = $derived.by(() => {
    void detailText
    return false
  })
  // Nothing reads `open` while the bar is hidden, so the derived above cannot see a hide in between.
  $effect.pre(() => {
    if (status == null) open = false
  })
</script>

{#if status != null}
  <div class="text-sm {status.tone}" role={status.role}>
    <div class={['flex items-center', !status.detail && 'gap-2 px-4 py-2']}>
      {#if status.detail}
        <!-- The toggle is the whole bar, so its ring sits inset and a tap flashes nothing. -->
        <button
          class="flex min-w-0 flex-1 cursor-pointer items-center gap-2 self-stretch px-4 py-2 text-left [-webkit-tap-highlight-color:transparent] focus-visible:shadow-[inset_0_0_0_2px_var(--focus-ring)]"
          aria-expanded={open}
          onclick={() => (open = !open)}
          type="button"
        >
          <Icon name={status.icon} size={16} />
          <span class="min-w-0 flex-1 text-pretty">{status.message()}</span>
          <span class={['inline-flex transition-transform', open && 'rotate-180']}>
            <Icon name="chevron-down" size={16} />
          </span>
        </button>
      {:else}
        <Icon name={status.icon} size={16} />
        <span class="min-w-0 flex-1 text-pretty">{status.message()}</span>
      {/if}

      {#if status.action === 'reload'}
        <button class="btn btn-sm preset-tonal" onclick={() => location.reload()}>{m.status_reload()}</button>
      {/if}
    </div>

    {#if status.detail && open}
      <div class="px-4 pb-2 pl-10" transition:slide={{ duration: motion(150) }}>
        <p class="text-pretty">{status.detail()}</p>
        {#if status.action === 'install'}
          <button class="btn btn-sm preset-tonal mt-2" onclick={() => void promptInstall()}>{m.install_cta()}</button>
        {/if}
      </div>
    {/if}
  </div>
{/if}
