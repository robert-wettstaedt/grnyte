import { FILE_SQL } from '../files'

/** The address of the viewer. It opens on `id` and pages through `siblings`, ids in their order, or through every file in
 *  the logbook of `climber`, a user's `nid`: the ids of a long one would make an address of 100 kB. */
export type PageParams = { climber?: string; id: string; siblings?: string }

/** The read of the files it pages through, in order. */
export const pagesOf = ({ climber, id, siblings = id }: PageParams) =>
  climber == null
    ? {
        args: [JSON.stringify(siblings.split(',')), siblings],
        sql: `${FILE_SQL} where f.id in (select value from json_each(?))
          order by instr(',' || ? || ',', ',' || f.id || ',')`,
      }
    : {
        args: [Number(climber)],
        sql: `${FILE_SQL} where f.ascent_fk in (select a.nid from ascents a join routes r on r.nid = a.route_fk
          where a.created_by = ?) order by f.created_at desc, f.id`,
      }

/** Where the page on screen is among `ids`. One that went leaves its place to the next. */
export function indexOf(ids: string[], page: { id: string; index: number }): number {
  const at = ids.indexOf(page.id)
  return at >= 0 ? at : Math.max(0, Math.min(page.index, ids.length - 1))
}
