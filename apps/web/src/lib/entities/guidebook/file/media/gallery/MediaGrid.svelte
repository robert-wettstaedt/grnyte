<script lang="ts">
  import MediaThumbnail from '$lib/entities/guidebook/file/media/gallery/MediaThumbnail.svelte'
  import MediaLightbox from '$lib/entities/guidebook/file/media/viewer/MediaLightbox.svelte'
  import type { MediaFile } from '$lib/entities/guidebook/file/model/dto'
  import MediaDropZone from '$lib/entities/guidebook/file/upload/dropzone/MediaDropZone.svelte'
  import MediaUploadTile from '$lib/entities/guidebook/file/upload/dropzone/MediaUploadTile.svelte'
  import {
    dropPending,
    pendingUploads,
    removePending,
    retryPending,
    type MediaUploadTarget,
  } from '$lib/entities/guidebook/file/upload/upload-manager.svelte'
  import { m } from '$lib/paraglide/messages'
  import { isOnline } from '$lib/ui/connectivity/online.svelte'

  interface Props {
    /** Show the Add tile at the head of the strip (permission-gated by the caller). */
    canEdit?: boolean
    /** Form-sized tiles instead of page-sized ones, so a strip embedded in a form field
     *  matches the picker on the sibling (create) form rather than dwarfing it. */
    compact?: boolean
    items: MediaFile[]
    /** Passed through to the viewer as the share text (the route name). */
    shareText?: string
    /** When set, uploads finalizing against this entity show as leading tiles until they sync,
     *  and (with `canEdit`) the Add tile leads the strip so new media lands right here. */
    target?: MediaUploadTarget
    /** Its entity is not uploaded yet: photos wait for the server's copy. */
    waiting?: boolean
  }

  const { canEdit = false, compact = false, items, shareText = '', target, waiting = false }: Props = $props()

  const tileHeight = $derived(compact ? 'h-26' : 'h-40')

  const syncedIds = $derived(new Set(items.map((file) => file.id)))

  // In-flight uploads for this entity, newest work first. A `done` upload whose real
  // `files` row has already synced into `items` is hidden here (and dropped by the
  // effect below), so its tile hands off to the real row with no duplicate and no gap.
  const pending = $derived(
    target == null
      ? []
      : pendingUploads.filter(
          (entry) =>
            entry.target.type === target.type &&
            entry.target.id === target.id &&
            !(entry.upload.status === 'done' && entry.upload.fileRow != null && syncedIds.has(entry.upload.fileRow.id)),
        ),
  )

  // Hand a finished upload off to its synced row: once the real `files` row lands in
  // `items`, drop the pending entry (which revokes its preview blob). Collect first,
  // then drop, so the splice never mutates the array mid-iteration.
  $effect(() => {
    if (target == null) return
    const settled = pendingUploads.filter(
      (entry) =>
        entry.target.type === target.type &&
        entry.target.id === target.id &&
        entry.upload.status === 'done' &&
        entry.upload.fileRow != null &&
        syncedIds.has(entry.upload.fileRow.id),
    )
    for (const entry of settled) dropPending(entry.upload)
  })
</script>

<!-- Horizontal snap-scrolling strip: every tile is the same height, its width set
     by its own aspect ratio. -->
<div class="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-2">
  {#if canEdit && target != null}
    <!-- Only route uploads credit a source, so only they get the photos-or-video split
         picker; everywhere else the plain picker takes both kinds with no extra step. -->
    <!-- An upload cannot wait in the device queue (design D10). -->
    <MediaDropZone
      accept={['image', 'video']}
      {compact}
      disabled={!isOnline() || waiting}
      videoSource={target.type === 'route'}
      {target}
    />
  {/if}
  {#each pending as { upload } (upload)}
    <MediaUploadTile
      {upload}
      class="{tileHeight} {compact ? 'w-26' : 'w-40'} flex-none snap-start"
      onRetry={() => void retryPending(upload)}
      onRemove={() => removePending(upload)}
    />
  {/each}
  {#each items as file (file.id)}
    <!-- Stays on the 256 default: the viewer's first paint reuses this exact cache entry
         (MediaStage/MediaViewer), and 1024 per tile is a lot to spend on a crag connection. -->
    <MediaThumbnail {file} badged class="{tileHeight} snap-start" />
  {/each}
</div>

{#if canEdit && target != null && (waiting || !isOnline())}
  <p class="text-surface-600-400 text-sm">{waiting ? m.queued_afterUpload() : m.media_offline()}</p>
{/if}

<MediaLightbox {items} {shareText} />
