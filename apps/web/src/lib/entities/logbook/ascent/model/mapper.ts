import { blockName } from '$lib/entities/guidebook/block/model/mapper'
import { toMediaFile } from '$lib/entities/guidebook/file/model/mapper'
import { toDisplayName } from '$lib/entities/ref/displayName'
import { queries } from '$lib/sync/zero/query/queries'
import type { QueryRow } from '$lib/sync/zero/types'
import type { StatusAscent } from '@grnyte/shared/entities/logbook/ascent/summary/status'
import type { AscentDetail, RouteAscent, UserAscentDetail } from './dto'

export type AscentRow = QueryRow<typeof queries.ascent>
export type RouteAscentRow = QueryRow<typeof queries.listRouteAscents>
export type UserAscentDetailRow = QueryRow<typeof queries.listUserAscentsDetailed>
export type UserAscentRow = QueryRow<typeof queries.listUserAscents>

export function toAscentDetail(row: AscentRow): AscentDetail {
  return {
    createdBy: row.createdBy,
    dateTime: row.dateTime ?? undefined,
    files: (row.files ?? []).map((file) => ({ ...toMediaFile(file), ascentCreatedBy: row.createdBy })),
    gradeFk: row.gradeFk ?? undefined,
    humidity: row.humidity ?? undefined,
    id: row.id,
    notes: row.notes ?? '',
    // fallow-ignore-next-line code-duplication -- the same ascent columns as `toRouteAscent`, over another query's row
    pending: (row as { pending?: boolean | null }).pending === true,
    rating: row.rating ?? undefined,
    regionFk: row.regionFk,
    routeFk: row.routeFk,
    temperature: row.temperature ?? undefined,
    type: row.type,
    uuid: row.uuid ?? '',
  }
}

export function toRouteAscent(row: RouteAscentRow): RouteAscent {
  return {
    authorName: row.author?.username ?? '',
    createdAt: row.createdAt ?? undefined,
    createdBy: row.createdBy,
    dateTime: row.dateTime ?? undefined,
    // The ascent's creator owns its media; stamped onto each file so the client can
    // mirror the own-ascent-media RLS grants (edit/delete/visibility). Stamped here,
    // not via a toMediaFile param: see the note on toMediaFile. The `ascent` stamp
    // is what marks the file as beta wherever it renders (thumbnail badge, viewer caption).
    files: (row.files ?? []).map((file) => ({
      ...toMediaFile(file),
      ascent: {
        dateTime: row.dateTime ?? undefined,
        gradeFk: row.gradeFk ?? undefined,
        humidity: row.humidity ?? undefined,
        id: row.id,
        notes: row.notes ?? '',
        rating: row.rating ?? undefined,
        temperature: row.temperature ?? undefined,
        type: row.type,
      },
      ascentCreatedBy: row.createdBy,
    })),
    gradeFk: row.gradeFk ?? undefined,
    humidity: row.humidity ?? undefined,
    id: row.id,
    notes: row.notes ?? '',
    // Only the PowerSync device writes it; Zero's row type has no such column.
    pending: (row as { pending?: boolean | null }).pending === true,
    rating: row.rating ?? undefined,
    regionFk: row.regionFk,
    temperature: row.temperature ?? undefined,
    type: row.type,
    uuid: row.uuid ?? '',
  }
}

export function toUserAscent(row: UserAscentRow): StatusAscent {
  return {
    routeFk: row.routeFk,
    type: row.type,
  }
}

export function toUserAscentDetail(row: UserAscentDetailRow): UserAscentDetail {
  const block = row.route?.block
  return {
    ...toRouteAscent(row),
    areaName: block?.area == null ? undefined : toDisplayName(block.area.name),
    blockName: block == null ? undefined : blockName(block.name, block.order),
    routeFk: row.routeFk,
    routeGradeFk: row.route?.userGradeFk ?? undefined,
    routeName: toDisplayName(row.route?.name ?? ''),
  }
}
