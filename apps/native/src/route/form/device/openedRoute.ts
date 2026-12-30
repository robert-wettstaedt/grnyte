import { climberKey } from '@grnyte/shared/entities/guidebook/route/climbers'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { withRefused } from '../../../forms/refused/withRefused'
import { readEditedRoute, type EditedRoute } from './editedRoute'
import { writeOf } from './values'

/** Reads a route, and its refused edit that the form opens with: the one named by `restore`, else the first. */
export function readRouteEdit(restore: string | undefined) {
  const read = withRefused(readEditedRoute, {
    lists: { firstAscensionists: climberKey, tags: String },
    name: 'routes.update',
    restore,
    valuesOf: ({ values }: EditedRoute) => values,
    writeOf,
  })
  return async (db: AbstractPowerSyncDatabase, key: string, online: boolean) => {
    const route = await read(db, key, online)
    if (route?.refused == null) return route
    const { form } = route.refused
    // The server drops a tag that neither has, and still says "saved". Not by the row: it can still show the refused one.
    const tags = form.values.tags.filter((tag) => route.regionTags.includes(tag) || form.seed.tags.includes(tag))
    return { ...route, refused: { ...route.refused, form: { ...form, values: { ...form.values, tags } } } }
  }
}
