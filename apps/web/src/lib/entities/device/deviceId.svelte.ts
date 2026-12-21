import { page } from '$app/state'
import { collections } from '$lib/sync/powersync/live/collections'
import { psResource } from '$lib/sync/powersync/live/resource.svelte'
import { redirectTo } from '$lib/ui/navigation/navigation.svelte'
import type { RowTable } from '@grnyte/shared/queue/keys'
import { eq } from '@tanstack/db'

/** What a page's `[id]` names: a serial, the device id (uuid) of a row made offline, or its negative device `nid`. */
export type RowParam = { nid: number } | { uuid: string }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Anything else reads as 0, which no row has: the page shows not found. */
export function parseRowParam(param: string | undefined): RowParam {
  return param != null && UUID.test(param) ? { uuid: param.toLowerCase() } : { nid: Number(param) || 0 }
}

/**
 * The device `nid` of the row a page's `[id]` names, for the page's reads. A device id forwards, replacing the entry:
 * a negative `nid` to the uuid (the checkpoint swaps that `nid` away), a uuid to the serial once the row uploaded.
 * A layout over the page passes `forward` false: the page forwards.
 */
export function rowNid(
  table: (() => RowTable) | RowTable,
  param: () => string | undefined,
  forward = true,
): () => number {
  const tableOf = typeof table === 'string' ? () => table : table
  const parsed = $derived(parseRowParam(param()))
  const device = $derived('uuid' in parsed || parsed.nid < 0)
  const row = psResource(
    (q) =>
      q
        .from({ t: collections()[tableOf()] })
        .where(({ t }) => ('uuid' in parsed ? eq(t.id, parsed.uuid) : eq(t.nid, parsed.nid)))
        .select(({ t }) => ({ id: t.id, nid: t.nid })),
    [() => parsed, tableOf],
    ([found]) => found,
    'guidebook',
    { enabled: () => device },
  )

  $effect(() => {
    const found = row.data
    const from = param()
    if (!forward || !device || found?.nid == null || from == null) return
    if (found.nid > 0) void redirectTo(swapSegment(page.url, from, found.nid))
    else if ('nid' in parsed) void redirectTo(swapSegment(page.url, from, found.id))
  })

  // NaN while the lookup runs, which reads nothing yet (`psResource`); 0, which no row has, once it found none.
  return () => ('nid' in parsed ? parsed.nid : (row.data?.nid ?? (row.phase.kind === 'answered' ? 0 : Number.NaN)))
}

export function swapSegment(url: URL, from: string, to: number | string): string {
  return url.pathname.replace(`/${from}`, `/${to}`) + url.search
}

/** How a write names a row: its serial, or its device id while it has none (made offline, not uploaded). */
export const rowRef = (row: { id: number; uuid: string }): string => (row.id < 0 ? row.uuid : String(row.id))

/** The same for a mutator arg, which takes the serial as a number: `rowRef`'s string is for form fields. */
export const rowArg = (row: { id: number; uuid: string }): number | string => (row.id < 0 ? row.uuid : row.id)

/** Whether the server holds the row: a device-made row has a negative serial until its copy syncs back. */
export const uploaded = (row: { id: number }): boolean => row.id > 0
