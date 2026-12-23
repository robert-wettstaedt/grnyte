import { sortByName } from '@grnyte/shared/i18n/collator'
import { mergeMapLayers, readMapLayers, type MapLayer } from '@grnyte/shared/map/layers/stored'

export interface RegionRow {
  name: null | string
  nid: number
  /** The `settings` column: JSON text. */
  settings: null | string
}

/** The layers of every region the reader belongs to, as the web stacks and merges them. */
export function layersOf(rows: readonly RegionRow[]): MapLayer[] {
  // shortcut: English order until the language runtime lands (#1301).
  const byName = sortByName(rows, 'en', ({ nid }) => nid)
  return mergeMapLayers(byName.flatMap(({ settings }) => readMapLayers(storedSetting(settings, 'mapLayers')).layers))
}

/** One key of a region's settings. Absent is `undefined`, unreadable is `null`: tags then have no defaults. */
export function storedSetting(settings: null | string, key: string): unknown {
  try {
    return (JSON.parse(settings ?? '{}') as null | Record<string, unknown>)?.[key]
  } catch {
    return null
  }
}
