<script lang="ts">
  import MenuRow from '$lib/components/controls/MenuRow.svelte'
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import type { RegionInvitationItem } from '$lib/entities/membership/region/model/dto'
  import { invitationDelivery } from '$lib/entities/membership/region/model/mapper'
  import { m } from '$lib/paraglide/messages'
  import { now } from '$lib/ui/device/now.svelte'
  import { timeAgo } from '$lib/ui/i18n/ago.svelte'
  import SettingsSheetRow from './SettingsSheetRow.svelte'

  // A pending invitation as a settings row, built the way MemberRow builds its own so the two
  // read alike on the same screen: the whole row opens a sheet (popover on desktop) holding the
  // actions. Only admins see this list, so both actions are always available.
  interface Props {
    invitation: RegionInvitationItem
    onResend: () => void
    onRevoke: () => void
  }

  const { invitation, onResend, onRevoke }: Props = $props()

  let open = $state(false)

  const close = () => (open = false)

  // "Sent five minutes ago, give it a moment" vs "sent last week, resend it".
  const sentAt = $derived.by(() => {
    const delivery = invitationDelivery(invitation, now())
    if (invitation.lastSentAt == null || delivery === 'pending') return m.regions_invitePending()
    if (delivery === 'sending') return m.regions_inviteSending()
    // The latest attempt never reached the provider: say so, and the sheet offers Resend.
    if (delivery === 'failed') return m.regions_inviteNotDelivered()

    return m.regions_inviteSentAt({ time: timeAgo(invitation.lastSentAt.getTime()) })
  })
</script>

<SettingsSheetRow bind:open class="gap-3" subtitle={sentAt} title={invitation.email}>
  {#snippet label()}
    <span class="min-w-0 grow">
      <span class="block truncate">{invitation.email}</span>
      {#if invitation.invitedBy != null}
        <span class="text-surface-600-400 block truncate text-xs">
          {m.regions_invitedBy({ name: invitation.invitedBy })}
        </span>
      {/if}
    </span>

    <span class="flex flex-none items-center gap-2">
      <span class="text-surface-600-400 text-sm">{sentAt}</span>
      <Icon name="chevron-right" class="text-surface-400-600" />
    </span>
  {/snippet}

  <MenuRow
    icon="sync"
    label={m.regions_inviteResend()}
    onclick={() => {
      close()
      onResend()
    }}
  />

  <div class="border-surface-200-800 mt-2 border-t pt-2">
    <MenuRow
      destructive
      icon="close"
      label={m.regions_inviteRevoke()}
      onclick={() => {
        close()
        onRevoke()
      }}
    />
  </div>
</SettingsSheetRow>
