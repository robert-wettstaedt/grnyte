<script lang="ts">
  import { page } from '$app/state'
  import { returnFocus } from '$lib/components/overlay/returnFocus'
  import MediaViewer from '$lib/entities/guidebook/file/media/viewer/MediaViewer.svelte'
  import type { MediaFile } from '$lib/entities/guidebook/file/model/dto'
  import { closeMedia, pageMedia } from '$lib/ui/navigation/navigation.svelte'

  // Hosts the one fullscreen viewer for a set of media: `?media=<file id>` opens it
  // (deep-linkable, back closes it), paging swaps the param. Rendered by MediaGrid,
  // or directly by pages whose thumbnails live outside a grid (e.g. ascent rows).
  // Mount at most one per page, or the same param opens several viewers at once.
  interface Props {
    items: MediaFile[]
    /** Passed through to the viewer as the share text (the route name). */
    shareText?: string
  }

  const { items, shareText = '' }: Props = $props()

  const openId = $derived(page.url.searchParams.get('media'))
  const openFile = $derived(items.find((file) => file.id === openId))

  const showing = $derived(openFile != null)

  // Not the viewer's to do: deleting its file unmounts it before `?media` goes, and that navigation drops focus again.
  let giveBack: (() => void) | undefined
  $effect(() => {
    if (showing) {
      giveBack = returnFocus(document.activeElement, null)
      return
    }
    void openId
    giveBack?.()
  })
</script>

{#if openFile != null}
  <MediaViewer file={openFile} siblings={items} {shareText} onNavigate={pageMedia} onClose={closeMedia} />
{/if}
