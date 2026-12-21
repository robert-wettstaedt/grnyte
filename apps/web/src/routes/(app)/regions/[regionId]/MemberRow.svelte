<script lang="ts">
  import { resolve } from '$app/paths'
  import MenuRow from '$lib/components/controls/MenuRow.svelte'
  import Avatar from '$lib/components/display/visual/Avatar.svelte'
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import type { IconName } from '$lib/components/display/visual/Icon/icons'
  import Dialog from '$lib/components/overlay/Dialog.svelte'
  import type { RegionMemberItem } from '$lib/entities/membership/region/model/dto'
  import { assignableRoles, type AssignableRole } from '$lib/entities/membership/rolePermission/model/dto'
  import { roleLabel } from '$lib/entities/membership/rolePermission/model/mapper'
  import { m } from '$lib/paraglide/messages'
  import { createWanted } from '$lib/ui/connectivity/wanted.svelte'
  import SettingsSheetRow from './SettingsSheetRow.svelte'

  // A member as a settings row: label, current role, chevron, same as every other row on the
  // screen. The whole row opens the member's sheet (popover on desktop), which is where the
  // profile link and anything the viewer is allowed to change live.
  interface Props {
    canLeave: boolean
    /** Admin looking at somebody else: the role choices and Remove. */
    canManage: boolean
    makeOwnerHref: string | undefined
    member: RegionMemberItem
    onLeave: () => void
    onRemove: () => void
    /** Called at the click, so it can keep whose role in which region this is; what it answers saves it, maybe later.
     *  Throwing there puts the row back. */
    onRole: (role: AssignableRole) => () => Promise<unknown>
    owner: boolean
    regionName: string
    /** The signed-in user's own row. */
    self: boolean
  }

  const { canLeave, canManage, makeOwnerHref, member, onLeave, onRemove, onRole, owner, regionName, self }: Props =
    $props()

  // Read, edit, everything: the icon says which of the three a role is without reading the label.
  const roleIcons: Record<AssignableRole, IconName> = {
    region_admin: 'settings',
    region_maintainer: 'pickaxe',
    region_user: 'eye',
  }

  const role = createWanted(
    () => member.role,
    () => String(member.id),
  )

  let open = $state(false)
  let leaveOpen = $state(false)

  const close = () => (open = false)

  // "Manage" would promise something the sheet does not offer when all it holds is a profile link.
  const roleText = $derived(owner ? m.roles_owner() : roleLabel(role.value))
  const subtitle = $derived(canManage || (self && canLeave) ? m.areas_manage() : roleText)
</script>

<SettingsSheetRow bind:open class="gap-3" {subtitle} title={member.username}>
  {#snippet label()}
    <Avatar name={member.username} size={36} />

    <span class="min-w-0 grow">
      <span class="block truncate font-semibold">{member.username}</span>
      {#if member.invitedBy != null}
        <span class="text-surface-600-400 block truncate text-xs">
          {m.regions_invitedBy({ name: member.invitedBy })}
        </span>
      {/if}
    </span>

    <span class="flex flex-none items-center gap-2">
      <span class="text-surface-600-400 text-sm">{roleText}</span>
      <Icon name="chevron-right" class="text-surface-400-600" />
    </span>
  {/snippet}

  <MenuRow
    href={resolve('/(app)/users/[id]', { id: String(member.userId) })}
    icon="user"
    label={m.regions_viewProfile()}
    onclick={close}
  />

  {#if canManage}
    <h3 class="text-surface-600-400 px-1 pt-3 pb-1 text-xs font-semibold tracking-wide uppercase">
      {m.regions_role()}
    </h3>

    {#each assignableRoles as option (option)}
      <MenuRow
        icon={roleIcons[option]}
        label={roleLabel(option)}
        selected={option === role.value}
        onclick={() => {
          close()
          if (option !== role.value) void role.set(option, onRole(option))
        }}
      />
    {/each}

    <!-- Ruled off: directly under the role choices it reads as a fourth role. -->
    <div class="border-surface-200-800 mt-2 border-t pt-2">
      {#if makeOwnerHref != null}
        <MenuRow href={makeOwnerHref} icon="crown" label={m.regions_handOver()} onclick={close} />
      {/if}
      <MenuRow
        destructive
        icon="trash"
        label={m.common_remove()}
        onclick={() => {
          close()
          onRemove()
        }}
      />
    </div>
  {/if}

  {#if self && canLeave}
    <div class="border-surface-200-800 mt-2 border-t pt-2">
      <MenuRow
        destructive
        icon="log-out"
        label={m.regions_leave()}
        onclick={() => {
          close()
          leaveOpen = true
        }}
      />
    </div>
  {/if}
</SettingsSheetRow>

<!-- Leaving is irreversible without a fresh invite, so it confirms rather than offering undo.
     Guarded by the same condition as the menu row that opens it: Dialog portals its content into
     the body on mount, so an unguarded one would do that for every member of the region. -->
{#if self && canLeave}
  <Dialog
    destructive
    open={leaveOpen}
    onOpenChange={(details) => (leaveOpen = details.open)}
    title={m.regions_leave()}
    saveText={m.regions_leave()}
    onsave={onLeave}
  >
    {#snippet content()}
      {m.regions_leaveConfirm({ name: regionName })}
    {/snippet}
  </Dialog>
{/if}
