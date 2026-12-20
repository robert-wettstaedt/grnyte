/**
 * Convert every root area of a region into a region of its own, then dissolve the original.
 *
 * Each root area becomes a region carrying its name; that root's sub-areas become the new region's
 * root areas; every region-scoped row under them follows. The source region ends up holding
 * nothing and is deleted, which is what makes "no rows left for it" a checkable postcondition
 * rather than a hope.
 *
 * DRY RUN by default: runs the whole thing, prints what it did, then ROLLS BACK. `CONFIRM=true`
 * commits. Run it while nobody edits the region: it rewrites `region_fk` table by table, and a
 * content write landing mid-run is not held off by any lock.
 *
 *   DATABASE_URL          required
 *   REGION_ID             the region to split
 *   CONFIRM=true          commit instead of rolling back
 *   ACCEPT_COMMENT_LOSS=true
 *                         proceed even though deleting the root areas destroys comment threads
 *                         written on their event cards (see "What is deliberately destroyed")
 *
 * ## Preconditions, all reported together before anything is written
 *
 * Every root of the region must be a LIVE area with LIVE sub-areas. A root sector has no children to
 * promote and its blocks need an `area_fk`; an empty root would dissolve into an empty region; a
 * soft-deleted root is invisible in the app but still holds `region_fk`. All three abort, named.
 * On top of that: no root may carry content of its own, no invitation may still be live, no
 * region-scoped row may be orphaned (nothing to carry it across), and no two roots may share a
 * name, since `regions.name` is not unique and two identical entries in a switcher cannot be told
 * apart. The table map is checked against `information_schema` so a new `region_fk` table added
 * later aborts here instead of quietly staying behind. An open report on something no new region
 * can hold (a root, a comment on its card or on a profile or membership card, an object already
 * gone) aborts too: closing it in the app tells the reporter, which a script cannot.
 *
 * ## Reports, decisions and markers
 *
 * Reports and moderation decisions follow their object into its new region. A decision on
 * something dissolved keeps its appeal with no region. With triggers off, the script deletes the
 * source's change marker and moves each new region's, and each notified account's, itself.
 *
 * ## What is deliberately destroyed
 *
 * A dissolved root area's own history. `events` has six object types and none of them is a region,
 * so "Anna created Wald" cannot be re-pointed at the region Wald becomes. Its events, their
 * changes, reactions and notifications, and anybody's saved copy of the area go with it. Comment
 * threads are the one part of that worth a second look, so they need their own flag.
 *
 * The source region's membership log, too: `invite`, `accept`, `remove`, `leave` and role changes
 * are facts about a membership in THAT region, and it is being dissolved. Copying them into every
 * new region would invent one join per region on a single date. Profile events are the opposite
 * case and ARE copied everywhere, because `updateUsername` already writes one per region a person
 * belongs to; continuing that is what the app would have done had the regions existed all along.
 *
 * ## Two Postgres behaviours this leans on
 *
 * `session_replication_role = replica` is set for the transaction, as in `purge-region.ts`, because
 * region data has FK cycles (blocks<->geolocations, routes<->route_external_resources,
 * files<->bunny_streams) that no ordering of updates satisfies. It also disables ON DELETE CASCADE
 * and user triggers, which this relies on twice: the root areas' dependants are deleted explicitly
 * so the loss is counted rather than silent, and `events.comment_count` / `events.promoted` are
 * copied verbatim onto duplicated events instead of being recomputed by `sync_event_comment_count`
 * from reaction rows that arrive one at a time.
 *
 * The cost is that a mistake leaves a dangling reference instead of erroring, which is what the
 * postconditions at the end are for. They run before the teardown, so a row this script failed to
 * move fails the run rather than being swept up by a blanket delete.
 */
import { connect, Preflight, runTransaction } from '../move/regionMove'
import { splitRegion } from './splitRegion'

const sql = connect('split-region')

const REGION_ID = Number(process.env.REGION_ID)
if (!Number.isInteger(REGION_ID)) throw new Error('split-region: REGION_ID is required')

const CONFIRM = process.env.CONFIRM === 'true'
const ACCEPT_COMMENT_LOSS = process.env.ACCEPT_COMMENT_LOSS === 'true'

const preflight = new Preflight()

await runTransaction(sql, CONFIRM, (tx) =>
  splitRegion(tx, preflight, { acceptCommentLoss: ACCEPT_COMMENT_LOSS, regionId: REGION_ID }),
)

preflight.printWarnings()

await sql.end()
