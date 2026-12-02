/**
 * Move an area and everything under it into another region: sub-areas, blocks, routes, ascents,
 * topos, media, first ascent credits, and the history about them. Nothing is deleted.
 *
 * DRY RUN by default: runs the move, prints it, ROLLS BACK. It holds both regions' rows and the
 * target's member list as the app locks them, so settings and membership writes wait; content
 * writes do not. Run it while nobody edits the area: a content write landing mid-run keeps the
 * source region. Reports and moderation decisions follow their object, and a moving report whose
 * reporter cannot read the target refuses the run whatever ALLOW_NON_MEMBERS says.
 *
 *   DATABASE_URL           required
 *   AREA_ID                the area to move
 *   TARGET_REGION_ID       where it goes
 *   TARGET_PARENT_ID       an area in the target region to hang it under; omitted, it becomes a root
 *   CONFIRM=true           commit instead of rolling back
 *   ALLOW_NON_MEMBERS=true proceed although people whose ascents, media, saves, comments,
 *                          notifications or first ascent claims move are not members of the target
 *
 * First ascensionists credited only inside the area move with it, or merge into a same-named one in
 * the target when nobody claims them. One credited on both sides gets its moved credits re-pointed
 * at a copy (or the same-named row) in the target.
 */
import { moveArea } from './moveArea'
import { connect, Preflight, runTransaction } from './regionMove'

const sql = connect('move-area')

const AREA_ID = Number(process.env.AREA_ID)
const TARGET_REGION_ID = Number(process.env.TARGET_REGION_ID)
const TARGET_PARENT_ID = process.env.TARGET_PARENT_ID ? Number(process.env.TARGET_PARENT_ID) : null
if (!Number.isInteger(AREA_ID)) throw new Error('move-area: AREA_ID is required')
if (!Number.isInteger(TARGET_REGION_ID)) throw new Error('move-area: TARGET_REGION_ID is required')
if (TARGET_PARENT_ID != null && !Number.isInteger(TARGET_PARENT_ID)) {
  throw new Error('move-area: TARGET_PARENT_ID must be an area id')
}

const CONFIRM = process.env.CONFIRM === 'true'
const ALLOW_NON_MEMBERS = process.env.ALLOW_NON_MEMBERS === 'true'

const preflight = new Preflight()

await runTransaction(sql, CONFIRM, (tx) =>
  moveArea(tx, preflight, {
    allowNonMembers: ALLOW_NON_MEMBERS,
    areaId: AREA_ID,
    targetParentId: TARGET_PARENT_ID,
    targetRegionId: TARGET_REGION_ID,
  }),
)

preflight.printWarnings()

await sql.end()
