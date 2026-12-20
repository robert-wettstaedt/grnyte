<script lang="ts">
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import SettingSection from '$lib/components/controls/SettingSection.svelte'
  import ErrorState from '$lib/components/feedback/states/ErrorState.svelte'
  import { resolveIssueMessage } from '$lib/components/forms/validation/issue'
  import PageHeader from '$lib/components/shell/page/PageHeader.svelte'
  import { regionAdminScreen } from '$lib/entities/membership/region/admin/adminScreen.svelte'
  import { MAX_TAGS, regionTags, tagNameSchema } from '$lib/entities/membership/region/settings/tagVocabulary'
  import { regionTagUsage } from '$lib/entities/membership/region/write/regions.remote'
  import { addRegionTag, removeRegionTag, renameRegionTag } from '$lib/entities/membership/region/write/writes'
  import { entityHref } from '$lib/entities/ref/href'
  import { m } from '$lib/paraglide/messages'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { notifyError, toaster } from '$lib/ui/context/toast/toast'
  import { back } from '$lib/ui/navigation/navigation.svelte'
  import RegionAdminRequired from '../RegionAdminRequired.svelte'
  import RegionScreen from '../RegionScreen.svelte'
  import TagRow from './TagRow.svelte'

  const global = getGlobalState()
  const screen = regionAdminScreen()

  // Derived, not a snapshot: the vocabulary is whatever the synced membership says right now. A
  // snapshot taken once at init and submitted back as a whole list would delete a tag another
  // admin added while the page sat open, junction rows and all, on a save that touched nothing.
  const tags = $derived(regionTags(global.userRegions, screen.regionId))

  // One grouped count for the whole screen. Every mutation invalidates it, and until it lands each
  // row's remove control stays disabled rather than offering to destroy an unknown quantity.
  const usage = $derived(regionTagUsage({ regionFk: screen.regionId }))
  const refreshUsage = () => regionTagUsage({ regionFk: screen.regionId }).refresh()

  /** `undefined` until the counts arrive. An absent key afterwards is a real zero. */
  const routeCount = (tag: string) => (usage.current == null ? undefined : (usage.current[tag] ?? 0))

  let adding = $state(false)
  let draft = $state('')

  const trimmed = $derived(draft.trim())
  const parsed = $derived(tagNameSchema.safeParse(draft))
  const full = $derived(tags.length >= MAX_TAGS)

  const addIssue = $derived.by(() => {
    if (trimmed === '') return undefined
    if (tags.includes(trimmed)) return m.regions_tagDuplicate()
    if (full) return m.regions_tagsTooMany({ count: MAX_TAGS })
    return parsed.success ? undefined : resolveIssueMessage(parsed.error.issues[0].message)
  })

  const canAdd = $derived(parsed.success && !tags.includes(trimmed) && !full)

  const goBack = () => back(entityHref('regions', screen.regionId))

  const onAdd = async () => {
    if (!canAdd || adding) return

    const name = trimmed
    adding = true

    try {
      await addRegionTag(screen.regionId, name)
      // Cleared but never blurred: adding several tags in a row is one field and one Return each.
      // Only if the field still holds what was sent, so a fast typist does not lose the next word.
      if (draft.trim() === name) draft = ''
      toaster.create({ title: m.regions_tagAdded({ name }), type: 'success' })
    } catch (cause) {
      notifyError(cause)
    } finally {
      adding = false
    }
  }

  const onRename = async (from: string, to: string) => {
    try {
      await renameRegionTag(screen.regionId, from, to)
      await refreshUsage()
      toaster.create({ title: m.regions_tagRenamed({ from, to }), type: 'success' })
    } catch (cause) {
      notifyError(cause)
    }
  }

  // No undo, unlike removing a member: putting the junction rows back would collide on
  // `routes_to_tags`' primary key after any later rename onto the freed name. The count in the
  // confirm is the safeguard instead, which is the better place for it anyway.
  const onRemove = async (name: string) => {
    try {
      await removeRegionTag(screen.regionId, name)
      await refreshUsage()
      toaster.create({ title: m.regions_tagRemoved({ name }), type: 'info' })
    } catch (cause) {
      notifyError(cause)
    }
  }
</script>

<svelte:head>
  <title>{m.regions_tags()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

{#if !screen.isAdmin}
  <RegionScreen backTo={entityHref('regions', screen.regionId)} title={m.regions_tags()}>
    <RegionAdminRequired regionId={screen.regionId} />
  </RegionScreen>
{:else if screen.membership?.synced !== true}
  <!-- No editor until the region row is here. `isAdmin` reads the role off the membership, which
       arrives first, so this screen opened early and listed the DEFAULT vocabulary as the region's
       own, with live rename and remove controls. -->
  <RegionScreen backTo={entityHref('regions', screen.regionId)} title={m.regions_tags()} />
{:else if !screen.membership.tagsComplete}
  <!-- Refused before rendering, the way the map-layers screen is. `editableTags` already refuses
       the write, but listing the seven defaults as though they were this region's own, with
       working-looking rename and remove controls, invites an admin to act on tags that are not
       theirs and then answers the press with a 409. -->
  <RegionScreen backTo={entityHref('regions', screen.regionId)} title={m.regions_tags()}>
    <ErrorState type="generic" title={m.regions_tagsUnreadableTitle()} description={m.regions_tagsUnreadableBody()} />
  </RegionScreen>
{:else}
  <PageHeader onback={goBack} title={m.regions_tags()} />

  <div class="container mx-auto max-w-2xl px-4 py-8 pb-24 md:pb-8">
    <SettingSection title={m.regions_tags()}>
      {#snippet aside()}
        <span class="text-surface-600-400 text-xs">{m.regions_tagsCount({ count: tags.length, max: MAX_TAGS })}</span>
      {/snippet}

      <p class="text-surface-600-400 text-sm">{m.regions_tagsHint()}</p>

      <!-- Above the list rather than below it: at the 30-tag cap a trailing field sits a screen and
           a half down and under the keyboard. Same joined input-group as the invite field on the
           parent screen, so the button reads as the field's action, not a page-level CTA.

           The field is disabled only when the list is full, never while an add is in flight:
           disabling it blurs it, and keeping the caret is the whole reason it is permanent. -->
      <form
        onsubmit={(event) => {
          event.preventDefault()
          void onAdd()
        }}
      >
        <div class="input-group min-h-11 grid-cols-[1fr_auto]">
          <input
            aria-label={m.regions_tagAdd()}
            autocapitalize="none"
            autocomplete="off"
            bind:value={draft}
            class="ig-input"
            disabled={full}
            maxlength={30}
            placeholder={m.regions_tagName()}
          />
          <button type="submit" class="ig-btn preset-filled-primary-500" disabled={!canAdd || adding}>
            {m.common_add()}
          </button>
        </div>
      </form>

      {#if addIssue != null}
        <p class="text-error-600-400 text-sm" role="alert">{addIssue}</p>
      {/if}

      {#if tags.length === 0}
        <p class="text-surface-600-400 text-sm">{m.regions_tagsEmpty()}</p>
      {:else}
        <div class="divide-surface-200-800 border-surface-200-800 divide-y rounded-xl border">
          {#each tags as tag (tag)}
            <TagRow
              onRemove={() => onRemove(tag)}
              onRename={(to) => onRename(tag, to)}
              siblings={tags}
              {tag}
              usage={routeCount(tag)}
            />
          {/each}
        </div>
      {/if}
    </SettingSection>
  </div>
{/if}
