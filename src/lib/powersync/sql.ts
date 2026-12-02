import { cardSql, EVENT_CARD, NOTIFICATION_ROW, ROUTE_FIRST_ASCENTS, ROUTE_TAGS, ROUTE_TOPO_ROUTES } from './cardTree'
import { COMMENT } from './commentRows'

// Raw statements over the local database, each held to an index by `explain.server.test.ts`.

// The explore map's block rows, with the area and parent `toBlockDetail` reads. Never a LEFT JOIN through PowerSync's
// views: SQLite cannot use the index through them and scans (6 s here); correlated subqueries search the index.
export const MAP_SQL = `select b.*,
    (select json_object('id', a.nid, 'name', a.name, 'type', a.type,
        'parent', json((select json_object('id', p.nid, 'name', p.name, 'type', p.type) from areas p where p.nid = a.parent_fk)))
      from areas a where a.nid = b.area_fk) as area,
    (select json_object('estimated', g.estimated, 'nid', g.nid, 'lat', g.lat, 'long', g.long)
      from geolocations g where g.nid = b.geolocation_fk) as geolocation
  from blocks b`

// One row when the reader's regions hold any area: the empty-region check.
export const ANY_AREA_SQL = 'select 1 as found from areas limit 1'

// Every area with two levels of parents and its parking: the map's and the pickers' area rows.
export const AREA_MAP_SQL = `select a.*,
    (select json_object('id', p.nid, 'name', p.name, 'type', p.type,
        'parent', json((select json_object('id', pp.nid, 'name', pp.name, 'type', pp.type) from areas pp where pp.nid = p.parent_fk)))
      from areas p where p.nid = a.parent_fk) as parent,
    (select json_group_array(json_object('area_fk', g.area_fk, 'block_fk', g.block_fk, 'estimated', g.estimated,
        'lat', g.lat, 'long', g.long, 'nid', g.nid, 'region_fk', g.region_fk) order by g.nid)
      from geolocations g where g.area_fk = a.nid) as parking
  from areas a`

// `routes/queries.ts` applyRouteFilters, one parameter each and null for off. Lists bind as JSON arrays.
const ROUTE_FILTERS = `where (?1 is null or r.region_fk = ?1)
  and (?2 is null or instr(r.area_ids, ?2) > 0)
  and (?3 is null or r.user_grade_fk >= ?3)
  and (?4 is null or r.user_grade_fk <= ?4)
  and (?5 is null or r.user_rating >= ?5)
  and (?6 is null or exists (select 1 from routes_to_tags t
    where t.route_fk = r.nid and t.tag_fk in (select value from json_each(?6))))
  and (?7 is null or exists (select 1 from routes_to_first_ascensionists rf
    where rf.route_fk = r.nid and rf.first_ascensionist_fk in (select value from json_each(?7))))
  and (?8 is null or exists (select 1 from topo_routes tr where tr.route_fk = r.nid))
  and (?9 is null
    or exists (select 1 from files f where f.route_fk = r.nid and f.bunny_stream_fk is not null)
    or exists (select 1 from ascents a join files f on f.ascent_fk = a.nid
      where a.route_fk = r.nid and a.deleted_at is null and f.bunny_stream_fk is not null))`

const ROUTE_TREE = `select r.*, ${ROUTE_TAGS} as tags, ${ROUTE_FIRST_ASCENTS} as first_ascents,
    (select json_object('name', b.name, 'order', b."order",
        'area', json((select json_object('name', a.name) from areas a where a.nid = b.area_fk)))
      from blocks b where b.nid = r.block_fk) as block,
    ${ROUTE_TOPO_ROUTES} as topo_routes`

/** `listRoutes`: routes with their related rows, filtered as {@link ROUTE_FILTERS}. The caller appends the order. */
export const ROUTE_LIST_SQL = `${ROUTE_TREE} from routes r ${ROUTE_FILTERS}`

/** `listRoutes` by id: the ids (a JSON array) drive, so a route page reads one route, not the region. */
export const ROUTES_BY_ID_SQL = `${ROUTE_TREE} from (select distinct value from json_each(?1)) j join routes r on r.nid = j.value order by r.nid`

