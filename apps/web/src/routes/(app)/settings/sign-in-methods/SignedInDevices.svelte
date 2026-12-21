<script lang="ts">
  import { signedInDevices, signOutDevice, signOutOthers } from '$lib/auth/session/session.remote'
  import SettingSection from '$lib/components/controls/SettingSection.svelte'
  import QueryState from '$lib/components/feedback/QueryState/QueryState.svelte'
  import { remoteResource } from '$lib/components/feedback/QueryState/remoteResource'
  import LoadingIndicator from '$lib/components/feedback/states/LoadingIndicator.svelte'
  import { m } from '$lib/paraglide/messages'
  import { motion } from '$lib/ui/context/motion.svelte'
  import { notifyError, toaster } from '$lib/ui/context/toast/toast'
  import { now } from '$lib/ui/device/now.svelte'
  import { momentDate, timeAgo } from '$lib/ui/i18n/ago.svelte'
  import { isDatedMoment } from '@grnyte/shared/i18n/relativeTime'
  import { slide } from 'svelte/transition'
  import MethodRow, { rowAction } from './MethodRow.svelte'
  import MethodRowSkeleton from './MethodRowSkeleton.svelte'

  // Last on the screen: its row count is unknown until it loads, so it never pushes content down.
  const query = signedInDevices()
  const devices = remoteResource(query)

  let pending = $state<null | string>(null)

  const active = (at: Date) => {
    // `new Date` is load-bearing: the raw SQL row is typed `Date` but arrives as a string.
    const time = new Date(at).getTime()
    return isDatedMoment(time, now())
      ? m.settings_deviceActiveOn({ date: momentDate(time) })
      : m.settings_deviceActive({ time: timeAgo(time) })
  }

  async function run(key: string, action: () => Promise<unknown>) {
    pending = key
    try {
      await action()
      await query.refresh()
      return true
    } catch (cause) {
      notifyError(cause)
      return false
    } finally {
      pending = null
    }
  }

  async function others() {
    if (await run('others', () => signOutOthers()))
      toaster.create({ title: m.settings_signInMethodsOthersSignedOut(), type: 'success' })
  }
</script>

<div class="border-surface-200-800 rounded-xl border">
  <MethodRow icon="log-out" status={m.settings_otherDevicesHint()} title={m.settings_otherDevices()}>
    {#snippet action()}
      <button type="button" class={[rowAction, 'flex items-center gap-2']} disabled={pending != null} onclick={others}>
        <LoadingIndicator class={pending === 'others' ? '' : 'hidden'} size="16px" />
        {m.settings_deviceSignOut()}
      </button>
    {/snippet}
  </MethodRow>
</div>

<SettingSection title={m.settings_devices()}>
  <div class="divide-surface-200-800 border-surface-200-800 divide-y rounded-xl border">
    <QueryState resource={devices}>
      {#snippet loading()}
        <div class="skeleton-hold" aria-busy="true"><MethodRowSkeleton /></div>
      {/snippet}
      {#snippet ready(rows)}
        {#each rows as device, index (device.id)}
          <div
            class={[index > 0 && 'border-surface-200-800 border-t']}
            out:slide={{ duration: motion(150) }}
            data-device
          >
            <MethodRow
              icon="monitor-smartphone"
              on={device.current}
              status={device.current ? m.settings_deviceThis() : active(device.activeAt)}
              title={m.settings_deviceSignedIn({
                date: momentDate(new Date(device.signedInAt).getTime()),
              })}
            >
              {#snippet action()}
                {#if !device.current}
                  <button
                    type="button"
                    class={[rowAction, 'flex items-center gap-2']}
                    disabled={pending != null}
                    onclick={() => run(device.id, () => signOutDevice({ id: device.id }))}
                  >
                    <LoadingIndicator class={pending === device.id ? '' : 'hidden'} size="16px" />
                    {m.settings_deviceSignOut()}
                  </button>
                {/if}
              {/snippet}
            </MethodRow>
          </div>
        {/each}
      {/snippet}
    </QueryState>
  </div>
</SettingSection>
