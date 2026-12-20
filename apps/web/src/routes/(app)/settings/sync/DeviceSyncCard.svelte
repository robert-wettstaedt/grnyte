<script lang="ts">
  import RelativeTime from '$lib/components/display/text/RelativeTime.svelte'
  import { m } from '$lib/paraglide/messages'
  import type { DeviceSync } from '$lib/ui/connectivity/engine'
  import { motion } from '$lib/ui/context/motion.svelte'
  import { slide } from 'svelte/transition'

  const { device }: { device: DeviceSync } = $props()
</script>

<div class="divide-surface-200-800 border-surface-200-800 divide-y overflow-hidden rounded-xl border">
  <div class="flex items-center justify-between gap-3 p-4">
    <span class="text-sm font-semibold">{m.settings_syncDevice()}</span>
    <span class="badge {device.connected ? 'preset-tonal-success' : 'preset-tonal-error'}">
      {device.connected ? m.settings_syncDeviceConnected() : m.settings_syncDeviceNotConnected()}
    </span>
  </div>
  <dl class="divide-surface-200-800 divide-y">
    <div class="flex items-center justify-between gap-3 p-4">
      <dt class="text-surface-600-400 text-sm">{m.settings_syncDeviceLastSynced()}</dt>
      <dd class="text-sm tabular-nums">
        {#if device.lastSyncedAt == null}{m.settings_syncNever()}{:else}<RelativeTime
            at={device.lastSyncedAt.getTime()}
          />{/if}
      </dd>
    </div>
    {#if device.error != null}
      <div class="space-y-1 p-4" transition:slide={{ duration: motion() }}>
        <dt class="text-surface-600-400 text-sm">{m.settings_syncDeviceError()}</dt>
        <dd class="text-error-600-400 text-sm break-words">
          {device.error}
          <span class="sr-only">{` (${m.settings_syncFailed()})`}</span>
        </dd>
      </div>
    {/if}
  </dl>
</div>