/** `listRoutesForMap`: the bare columns the map and its search read, filtered as {@link ROUTE_FILTERS}. */
export const ROUTE_MAP_SQL = `select r.nid as id, r.area_ids, r.block_fk, r.description, r.name, r.user_grade_fk
  from routes r ${ROUTE_FILTERS}`

/** One event's card as JSON, over an event aliased `e`. */
const CARD = cardSql(EVENT_CARD, 'e')

/** An event's time as Zero's epoch ms, which the order and the cursors compare. */
const ms = (alias: string) => `cast(round(unixepoch(${alias}.created_at, 'subsec') * 1000) as integer)`

/**
 * The feed's window: per region (?1) and category (?2, `ascent` or `update`), the newest 100 flagged events, cut at
 * `upTo` (?3 ms, ?4 id) and `after` (?5, ?6), newest first, at most ?7. The horizon is the newest 100th row among the
 * full pairs: below it the device may miss rows. Always one row, so the horizon reads even when nothing matches.
 */
export const EVENT_WINDOW_SQL = `with ranked as (
    select k.*, row_number() over (partition by k.region_fk, k.category order by k.ms desc, k.nid desc) as rn from (
      select x.nid, x.region_fk, ${ms('x')} as ms,
        case when x.ascent_fk is not null and x.verb <> 'remove' then 'ascent' else 'update' end as category
      from events x where x.feed_recent = 1) k
    where (?1 is null or k.region_fk = ?1) and (?2 is null or k.category = ?2)),
  horizon as (select ms, nid from ranked where rn = 100 order by ms desc, nid desc limit 1),
  picked as (select w.nid, w.ms from ranked w left join horizon h on 1
    where w.rn <= 100 and (h.nid is null or w.ms > h.ms or (w.ms = h.ms and w.nid >= h.nid))
      and (?3 is null or w.ms < ?3 or (w.ms = ?3 and w.nid <= ?4))
      and (?5 is null or w.ms > ?5 or (w.ms = ?5 and w.nid > ?6))
    order by w.ms desc, w.nid desc limit ?7)
  select h.ms as horizon_ms, h.nid as horizon_nid, (select ${CARD} from events e where e.nid = p.nid) as card
  from (select 1) o left join horizon h on 1 left join picked p on 1
  order by p.ms desc, p.nid desc`

/** An entity's newest held event (window or latest), as its log lists it first: about it, or naming it in a change. */
const latest = (column: string) => `select (select ${CARD} from events e where e.nid = k.nid) as card from (
    select x.nid from events x
    where x.nid in (select nid from events where ${column} = ?1 union select event_fk from changes where ${column} = ?1)
      and (x.feed_recent = 1 or x.latest = 1)
    order by ${ms('x')} desc, x.nid desc limit 1) k`
export const EVENT_LATEST_AREA_SQL = latest('area_fk')
export const EVENT_LATEST_BLOCK_SQL = latest('block_fk')
export const EVENT_LATEST_ROUTE_SQL = latest('route_fk')

/** Events by id (a JSON array), with whether each is in the window, whose emoji alone the device holds. */
export const EVENTS_BY_ID_SQL = `select x.feed_recent, (select ${CARD} from events e where e.nid = x.nid) as card
  from (select distinct value from json_each(?1)) j join events x on x.nid = j.value`

/** `listNotifications`: the newest 50 of the device's inbox (the stream holds only the reader's), each row whole. */
export const INBOX_SQL = `select ${cardSql(NOTIFICATION_ROW, 'n')} as row from notifications n
  order by ${ms('n')} desc, n.nid desc limit 50`

/** `countUnreadNotifications`: the unread rows' ids, at most ?1, which the badge counts. */
export const UNREAD_SQL = 'select n.nid from notifications n where n.read_at is null limit ?1'

export const COMMENTS_SQL = `select (select comment_count from events where nid = ?1) as comment_count,
  (select json_group_array(json(${cardSql(COMMENT, 'r')}) order by r.created_at desc, r.nid desc)
    from reactions r where r.event_fk = ?1 and r.type = 'comment' and r.parent_fk is null
      and (r.deleted_at is null or exists (select 1 from reactions c
        where c.parent_fk = r.nid and c.type = 'comment' and c.deleted_at is null))) as roots`
